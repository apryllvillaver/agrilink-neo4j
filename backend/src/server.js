import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import driver from './config/neo4j.js';
import authRoutes from './routes/authRoutes.js';
import entityRoutes from './routes/entityRoutes.js';
import farmRoutes from './routes/farmRoutes.js';
import cropRoutes from './routes/cropRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import transactionRoutes from './routes/transactionRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import graphRoutes from './routes/graphRoutes.js';
import backupRoutes from './routes/backupRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.json({ message: 'AgriLink API is running.' }));
app.use('/api/auth', authRoutes);
app.use('/api/entities', entityRoutes);
app.use('/api/farms', farmRoutes);
app.use('/api/crops', cropRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/graph', graphRoutes);
app.use('/api/backup', backupRoutes);

app.listen(PORT, async () => {
  try {
    await driver.verifyConnectivity();
    console.log(`✅ API running on http://localhost:${PORT}`);
    console.log('✅ Connected to Neo4j');
  } catch (error) {
    console.error('❌ Neo4j connection failed:', error.message);
  }
});
