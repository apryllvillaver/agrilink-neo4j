import express from 'express';
import { cleanValue, runQuery } from '../utils/neo4jHelpers.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const counts = await runQuery(`
      MATCH (f:Farmer) WITH count(f) AS farmers
      MATCH (farm:Farm) WITH farmers, count(farm) AS farms
      MATCH (crop:Crop) WITH farmers, farms, count(crop) AS crops
      MATCH (market:Market) WITH farmers, farms, crops, count(market) AS markets
      MATCH (request:SupplyRequest) WITH farmers, farms, crops, markets, count(request) AS requests
      MATCH (transaction:Transaction) RETURN farmers, farms, crops, markets, requests, count(transaction) AS transactions
    `);

    const cropDistribution = await runQuery(`
      MATCH (farm:Farm)-[:PRODUCES]->(crop:Crop)
      RETURN crop.name AS name, count(farm) AS value ORDER BY value DESC LIMIT 8
    `);

    const requestStatus = await runQuery(`
      MATCH (r:SupplyRequest)
      RETURN r.status AS name, count(r) AS value ORDER BY value DESC
    `);

    const marketDemand = await runQuery(`
      MATCH (m:Market)-[:REQUESTED]->(r:SupplyRequest)-[:REQUESTS_CROP]->(c:Crop)
      RETURN m.name AS name, count(r) AS value ORDER BY value DESC LIMIT 8
    `);

    const c = counts.records[0];
    res.json({
      counts: {
        farmers: cleanValue(c.get('farmers')),
        farms: cleanValue(c.get('farms')),
        crops: cleanValue(c.get('crops')),
        markets: cleanValue(c.get('markets')),
        requests: cleanValue(c.get('requests')),
        transactions: cleanValue(c.get('transactions'))
      },
      cropDistribution: cropDistribution.records.map((r) => ({ name: r.get('name'), value: cleanValue(r.get('value')) })),
      requestStatus: requestStatus.records.map((r) => ({ name: r.get('name') || 'Unknown', value: cleanValue(r.get('value')) })),
      marketDemand: marketDemand.records.map((r) => ({ name: r.get('name'), value: cleanValue(r.get('value')) }))
    });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load dashboard.', error: error.message });
  }
});

export default router;
