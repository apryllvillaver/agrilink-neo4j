import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { runQuery } from '../utils/neo4jHelpers.js';

const router = express.Router();

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ message: 'Username and password are required.' });

    const result = await runQuery(
      `MATCH (u:User {username: $username})
       OPTIONAL MATCH (u)-[:BELONGS_TO]->(m:Market)
       RETURN u, m`,
      { username }
    );

    if (!result.records.length) return res.status(401).json({ message: 'Invalid username or password.' });
    const userNode = result.records[0].get('u');
    const marketNode = result.records[0].get('m');
    const user = { id: userNode.elementId, ...userNode.properties };

    const ok = await bcrypt.compare(password, user.password);
    if (!ok) return res.status(401).json({ message: 'Invalid username or password.' });

    const payload = {
      id: user.id,
      username: user.username,
      name: user.name,
      role: user.role,
      marketId: marketNode?.elementId || null,
      marketName: marketNode?.properties?.name || null
    };

    const token = jwt.sign(payload, process.env.JWT_SECRET || 'agrilink_secret_change_this', { expiresIn: '8h' });
    res.json({ token, user: payload });
  } catch (error) {
    res.status(500).json({ message: 'Login failed.', error: error.message });
  }
});

export default router;
