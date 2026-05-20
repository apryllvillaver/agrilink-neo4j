import express from 'express';
import { nodeToObject, runQuery } from '../utils/neo4jHelpers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const q = (req.query.q || '').toLowerCase();
    const result = await runQuery(
      `MATCH (farm:Farm)
       OPTIONAL MATCH (farmer:Farmer)-[:OWNS]->(farm)
       WHERE $q = '' OR toLower(coalesce(farm.name,'')) CONTAINS $q OR toLower(coalesce(farm.location,'')) CONTAINS $q OR toLower(coalesce(farmer.name,'')) CONTAINS $q
       RETURN farm, farmer ORDER BY farm.name`,
      { q }
    );
    res.json(result.records.map((r) => ({ ...nodeToObject(r.get('farm')), ownerId: r.get('farmer')?.elementId || '', ownerName: r.get('farmer')?.properties?.name || 'Unassigned' })));
  } catch (error) {
    res.status(500).json({ message: 'Failed to load farms.', error: error.message });
  }
});

router.post('/', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const props = {
      name: req.body.name || '',
      location: req.body.location || '',
      size: req.body.size || '',
      soilType: req.body.soilType || ''
    };
    const result = await runQuery(
      `CREATE (farm:Farm $props)
       WITH farm
       OPTIONAL MATCH (farmer:Farmer) WHERE elementId(farmer) = $farmerId
       FOREACH (_ IN CASE WHEN farmer IS NULL THEN [] ELSE [1] END | MERGE (farmer)-[:OWNS]->(farm))
       RETURN farm, farmer`,
      { props, farmerId: req.body.farmerId || '' }
    );
    res.status(201).json({ ...nodeToObject(result.records[0].get('farm')), ownerName: result.records[0].get('farmer')?.properties?.name || 'Unassigned' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to create farm.', error: error.message });
  }
});

router.put('/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const props = {
      name: req.body.name || '',
      location: req.body.location || '',
      size: req.body.size || '',
      soilType: req.body.soilType || ''
    };
    const result = await runQuery(
      `MATCH (farm:Farm) WHERE elementId(farm) = $id
       SET farm += $props
       OPTIONAL MATCH (:Farmer)-[old:OWNS]->(farm)
       DELETE old
       WITH farm
       OPTIONAL MATCH (farmer:Farmer) WHERE elementId(farmer) = $farmerId
       FOREACH (_ IN CASE WHEN farmer IS NULL THEN [] ELSE [1] END | MERGE (farmer)-[:OWNS]->(farm))
       RETURN farm, farmer`,
      { id: req.params.id, props, farmerId: req.body.farmerId || '' }
    );
    if (!result.records.length) return res.status(404).json({ message: 'Farm not found.' });
    res.json({ ...nodeToObject(result.records[0].get('farm')), ownerName: result.records[0].get('farmer')?.properties?.name || 'Unassigned' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to update farm.', error: error.message });
  }
});

router.delete('/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    await runQuery('MATCH (farm:Farm) WHERE elementId(farm) = $id DETACH DELETE farm', { id: req.params.id });
    res.json({ message: 'Farm deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete farm.', error: error.message });
  }
});

router.post('/:farmId/crops/:cropId', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    await runQuery(
      `MATCH (farm:Farm), (crop:Crop)
       WHERE elementId(farm) = $farmId AND elementId(crop) = $cropId
       MERGE (farm)-[:PRODUCES]->(crop)
       WITH farm, crop
       OPTIONAL MATCH (farmer:Farmer)-[:OWNS]->(farm)
       FOREACH (_ IN CASE WHEN farmer IS NULL THEN [] ELSE [1] END | MERGE (farmer)-[:GROWS]->(crop))
       RETURN farm, crop`,
      { farmId: req.params.farmId, cropId: req.params.cropId }
    );
    res.json({ message: 'Crop linked to farm successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to link crop.', error: error.message });
  }
});

router.delete('/:farmId/crops/:cropId', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    await runQuery(
      `MATCH (farm:Farm)-[r:PRODUCES]->(crop:Crop)
       WHERE elementId(farm) = $farmId AND elementId(crop) = $cropId
       DELETE r`,
      { farmId: req.params.farmId, cropId: req.params.cropId }
    );
    res.json({ message: 'Crop unlinked from farm successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to unlink crop.', error: error.message });
  }
});

router.get('/:id/crops', requireAuth, async (req, res) => {
  try {
    const result = await runQuery(
      `MATCH (farm:Farm)-[:PRODUCES]->(crop:Crop)
       WHERE elementId(farm) = $id
       RETURN crop ORDER BY crop.name`,
      { id: req.params.id }
    );
    res.json(result.records.map((r) => nodeToObject(r.get('crop'))));
  } catch (error) {
    res.status(500).json({ message: 'Failed to load farm crops.', error: error.message });
  }
});

export default router;
