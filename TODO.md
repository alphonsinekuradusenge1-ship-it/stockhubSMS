# TODO - Stock Management System (MySQL + React)

- [x] Create MySQL database `kalfa` and tables (`products`, `warehouses`, `stock_transactions`) via backend `POST /api/setup-db`
- [x] Add PKs/FKs:
  - [x] `products.productCode` (PK)
  - [x] `warehouses.warehouseCode` (PK)
  - [x] `stock_transactions.productCode` (FK)
  - [x] `stock_transactions.warehouseCode` (FK)
- [x] Implement backend Express + MySQL in a **single file**: `backend-project/server.js`
- [x] Implement CRUD APIs for Products and Warehouses
- [x] Implement Transactions APIs:
  - [x] `POST /api/transactions` (creates transaction + updates stock)
  - [x] `GET /api/transactions` (history)
- [x] Implement Reports:
  - [x] `GET /api/reports/stock`
- [x] Initialize frontend project (`frontend-project`)
- [x] Setup React + Tailwind UI (Products/Warehouses/Transactions/Reports/Logout stub)
- [ ] Add run instructions to root README (optional)
- [ ] Testing: CRUD flows + stock update via transactions

