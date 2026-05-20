import express from 'express';
import { nodeToObject, runQuery } from '../utils/neo4jHelpers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();
const LABELS = new Set(['Farmer', 'Crop', 'Market']);
const FIELDS = {
  Farmer: ['name', 'contact', 'association', 'location'],
  Crop: ['name', 'category', 'season', 'unit', 'description'],
  Market: ['name', 'type', 'location', 'contact']
};

function assertLabel(label) {
  if (!LABELS.has(label)) throw new Error('Invalid entity label.');
}

router.get('/:label', requireAuth, async (req, res) => {
  try {
    const { label } = req.params;
    assertLabel(label);

    const q = (req.query.q || '').toLowerCase();

    // Special handling for Crop so we can show which farms produce each crop.
    if (label === 'Crop') {
      const result = await runQuery(
        `
        MATCH (crop:Crop)
        WHERE $q = '' 
          OR toLower(coalesce(crop.name,'')) CONTAINS $q 
          OR toLower(coalesce(crop.category,'')) CONTAINS $q 
          OR toLower(coalesce(crop.season,'')) CONTAINS $q

        OPTIONAL MATCH (farm:Farm)-[:PRODUCES]->(crop)

        RETURN crop,
               collect(DISTINCT farm.name) AS producers
        ORDER BY crop.name
        `,
        { q }
      );

      return res.json(
        result.records.map((r) => {
          const crop = nodeToObject(r.get('crop'));
          const producers = (r.get('producers') || []).filter(Boolean);

          return {
            ...crop,
            producers
          };
        })
      );
    }

    // Default handling for other labels
    const result = await runQuery(
      `
      MATCH (n:${label})
      WHERE $q = '' 
        OR toLower(coalesce(n.name,'')) CONTAINS $q 
        OR toLower(coalesce(n.location,'')) CONTAINS $q 
        OR toLower(coalesce(n.category,'')) CONTAINS $q
      RETURN n
      ORDER BY n.name
      `,
      { q }
    );

    res.json(result.records.map((r) => nodeToObject(r.get('n'))));
  } catch (error) {
    res.status(500).json({
      message: 'Failed to load records.',
      error: error.message
    });
  }
});

router.post('/:label', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const { label } = req.params;
    assertLabel(label);
    const props = {};
    for (const field of FIELDS[label]) props[field] = req.body[field] || '';
    const result = await runQuery(`CREATE (n:${label} $props) RETURN n`, { props });
    res.status(201).json(nodeToObject(result.records[0].get('n')));
  } catch (error) {
    res.status(500).json({ message: 'Failed to create record.', error: error.message });
  }
});

router.put('/:label/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const { label, id } = req.params;
    assertLabel(label);
    const props = {};
    for (const field of FIELDS[label]) props[field] = req.body[field] || '';
    const result = await runQuery(
      `MATCH (n:${label}) WHERE elementId(n) = $id SET n += $props RETURN n`,
      { id, props }
    );
    if (!result.records.length) return res.status(404).json({ message: 'Record not found.' });
    res.json(nodeToObject(result.records[0].get('n')));
  } catch (error) {
    res.status(500).json({ message: 'Failed to update record.', error: error.message });
  }
});

router.delete('/:label/:id', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const { label, id } = req.params;
    assertLabel(label);
    await runQuery(`MATCH (n:${label}) WHERE elementId(n) = $id DETACH DELETE n`, { id });
    res.json({ message: 'Record deleted successfully.' });
  } catch (error) {
    res.status(500).json({ message: 'Failed to delete record.', error: error.message });
  }
});

export default router;
