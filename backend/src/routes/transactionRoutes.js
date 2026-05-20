import express from 'express';
import { nodeToObject, runQuery } from '../utils/neo4jHelpers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const result = await runQuery(
      `
      MATCH (transaction:Transaction)

      OPTIONAL MATCH (transaction)-[:FROM_FARMER]->(farmer:Farmer)
      OPTIONAL MATCH (transaction)-[:INVOLVES]->(crop:Crop)
      OPTIONAL MATCH (transaction)-[:TO_MARKET]->(market:Market)
      OPTIONAL MATCH (transaction)-[:FULFILLS]->(request:SupplyRequest)

      RETURN transaction, farmer, crop, market, request
      ORDER BY transaction.date DESC
      `
    );

    res.json(
      result.records.map((r) => {
        const transaction = nodeToObject(r.get('transaction'));

        return {
          ...transaction,
          farmerName:
            r.get('farmer')?.properties?.name ||
            transaction.farmerName ||
            'No farmer linked',
          cropName:
            r.get('crop')?.properties?.name ||
            transaction.cropName ||
            'No crop linked',
          marketName:
            r.get('market')?.properties?.name ||
            transaction.marketName ||
            'No market linked',
          requestId: r.get('request')?.elementId || '',
          requestStatus: r.get('request')?.properties?.status || '',
          source: transaction.source || 'Manual Entry',
          pricePerUnit: Number(transaction.pricePerUnit || 0),
          notes: transaction.notes || '',
          receiptSent: Boolean(transaction.receiptSent),
          receiptDate: transaction.receiptDate || ''
        };
      })
    );
  } catch (error) {
    console.error('Load transactions failed:', error);

    res.status(500).json({
      message: 'Failed to load transactions.',
      error: error.message
    });
  }
});

router.post('/', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const props = {
      date: req.body.date,
      quantity: Number(req.body.quantity || 0),
      unit: req.body.unit || 'kg',
      pricePerUnit: Number(req.body.pricePerUnit || 0),
      notes: req.body.notes || '',
      source: 'Manual Entry',
      status: 'Completed',
      receiptSent: false,
      receiptDate: ''
    };

    const result = await runQuery(
      `
      MATCH (farmer:Farmer), (crop:Crop), (market:Market)
      WHERE elementId(farmer) = $farmerId
        AND elementId(crop) = $cropId
        AND elementId(market) = $marketId

      CREATE (transaction:Transaction $props)

      MERGE (transaction)-[:FROM_FARMER]->(farmer)
      MERGE (transaction)-[:INVOLVES]->(crop)
      MERGE (transaction)-[:TO_MARKET]->(market)
      MERGE (crop)-[:SUPPLIED_TO]->(market)

      RETURN transaction, farmer, crop, market
      `,
      {
        props,
        farmerId: req.body.farmerId,
        cropId: req.body.cropId,
        marketId: req.body.marketId
      }
    );

    const record = result.records[0];

    res.status(201).json({
      ...nodeToObject(record.get('transaction')),
      farmerName: record.get('farmer')?.properties?.name,
      cropName: record.get('crop')?.properties?.name,
      marketName: record.get('market')?.properties?.name
    });
  } catch (error) {
    console.error('Create transaction failed:', error);

    res.status(500).json({
      message: 'Failed to create transaction.',
      error: error.message
    });
  }
});

router.patch('/:id/details', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const transactionId = decodeURIComponent(req.params.id);

    const result = await runQuery(
      `
      MATCH (transaction:Transaction)
      WHERE elementId(transaction) = $id
         OR transaction.requestKey = $id

      SET transaction.pricePerUnit = $pricePerUnit,
          transaction.notes = $notes

      RETURN 
        elementId(transaction) AS id,
        transaction.pricePerUnit AS pricePerUnit,
        transaction.notes AS notes
      `,
      {
        id: transactionId,
        pricePerUnit: Number(req.body.pricePerUnit || 0),
        notes: req.body.notes || ''
      }
    );

    if (!result.records.length) {
      return res.status(404).json({
        message: 'Transaction not found.',
        receivedId: transactionId
      });
    }

    const record = result.records[0];

    return res.json({
      message: 'Transaction details updated successfully.',
      transaction: {
        id: record.get('id'),
        pricePerUnit: record.get('pricePerUnit'),
        notes: record.get('notes')
      }
    });
  } catch (error) {
    console.error('Update transaction details failed:', error);

    return res.status(500).json({
      message: 'Failed to update transaction details.',
      error: error.message
    });
  }
});

router.patch('/:id/send-receipt', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const rawId = req.params.id;
    const transactionId = decodeURIComponent(rawId);

    const result = await runQuery(
      `
      MATCH (transaction:Transaction)
      WHERE elementId(transaction) = $id
         OR transaction.requestKey = $id

      SET transaction.receiptSent = true,
          transaction.receiptDate = toString(date())

      RETURN 
        elementId(transaction) AS id,
        transaction.receiptSent AS receiptSent,
        transaction.receiptDate AS receiptDate
      `,
      {
        id: transactionId
      }
    );

    if (!result.records.length) {
      return res.status(404).json({
        message: 'Transaction not found.',
        receivedId: transactionId
      });
    }

    const record = result.records[0];

    return res.json({
      message: 'Receipt sent to buyer successfully.',
      transaction: {
        id: record.get('id'),
        receiptSent: record.get('receiptSent'),
        receiptDate: record.get('receiptDate')
      }
    });
  } catch (error) {
    console.error('Send receipt failed:', error);

    return res.status(500).json({
      message: 'Failed to send receipt.',
      error: error.message
    });
  }
});

router.delete('/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const transactionId = decodeURIComponent(req.params.id);

    await runQuery(
      `
      MATCH (transaction:Transaction)
      WHERE elementId(transaction) = $id
         OR transaction.requestKey = $id
      DETACH DELETE transaction
      `,
      {
        id: transactionId
      }
    );

    res.json({
      message: 'Transaction deleted successfully.'
    });
  } catch (error) {
    console.error('Delete transaction failed:', error);

    res.status(500).json({
      message: 'Failed to delete transaction.',
      error: error.message
    });
  }
});

export default router;