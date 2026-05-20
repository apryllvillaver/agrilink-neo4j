import express from 'express';
import { nodeToObject, runQuery } from '../utils/neo4jHelpers.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/available', requireAuth, async (req, res) => {
  try {
    const q = (req.query.q || '').toLowerCase();
    const result = await runQuery(
      `MATCH (crop:Crop)
       OPTIONAL MATCH (farm:Farm)-[:PRODUCES]->(crop)
       OPTIONAL MATCH (farmer:Farmer)-[:OWNS]->(farm)
       WHERE $q = '' OR toLower(coalesce(crop.name,'')) CONTAINS $q OR toLower(coalesce(crop.category,'')) CONTAINS $q
       RETURN crop, collect(DISTINCT {farmId: elementId(farm), farmName: farm.name, farmerId: elementId(farmer), farmerName: farmer.name, location: farm.location}) AS producers
       ORDER BY crop.name`,
      { q }
    );
    res.json(result.records.map((r) => ({ ...nodeToObject(r.get('crop')), producers: r.get('producers').filter((p) => p.farmId) })));
  } catch (error) {
    res.status(500).json({ message: 'Failed to load available crops.', error: error.message });
  }
});

export default router;
