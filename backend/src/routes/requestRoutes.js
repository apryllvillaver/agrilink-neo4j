import express from 'express';
import { nodeToObject, runQuery } from '../utils/neo4jHelpers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const onlyMine = req.user.role === 'BUYER';

    const result = await runQuery(
      `
      MATCH (market:Market)-[:REQUESTED]->(request:SupplyRequest)-[:REQUESTS_CROP]->(crop:Crop)
      OPTIONAL MATCH (request)-[:PREFERRED_FARMER]->(farmer:Farmer)
      OPTIONAL MATCH (transaction:Transaction)-[:FULFILLS]->(request)

      WHERE $onlyMine = false OR elementId(market) = $marketId

      RETURN request, market, crop, farmer, transaction
      ORDER BY request.requestDate DESC
      `,
      {
        onlyMine,
        marketId: req.user.marketId || ''
      }
    );

    res.json(
      result.records.map((r) => {
        const requestNode = r.get('request');
        const transactionNode = r.get('transaction');

        const request = nodeToObject(requestNode);
        const transaction = transactionNode ? nodeToObject(transactionNode) : null;

        return {
          ...request,
          marketId: r.get('market')?.elementId,
          marketName: r.get('market')?.properties?.name,
          cropId: r.get('crop')?.elementId,
          cropName: r.get('crop')?.properties?.name,
          farmerId: r.get('farmer')?.elementId || '',
          farmerName:
            r.get('farmer')?.properties?.name || 'Any available farmer',

          receipt: transaction
            ? {
                transactionId: transaction.id,
                pricePerUnit: Number(transaction.pricePerUnit || 0),
                totalAmount:
                  Number(transaction.pricePerUnit || 0) *
                  Number(request.quantity || 0),
                notes: transaction.notes || '',
                receiptSent: Boolean(transaction.receiptSent),
                receiptDate: transaction.receiptDate || '',
                source: transaction.source || 'Supply Request'
              }
            : null
        };
      })
    );
  } catch (error) {
    console.error('Load requests failed:', error);

    res.status(500).json({
      message: 'Failed to load supply requests.',
      error: error.message
    });
  }
});

router.post('/', requireAuth, requireRole('BUYER', 'ADMIN'), async (req, res) => {
  try {
    const marketId =
      req.user.role === 'BUYER' ? req.user.marketId : req.body.marketId;

    if (!marketId) {
      return res.status(400).json({
        message: 'Market account is not linked to a market record.'
      });
    }

    if (!req.body.cropId) {
      return res.status(400).json({
        message: 'Please choose a crop.'
      });
    }

    const props = {
      quantity: Number(req.body.quantity || 0),
      unit: req.body.unit || 'kg',
      status: 'Pending',
      note: req.body.note || '',
      requestDate: new Date().toISOString().slice(0, 10)
    };

    const result = await runQuery(
      `
      MATCH (market:Market), (crop:Crop)
      WHERE elementId(market) = $marketId AND elementId(crop) = $cropId

      CREATE (request:SupplyRequest $props)

      MERGE (market)-[:REQUESTED]->(request)
      MERGE (request)-[:REQUESTS_CROP]->(crop)

      WITH request, market, crop
      OPTIONAL MATCH (farmer:Farmer)
      WHERE elementId(farmer) = $farmerId

      FOREACH (_ IN CASE WHEN farmer IS NULL THEN [] ELSE [1] END |
        MERGE (request)-[:PREFERRED_FARMER]->(farmer)
      )

      RETURN request, market, crop, farmer
      `,
      {
        props,
        marketId,
        cropId: req.body.cropId,
        farmerId: req.body.farmerId || ''
      }
    );

    res.status(201).json({
      ...nodeToObject(result.records[0].get('request')),
      marketName: result.records[0].get('market')?.properties?.name,
      cropName: result.records[0].get('crop')?.properties?.name,
      farmerName:
        result.records[0].get('farmer')?.properties?.name ||
        'Any available farmer'
    });
  } catch (error) {
    console.error('Create request failed:', error);

    res.status(500).json({
      message: 'Failed to create supply request.',
      error: error.message
    });
  }
});

