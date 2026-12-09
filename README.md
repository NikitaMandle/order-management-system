# OrderFlow — MERN Order Management System

A single MERN application implementing all three tasks from the supplied Full Stack Developer Assessment.

## Features

### Task 1 — Multi-store order management
- `POST /api/orders`: create an order.
- `GET /api/orders?store_id=STORE-001&page=1&limit=10`: filter and paginate orders.
- `PATCH /api/orders/:id/status`: update status.
- React pages for order creation, listing, filtering and status updates.
- Zod request validation and centralized error handling.
- MongoDB indexes for `store_id` and `created_at`.

### Task 2 — Real-time notifications
- Socket.IO events: `order:created` and `order:status-updated`.
- Store rooms: clients emit `store:join` with a store ID.
- Frontend reconnects automatically and refreshes the relevant order query.

### Task 3 — Archival and analytics
- `POST /api/orders/archive-old-orders`: moves orders older than 30 days into `orders_archive` (MongoDB collection).
- `GET /api/analytics/orders-per-day`
- `GET /api/analytics/revenue-per-store`
- `GET /api/analytics/top-items`
- Analytics include both active and archived orders.

## Requirements
- Node.js 20+
- npm
- MongoDB 6+ (or Docker Desktop)

## Run locally

1. Start MongoDB locally, or use Docker:

   ```bash
   docker compose up -d mongo
   ```

2. Create your environment file:

   ```bash
   cp .env.example .env
   ```

   On Windows PowerShell, use `Copy-Item .env.example .env`.

3. Install dependencies from the project root:

   ```bash
   npm install
   ```

4. Start backend and frontend:

   ```bash
   npm run dev
   ```

5. Open:
   - Frontend: http://localhost:5173
   - Backend health: http://localhost:5000/api/health

6. Optional sample data (run in another terminal):

   ```bash
   npm run seed -w backend
   ```

## Run everything with Docker

```bash
docker compose up --build
```

Open http://localhost:5173. The Docker frontend points to the backend at `http://localhost:5000`; this is suitable for local Docker Desktop access.

## API examples

Create:
```http
POST /api/orders
Content-Type: application/json

{
  "store_id": "STORE-001",
  "items": [
    { "item_id": "ITEM-101", "qty": 2 }
  ],
  "total_amount": 300
}
```

List:
```http
GET /api/orders?store_id=STORE-001&page=1&limit=10
```

Update:
```http
PATCH /api/orders/ORDER_OBJECT_ID/status
Content-Type: application/json

{ "status": "PREPARING" }
```

Archive:
```http
POST /api/orders/archive-old-orders
```

Analytics:
```http
GET /api/analytics/orders-per-day
GET /api/analytics/revenue-per-store
GET /api/analytics/top-items
```

## Socket.IO client contract

Connect to the backend origin and emit `store:join` with the store ID. Listen for:
- `order:created`
- `order:status-updated`

The server broadcasts each event only to the matching `store:<store_id>` room.

## Important implementation notes / assumptions

- The assessment does not provide a product catalogue or pricing source. The create-order form therefore accepts item IDs, quantities and the order total from the user. In a production system, calculate the total on the server from trusted product prices instead of trusting a client-supplied total.
- The assessment asks for an archive table. With MongoDB, this is implemented as a separate `orders_archive` collection.
- The archive operation uses a MongoDB transaction. Transactions require a replica set (including a single-node replica set); a standalone local MongoDB server does not support transactions. For Docker local development, the simple compose service starts a standalone MongoDB. If archival fails with a transaction/replica-set error, configure MongoDB as a single-node replica set or use a managed MongoDB Atlas deployment. Do not silently remove transaction protection in production.
- Store-room membership is a routing mechanism, not authentication. Add authenticated users and authorize their store access before production deployment.
- Analytics currently aggregate active and archived collections separately and merge the small result sets in application memory. For very large datasets, use a dedicated reporting collection or a replica-set aggregation strategy.
- No authentication was specified in the assessment, so authentication/roles are not included.

## Suggested manual test sequence
1. Create two orders in `STORE-001` and one in `STORE-002`.
2. Open two browser windows and view the same store filter; create an order in one window and verify the other refreshes.
3. Change an order status and verify the status updates live in the other window.
4. Check all analytics endpoints.
5. For archive testing, create a test record with an old `created_at` value directly in MongoDB, then run the archive endpoint against a replica-set-enabled MongoDB instance.

## Before submission
- Add your name and repository URL.
- Test the endpoints and UI locally.
- Deploy backend with a managed MongoDB replica set, and frontend with the correct `VITE_API_URL` and `VITE_SOCKET_URL`.
- Add screenshots and a short walkthrough if time permits.
