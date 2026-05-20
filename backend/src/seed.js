import dotenv from 'dotenv';
import bcrypt from 'bcryptjs';
import { runQuery } from './utils/neo4jHelpers.js';
import { closeDriver } from './config/neo4j.js';

dotenv.config();

async function seed() {
  const adminHash = await bcrypt.hash('admin123', 10);
  const buyerHash = await bcrypt.hash('market123', 10);

  await runQuery('MATCH (n) DETACH DELETE n');

  await runQuery(
    `CREATE
    (admin:User {username: 'admin', password: $adminHash, name: 'Agriculture Officer', role: 'ADMIN'}),
    (buyerUser:User {username: 'market', password: $buyerHash, name: 'Iligan Public Market Buyer', role: 'BUYER'}),

    (f1:Farmer {name: 'Juan Dela Cruz', contact: '09123456789', association: 'Iligan Farmers Cooperative', location: 'Dalipuga'}),
    (f2:Farmer {name: 'Maria Santos', contact: '09234567890', association: 'Green Growers Association', location: 'Hinaplanon'}),
    (f3:Farmer {name: 'Pedro Reyes', contact: '09345678901', association: 'Local Farmers Group', location: 'Buru-un'}),
    (f4:Farmer {name: 'Ana Villanueva', contact: '09456789012', association: 'Northern Mindanao Growers', location: 'Tibanga'}),

    (farm1:Farm {name: 'Dela Cruz Farm', location: 'Barangay Dalipuga', size: '2 hectares', soilType: 'Loam'}),
    (farm2:Farm {name: 'Santos Farm', location: 'Barangay Hinaplanon', size: '1.5 hectares', soilType: 'Clay Loam'}),
    (farm3:Farm {name: 'Reyes Farm', location: 'Barangay Buru-un', size: '3 hectares', soilType: 'Sandy Loam'}),
    (farm4:Farm {name: 'Villanueva Farm', location: 'Barangay Tibanga', size: '1 hectare', soilType: 'Loam'}),

    (c1:Crop {name: 'Rice', category: 'Grain', season: 'Wet Season', unit: 'kg', description: 'Staple grain crop commonly supplied to local markets.'}),
    (c2:Crop {name: 'Corn', category: 'Grain', season: 'Dry Season', unit: 'kg', description: 'Common crop used for food and feed supply.'}),
    (c3:Crop {name: 'Tomato', category: 'Vegetable', season: 'Year-round', unit: 'kg', description: 'Perishable vegetable commonly requested by markets.'}),
    (c4:Crop {name: 'Banana', category: 'Fruit', season: 'Year-round', unit: 'kg', description: 'Fruit crop distributed to community markets.'}),
    (c5:Crop {name: 'Eggplant', category: 'Vegetable', season: 'Year-round', unit: 'kg', description: 'Vegetable crop supplied by small farms.'}),

    (m1:Market {name: 'Iligan Public Market', type: 'Public Market', location: 'Poblacion', contact: '09511112222'}),
    (m2:Market {name: 'Tambo Community Market', type: 'Community Market', location: 'Hinaplanon', contact: '09522223333'}),
    (m3:Market {name: 'Tibanga Cooperative Store', type: 'Cooperative Store', location: 'Tibanga', contact: '09533334444'}),

    (r1:SupplyRequest {quantity: 120, unit: 'kg', status: 'Pending', note: 'Needed for weekend market stalls.', requestDate: '2026-05-10'}),
    (r2:SupplyRequest {quantity: 80, unit: 'kg', status: 'Approved', note: 'For vegetable section.', requestDate: '2026-05-12'}),

    (t1:Transaction {date: '2026-05-01', quantity: 150, unit: 'kg', pricePerUnit: 45, source: 'Manual Entry'}),
    (t2:Transaction {date: '2026-05-03', quantity: 100, unit: 'kg', pricePerUnit: 38, source: 'Manual Entry'}),
    (t3:Transaction {date: '2026-05-05', quantity: 80, unit: 'kg', pricePerUnit: 60, source: 'Manual Entry'}),

    (buyerUser)-[:BELONGS_TO]->(m1),

    (f1)-[:OWNS]->(farm1),
    (f2)-[:OWNS]->(farm2),
    (f3)-[:OWNS]->(farm3),
    (f4)-[:OWNS]->(farm4),

    (farm1)-[:PRODUCES]->(c1),
    (farm1)-[:PRODUCES]->(c3),
    (farm2)-[:PRODUCES]->(c2),
    (farm2)-[:PRODUCES]->(c4),
    (farm3)-[:PRODUCES]->(c1),
    (farm3)-[:PRODUCES]->(c2),
    (farm4)-[:PRODUCES]->(c3),
    (farm4)-[:PRODUCES]->(c5),

    (f1)-[:GROWS]->(c1),
    (f1)-[:GROWS]->(c3),
    (f2)-[:GROWS]->(c2),
    (f2)-[:GROWS]->(c4),
    (f3)-[:GROWS]->(c1),
    (f3)-[:GROWS]->(c2),
    (f4)-[:GROWS]->(c3),
    (f4)-[:GROWS]->(c5),

    (c1)-[:SUPPLIED_TO]->(m1),
    (c2)-[:SUPPLIED_TO]->(m2),
    (c3)-[:SUPPLIED_TO]->(m1),
    (c4)-[:SUPPLIED_TO]->(m3),
    (c5)-[:SUPPLIED_TO]->(m1),

    (m1)-[:REQUESTED]->(r1),
    (r1)-[:REQUESTS_CROP]->(c3),
    (r1)-[:PREFERRED_FARMER]->(f4),

    (m2)-[:REQUESTED]->(r2),
    (r2)-[:REQUESTS_CROP]->(c2),
    (r2)-[:PREFERRED_FARMER]->(f2),

    (t1)-[:FROM_FARMER]->(f1),
    (t1)-[:INVOLVES]->(c1),
    (t1)-[:TO_MARKET]->(m1),

    (t2)-[:FROM_FARMER]->(f2),
    (t2)-[:INVOLVES]->(c2),
    (t2)-[:TO_MARKET]->(m2),

    (t3)-[:FROM_FARMER]->(f4),
    (t3)-[:INVOLVES]->(c3),
    (t3)-[:TO_MARKET]->(m1)`,
    { adminHash, buyerHash }
  );

  console.log('✅ AgriLink database seeded successfully.');
  console.log('Admin login: admin / admin123');
  console.log('Buyer login: market / market123');
}

seed()
  .catch((error) => console.error('❌ Seed failed:', error))
  .finally(async () => closeDriver());