router.patch('/:id/status', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const requestId = decodeURIComponent(req.params.id);
    const { status } = req.body;

    const allowed = ['Pending', 'Approved', 'Rejected', 'Completed', 'Cancelled'];

    if (!allowed.includes(status)) {
      return res.status(400).json({
        message: 'Invalid status.'
      });
    }

    const updateResult = await runQuery(
      `
      MATCH (request:SupplyRequest)
      WHERE elementId(request) = $requestId
      SET request.status = $status
      RETURN request
      `,
      {
        requestId,
        status
      }
    );

    if (!updateResult.records.length) {
      return res.status(404).json({
        message: 'Request not found.'
      });
    }

    if (status !== 'Approved' && status !== 'Completed') {
      return res.json({
        message: `Request marked as ${status}.`
      });
    }

    const detailsResult = await runQuery(
      `
      MATCH (market:Market)-[:REQUESTED]->(request:SupplyRequest)-[:REQUESTS_CROP]->(crop:Crop)
      WHERE elementId(request) = $requestId

      OPTIONAL MATCH (request)-[:PREFERRED_FARMER]->(preferredFarmer:Farmer)
      OPTIONAL MATCH (fallbackFarmer:Farmer)-[:OWNS]->(:Farm)-[:PRODUCES]->(crop)

      WITH request, market, crop, preferredFarmer, collect(DISTINCT fallbackFarmer) AS fallbackFarmers

      RETURN 
        request,
        market,
        crop,
        CASE
          WHEN preferredFarmer IS NOT NULL THEN preferredFarmer
          ELSE head(fallbackFarmers)
        END AS farmer
      `,
      { requestId }
    );

    if (!detailsResult.records.length) {
      return res.status(404).json({
        message: 'Request details not found.'
      });
    }

    const details = detailsResult.records[0];

    const request = nodeToObject(details.get('request'));
    const market = nodeToObject(details.get('market'));
    const crop = nodeToObject(details.get('crop'));

    const farmerNode = details.get('farmer');
    const farmer = farmerNode ? nodeToObject(farmerNode) : null;

    const transactionProps = {
      requestKey: requestId,
      date: new Date().toISOString().slice(0, 10),
      quantity: Number(request.quantity || 0),
      unit: request.unit || 'kg',
      pricePerUnit: 0,
      notes: '',
      receiptSent: false,
      receiptDate: '',
      source: 'Supply Request',
      status,
      farmerName: farmer?.name || 'No farmer linked',
      cropName: crop.name || 'No crop linked',
      marketName: market.name || 'No market linked'
    };

    await runQuery(
      `
      MATCH (request:SupplyRequest), (market:Market), (crop:Crop)
      WHERE elementId(request) = $requestId
        AND elementId(market) = $marketId
        AND elementId(crop) = $cropId

      MERGE (transaction:Transaction { requestKey: $requestId })

      ON CREATE SET transaction.createdAt = toString(datetime())

      SET transaction += $transactionProps

      MERGE (transaction)-[:FULFILLS]->(request)
      MERGE (transaction)-[:INVOLVES]->(crop)
      MERGE (transaction)-[:TO_MARKET]->(market)
      MERGE (crop)-[:SUPPLIED_TO]->(market)

      RETURN transaction
      `,
      {
        requestId,
        marketId: market.id,
        cropId: crop.id,
        transactionProps
      }
    );

    if (farmer) {
      await runQuery(
        `
        MATCH (transaction:Transaction { requestKey: $requestId }), (farmer:Farmer)
        WHERE elementId(farmer) = $farmerId
        MERGE (transaction)-[:FROM_FARMER]->(farmer)
        RETURN transaction, farmer
        `,
        {
          requestId,
          farmerId: farmer.id
        }
      );
    }

    return res.json({
      message: `Request marked as ${status}. Transaction was automatically created or updated.`
    });
  } catch (error) {
    console.error('Request status update failed:', error);

    return res.status(500).json({
      message: 'Failed to update request status.',
      error: error.message
    });
  }
});

router.delete('/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const requestId = decodeURIComponent(req.params.id);

    await runQuery(
      `
      MATCH (request:SupplyRequest)
      WHERE elementId(request) = $id
      DETACH DELETE request
      `,
      {
        id: requestId
      }
    );

    res.json({
      message: 'Request deleted successfully.'
    });
  } catch (error) {
    console.error('Delete request failed:', error);

    res.status(500).json({
      message: 'Failed to delete request.',
      error: error.message
    });
  }
});

export default router;