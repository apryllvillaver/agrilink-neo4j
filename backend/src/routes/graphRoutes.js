import express from 'express';
import { nodeToObject, relToObject, runQuery } from '../utils/neo4jHelpers.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res) => {
  try {
    const result = await runQuery(
      `MATCH (a)-[r]->(b)
       WHERE any(label IN labels(a) WHERE label IN ['Farmer','Farm','Crop','Market','SupplyRequest','Transaction'])
         AND any(label IN labels(b) WHERE label IN ['Farmer','Farm','Crop','Market','SupplyRequest','Transaction'])
       RETURN a, r, b LIMIT 120`,
      {}
    );

    const nodeMap = new Map();
    const links = [];

    for (const record of result.records) {
      const a = nodeToObject(record.get('a'));
      const b = nodeToObject(record.get('b'));
      const r = relToObject(record.get('r'));
      nodeMap.set(a.id, a);
      nodeMap.set(b.id, b);
      links.push({ id: r.id, source: a.id, target: b.id, type: r.type });
    }

    res.json({ nodes: Array.from(nodeMap.values()), links });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load graph.', error: error.message });
  }
});

export default router;
