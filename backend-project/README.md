# Backend (Single-file)

Express + MySQL (mysql2/promise). All backend logic is in **server.js**.

## 1) Install
```bash
cd backend-project
npm install
```

## 2) Configure MySQL
Set these env vars (or update in code defaults):
- `DB_HOST` (default `localhost`)
- `DB_PORT` (default `3306`)
- `DB_USER` (default `root`)
- `DB_PASSWORD` (default empty)
- `DB_NAME` (default `kalfa`)
- `PORT` (default `5000`)

## 3) Setup tables
Start backend first, then run:
- `POST http://localhost:5000/api/setup-db`

Example with curl:
```bash
curl -X POST http://localhost:5000/api/setup-db
```

## 4) Run
```bash
npm start
```

## API quick map
- `POST /api/products`
- `GET /api/products`
- `PUT /api/products/:productCode`
- `DELETE /api/products/:productCode`

- `POST /api/warehouses`
- `GET /api/warehouses`
- `PUT /api/warehouses/:warehouseCode`
- `DELETE /api/warehouses/:warehouseCode`

- `POST /api/transactions`
- `GET /api/transactions`

- `GET /api/reports/stock`

