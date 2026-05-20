import express from 'express';
import { nodeToObject, relToObject, runQuery } from '../utils/neo4jHelpers.js';
import { requireAuth, requireRole } from '../middleware/auth.js';

const router = express.Router();

router.get('/download', requireAuth, requireRole('ADMIN'), async (req, res) => {
  try {
    const nodesResult = await runQuery(`MATCH (n) RETURN n`, {});
    const relsResult = await runQuery(`MATCH ()-[r]->() RETURN r`, {});
    const backup = {
      exportedAt: new Date().toISOString(),
      system: 'AgriLink Neo4j Farm-to-Market Supply Request System',
      nodes: nodesResult.records.map((r) => nodeToObject(r.get('n'))),
      relationships: relsResult.records.map((r) => relToObject(r.get('r')))
    };

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="agrilink_backup.json"');
    res.send(JSON.stringify(backup, null, 2));
  } catch (error) {
    res.status(500).json({ message: 'Failed to generate backup.', error: error.message });
  }
});

export default router;
