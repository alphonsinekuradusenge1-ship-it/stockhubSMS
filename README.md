# Stock Management System (SMS) — StockHub Ltd

National Practical Exam 2026 | Node.js + React.js + MySQL + Tailwind CSS

> **Rename this folder** to `FirstName_LastName_National_Practical_Exam_2026` using your real names before submission.

## Project Structure

```
FirstName_LastName_National_Practical_Exam_2026/
├── ERD.md                 # Entity Relationship Diagram
├── README.md
├── backend-project/       # Node.js + Express + MySQL
└── frontend-project/      # React.js + Tailwind CSS + Axios
```

## Requirements Checklist

- [x] ERD with PKs, FKs, cardinalities (`ERD.md`)
- [x] MySQL database **SMS** with Product, Warehouse, StockTransaction tables
- [x] React.js frontend with Tailwind CSS (responsive)
- [x] Node.js + Express backend
- [x] Menu: Products, Warehouses, Transactions, Reports, Logout
- [x] Insert on all 3 forms; Update/Delete/Retrieve on Transactions only
- [x] User login (username + password)
- [x] Axios integration with backend
- [x] Daily / Weekly / Monthly reports (stock, stock-in, stock-out)

## Prerequisites

- Node.js 18+
- MySQL 8+ running locally
- npm

## Setup & Run

### 1. Backend

```bash
cd backend-project
npm install
npm start
```

Backend runs at **http://localhost:5000**

Environment variables (optional):

| Variable | Default |
|----------|---------|
| DB_HOST | localhost |
| DB_PORT | 3306 |
| DB_USER | root |
| DB_PASSWORD | (empty) |
| DB_NAME | SMS |

### 2. Frontend

```bash
cd frontend-project
npm install
npm start
```

Frontend runs at **http://localhost:3000**

### 3. Login

| Username | Password |
|----------|----------|
| manager | password123 |

Database tables are created automatically on first load via `/api/setup-db`.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/setup-db | Create SMS database & tables |
| POST | /api/auth/login | User login |
| POST | /api/products | Insert product |
| GET | /api/products | List products |
| POST | /api/warehouses | Insert warehouse |
| GET | /api/warehouses | List warehouses |
| POST | /api/transactions | Insert transaction |
| GET | /api/transactions | List transactions |
| PUT | /api/transactions/:id | Update transaction |
| DELETE | /api/transactions/:id | Delete transaction |
| GET | /api/reports/stock?period=daily\|weekly\|monthly | Available stock report |
| GET | /api/reports/stock-in?period=... | Stock in report |
| GET | /api/reports/stock-out?period=... | Stock out report |

## Tech Stack

- **Frontend:** React.js, Tailwind CSS, Axios, Create React App
- **Backend:** Node.js, Express.js, mysql2, bcryptjs
- **Database:** MySQL (database: SMS)
