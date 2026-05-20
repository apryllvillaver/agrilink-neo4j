# AgriLink: A Neo4j-Based Farm-to-Market Supply Request System

AgriLink is a web system for ITD110 NoSQL Databases Case Study #2. It uses Neo4j to model connected agriculture and food system data: farmers, farms, crops, markets, supply requests, and transactions.

## Features

- Admin / Agriculture Officer UI
- Market / Buyer UI
- Login/logout
- CRUD for farmers, farms, crops, markets, and transactions
- Supply request workflow for buyers
- Admin request approval/rejection/completion
- Dashboard with charts
- Neo4j graph visualization
- JSON backup download
- HCI-friendly minimalist responsive interface

## Tech Stack

- Frontend: React + Vite
- Backend: Node.js + Express
- Database: Neo4j Desktop
- Driver: neo4j-driver
- Charts: Recharts
- UI Alerts: react-hot-toast

## Neo4j Desktop Setup

1. Open Neo4j Desktop.
2. Create a new project.
3. Create a local DBMS.
4. Set your password.
5. Start the database.
6. Keep the Bolt URI as:

```txt
bolt://localhost:7687
```

## Backend Setup

Open a terminal in the backend folder:

```bash
cd backend
npm install
```

Create `.env` by copying `.env.example`:

```bash
copy .env.example .env
```

For macOS/Linux:

```bash
cp .env.example .env
```

Edit `.env` and set your Neo4j password:

```env
PORT=5000
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=neo4j123
JWT_SECRET=agrilink_secret_change_this
```

Seed the database:

```bash
npm run seed
```

Start the backend:

```bash
npm run dev
```

Backend runs at:

```txt
http://localhost:5001
```

## Frontend Setup

Open a second terminal in the frontend folder:

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at:

```txt
http://localhost:5173
```

## Demo Accounts

Admin / Agriculture Officer:

```txt
username: admin
password: admin123
```

Market / Buyer:

```txt
username: market
password: market123
```



