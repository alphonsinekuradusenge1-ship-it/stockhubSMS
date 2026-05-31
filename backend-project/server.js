const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');

const PORT = process.env.PORT || 5000;
const DB_NAME = process.env.DB_NAME || 'kalfa';


const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
};

const app = express();
app.use(cors());
app.use(express.json());

let pool = mysql.createPool({
  ...dbConfig,
  database: DB_NAME,
  connectionLimit: 10,
  timezone: 'Z',
});

async function hasColumn(conn, table, column) {
  const [rows] = await conn.query(
    `SELECT COUNT(*) AS c FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?`,
    [DB_NAME, table, column]
  );
  return rows[0].c > 0;
}

async function recreateTables(conn) {
  await conn.query('SET FOREIGN_KEY_CHECKS = 0');
  await conn.query('DROP TABLE IF EXISTS stock_transactions');
  await conn.query('DROP TABLE IF EXISTS products');
  await conn.query('DROP TABLE IF EXISTS warehouses');
  await conn.query('DROP TABLE IF EXISTS users');
  await conn.query('SET FOREIGN_KEY_CHECKS = 1');

  await conn.query(`
    CREATE TABLE products (
      productCode VARCHAR(50) PRIMARY KEY,
      productName VARCHAR(255) NOT NULL,
      category VARCHAR(100) NOT NULL,
      quantityInStock INT NOT NULL DEFAULT 0,
      unitPrice DECIMAL(12,2) NOT NULL DEFAULT 0,
      supplierName VARCHAR(255) NOT NULL,
      dateReceived DATE NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  await conn.query(`
    CREATE TABLE warehouses (
      warehouseCode VARCHAR(50) PRIMARY KEY,
      warehouseName VARCHAR(255) NOT NULL,
      warehouseLocation VARCHAR(255) NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  await conn.query(`
    CREATE TABLE stock_transactions (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      productCode VARCHAR(50) NOT NULL,
      warehouseCode VARCHAR(50) NOT NULL,
      transactionDate DATETIME NOT NULL,
      quantityMoved INT NOT NULL,
      transactionType ENUM('IN','OUT') NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT fk_st_product FOREIGN KEY (productCode) REFERENCES products(productCode)
        ON UPDATE CASCADE ON DELETE RESTRICT,
      CONSTRAINT fk_st_warehouse FOREIGN KEY (warehouseCode) REFERENCES warehouses(warehouseCode)
        ON UPDATE CASCADE ON DELETE RESTRICT
    ) ENGINE=InnoDB;
  `);

  await conn.query(`
    CREATE TABLE users (
      id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);
}

function requireFields(obj, fields) {
  for (const f of fields) {
    if (obj[f] === undefined || obj[f] === null || obj[f] === '') return f;
  }
  return null;
}

function periodClause(column, period) {
  if (period === 'daily') return [`DATE(${column}) = CURDATE()`, []];
  if (period === 'weekly') return [`YEARWEEK(${column}, 1) = YEARWEEK(CURDATE(), 1)`, []];
  if (period === 'monthly') return [`YEAR(${column}) = YEAR(CURDATE()) AND MONTH(${column}) = MONTH(CURDATE())`, []];
  return ['1=1', []];
}

async function setupDatabase() {
  const adminPool = mysql.createPool({ ...dbConfig, connectionLimit: 2 });

  try {
    await adminPool.query(
      `CREATE DATABASE IF NOT EXISTS \`${DB_NAME}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );

    const conn = await adminPool.getConnection();
    try {
      await conn.query(`USE \`${DB_NAME}\``);

      const [tables] = await conn.query('SHOW TABLES LIKE "products"');
      if (tables.length === 0) {
        await recreateTables(conn);
      } else {
        const ok = await hasColumn(conn, 'products', 'category');
        if (!ok) {
          console.log('Old schema detected — recreating SMS tables…');
          await recreateTables(conn);
        } else {
          await conn.query(`
            CREATE TABLE IF NOT EXISTS stock_transactions (
              id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
              productCode VARCHAR(50) NOT NULL,
              warehouseCode VARCHAR(50) NOT NULL,
              transactionDate DATETIME NOT NULL,
              quantityMoved INT NOT NULL,
              transactionType ENUM('IN','OUT') NOT NULL,
              createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
              CONSTRAINT fk_st_product FOREIGN KEY (productCode) REFERENCES products(productCode)
                ON UPDATE CASCADE ON DELETE RESTRICT,
              CONSTRAINT fk_st_warehouse FOREIGN KEY (warehouseCode) REFERENCES warehouses(warehouseCode)
                ON UPDATE CASCADE ON DELETE RESTRICT
            ) ENGINE=InnoDB;
          `);
          await conn.query(`
            CREATE TABLE IF NOT EXISTS users (
              id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
              username VARCHAR(50) NOT NULL UNIQUE,
              password VARCHAR(255) NOT NULL,
              createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB;
          `);
        }
      }

      const [users] = await conn.query('SELECT id FROM users WHERE username = ? LIMIT 1', ['manager']);
      if (users.length === 0) {
        const hash = await bcrypt.hash('password123', 10);
        await conn.query('INSERT INTO users (username, password) VALUES (?, ?)', ['manager', hash]);
      }
    } finally {
      conn.release();
    }
  } finally {
    await adminPool.end();
  }

  if (pool) await pool.end();
  pool = mysql.createPool({
    ...dbConfig,
    database: DB_NAME,
    connectionLimit: 10,
    timezone: 'Z',
  });
}

async function applyStockDelta(conn, productCode, delta) {
  const [rows] = await conn.query('SELECT quantityInStock FROM products WHERE productCode = ? FOR UPDATE', [productCode]);
  if (rows.length === 0) throw new Error('Product not found');
  const next = rows[0].quantityInStock + delta;
  if (next < 0) throw new Error('Insufficient stock for OUT transaction');
  await conn.query('UPDATE products SET quantityInStock = ? WHERE productCode = ?', [next, productCode]);
  return next;
}

function transactionDelta(type, qty) {
  return type === 'IN' ? qty : -qty;
}

// ---------- Setup & Auth ----------
app.post('/api/setup-db', async (req, res) => {
  try {
    await setupDatabase();
    res.json({ ok: true, message: 'Database SMS ready' });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const missing = requireFields(req.body, ['username', 'password']);
    if (missing) return res.status(400).json({ ok: false, error: `Missing field: ${missing}` });

    const [rows] = await pool.query('SELECT * FROM users WHERE username = ? LIMIT 1', [req.body.username]);
    if (rows.length === 0) return res.status(401).json({ ok: false, error: 'Invalid username or password' });

    const match = await bcrypt.compare(req.body.password, rows[0].password);
    if (!match) return res.status(401).json({ ok: false, error: 'Invalid username or password' });

    res.json({ ok: true, user: { username: rows[0].username } });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.post('/api/auth/register', async (req, res) => {
  try {
    const missing = requireFields(req.body, ['username', 'password']);
    if (missing) return res.status(400).json({ ok: false, error: `Missing field: ${missing}` });

    const hash = await bcrypt.hash(req.body.password, 10);
    await pool.query('INSERT INTO users (username, password) VALUES (?, ?)', [req.body.username, hash]);
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

// ---------- Products (Insert + Retrieve only) ----------
app.post('/api/products', async (req, res) => {
  try {
    const fields = ['productCode', 'productName', 'category', 'unitPrice', 'supplierName', 'dateReceived'];
    const missing = requireFields(req.body, fields);
    if (missing) return res.status(400).json({ ok: false, error: `Missing field: ${missing}` });

    const qty = Number(req.body.quantityInStock) || 0;
    await pool.query(
      `INSERT INTO products (productCode, productName, category, quantityInStock, unitPrice, supplierName, dateReceived)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        req.body.productCode,
        req.body.productName,
        req.body.category,
        qty,
        Number(req.body.unitPrice),
        req.body.supplierName,
        req.body.dateReceived,
      ]
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products ORDER BY dateReceived DESC');
    res.json({ ok: true, data: rows });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/products/:productCode', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM products WHERE productCode = ? LIMIT 1', [req.params.productCode]);
    if (rows.length === 0) return res.status(404).json({ ok: false, error: 'Not found' });
    res.json({ ok: true, data: rows[0] });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ---------- Warehouses (Insert + Retrieve only) ----------
app.post('/api/warehouses', async (req, res) => {
  try {
    const missing = requireFields(req.body, ['warehouseCode', 'warehouseName', 'warehouseLocation']);
    if (missing) return res.status(400).json({ ok: false, error: `Missing field: ${missing}` });

    await pool.query(
      'INSERT INTO warehouses (warehouseCode, warehouseName, warehouseLocation) VALUES (?, ?, ?)',
      [req.body.warehouseCode, req.body.warehouseName, req.body.warehouseLocation]
    );
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ ok: false, error: e.message });
  }
});

app.get('/api/warehouses', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM warehouses ORDER BY createdAt DESC');
    res.json({ ok: true, data: rows });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/warehouses/:warehouseCode', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM warehouses WHERE warehouseCode = ? LIMIT 1', [req.params.warehouseCode]);
    if (rows.length === 0) return res.status(404).json({ ok: false, error: 'Not found' });
    res.json({ ok: true, data: rows[0] });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ---------- Transactions (full CRUD) ----------
app.post('/api/transactions', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const missing = requireFields(req.body, ['productCode', 'warehouseCode', 'transactionType', 'quantityMoved', 'transactionDate']);
    if (missing) return res.status(400).json({ ok: false, error: `Missing field: ${missing}` });

    const qty = Number(req.body.quantityMoved);
    const type = req.body.transactionType;
    if (!['IN', 'OUT'].includes(type)) return res.status(400).json({ ok: false, error: 'transactionType must be IN or OUT' });
    if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ ok: false, error: 'quantityMoved must be positive' });

    await conn.beginTransaction();
    const nextStock = await applyStockDelta(conn, req.body.productCode, transactionDelta(type, qty));

    const [result] = await conn.query(
      `INSERT INTO stock_transactions (productCode, warehouseCode, transactionDate, quantityMoved, transactionType)
       VALUES (?, ?, ?, ?, ?)`,
      [req.body.productCode, req.body.warehouseCode, req.body.transactionDate, qty, type]
    );

    await conn.commit();
    res.json({ ok: true, id: result.insertId, quantityInStock: nextStock });
  } catch (e) {
    try { await conn.rollback(); } catch (_) {}
    res.status(400).json({ ok: false, error: e.message });
  } finally {
    conn.release();
  }
});

app.get('/api/transactions', async (req, res) => {
  try {
    const { productCode, warehouseCode, type, period } = req.query;
    let sql = `SELECT st.*, p.productName, w.warehouseName
      FROM stock_transactions st
      JOIN products p ON p.productCode = st.productCode
      JOIN warehouses w ON w.warehouseCode = st.warehouseCode
      WHERE 1=1`;
    const params = [];

    if (productCode) { sql += ' AND st.productCode = ?'; params.push(productCode); }
    if (warehouseCode) { sql += ' AND st.warehouseCode = ?'; params.push(warehouseCode); }
    if (type && ['IN', 'OUT'].includes(type)) { sql += ' AND st.transactionType = ?'; params.push(type); }
    if (period) {
      const [clause] = periodClause('st.transactionDate', period);
      sql += ` AND ${clause}`;
    }

    sql += ' ORDER BY st.transactionDate DESC';
    const [rows] = await pool.query(sql, params);
    res.json({ ok: true, data: rows });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/transactions/:id', async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT st.*, p.productName, w.warehouseName
       FROM stock_transactions st
       JOIN products p ON p.productCode = st.productCode
       JOIN warehouses w ON w.warehouseCode = st.warehouseCode
       WHERE st.id = ? LIMIT 1`,
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ ok: false, error: 'Not found' });
    res.json({ ok: true, data: rows[0] });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.put('/api/transactions/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    const missing = requireFields(req.body, ['productCode', 'warehouseCode', 'transactionType', 'quantityMoved', 'transactionDate']);
    if (missing) return res.status(400).json({ ok: false, error: `Missing field: ${missing}` });

    const qty = Number(req.body.quantityMoved);
    const type = req.body.transactionType;
    if (!['IN', 'OUT'].includes(type)) return res.status(400).json({ ok: false, error: 'transactionType must be IN or OUT' });
    if (!Number.isFinite(qty) || qty <= 0) return res.status(400).json({ ok: false, error: 'quantityMoved must be positive' });

    await conn.beginTransaction();

    const [existing] = await conn.query('SELECT * FROM stock_transactions WHERE id = ? FOR UPDATE', [req.params.id]);
    if (existing.length === 0) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Transaction not found' });
    }

    const old = existing[0];
    await applyStockDelta(conn, old.productCode, -transactionDelta(old.transactionType, old.quantityMoved));
    const nextStock = await applyStockDelta(conn, req.body.productCode, transactionDelta(type, qty));

    await conn.query(
      `UPDATE stock_transactions SET productCode = ?, warehouseCode = ?, transactionDate = ?, quantityMoved = ?, transactionType = ?
       WHERE id = ?`,
      [req.body.productCode, req.body.warehouseCode, req.body.transactionDate, qty, type, req.params.id]
    );

    await conn.commit();
    res.json({ ok: true, quantityInStock: nextStock });
  } catch (e) {
    try { await conn.rollback(); } catch (_) {}
    res.status(400).json({ ok: false, error: e.message });
  } finally {
    conn.release();
  }
});

app.delete('/api/transactions/:id', async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const [existing] = await conn.query('SELECT * FROM stock_transactions WHERE id = ? FOR UPDATE', [req.params.id]);
    if (existing.length === 0) {
      await conn.rollback();
      return res.status(404).json({ ok: false, error: 'Transaction not found' });
    }

    const old = existing[0];
    const nextStock = await applyStockDelta(conn, old.productCode, -transactionDelta(old.transactionType, old.quantityMoved));
    await conn.query('DELETE FROM stock_transactions WHERE id = ?', [req.params.id]);

    await conn.commit();
    res.json({ ok: true, quantityInStock: nextStock });
  } catch (e) {
    try { await conn.rollback(); } catch (_) {}
    res.status(400).json({ ok: false, error: e.message });
  } finally {
    conn.release();
  }
});

// ---------- Reports ----------
app.get('/api/reports/stock', async (req, res) => {
  try {
    const period = req.query.period || 'daily';
    const [dateFilter] = periodClause('dateReceived', period);

    const [rows] = await pool.query(
      `SELECT productCode, productName, category, quantityInStock, unitPrice, supplierName, dateReceived
       FROM products WHERE ${dateFilter} OR quantityInStock > 0
       ORDER BY productName ASC`
    );

    const [summary] = await pool.query(
      `SELECT COUNT(*) AS productCount, SUM(quantityInStock) AS totalUnits, SUM(quantityInStock * unitPrice) AS totalValue
       FROM products`
    );

    res.json({ ok: true, period, data: rows, summary: summary[0] });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/reports/stock-in', async (req, res) => {
  try {
    const period = req.query.period || 'daily';
    const [dateFilter] = periodClause('st.transactionDate', period);

    const [rows] = await pool.query(
      `SELECT st.*, p.productName, w.warehouseName
       FROM stock_transactions st
       JOIN products p ON p.productCode = st.productCode
       JOIN warehouses w ON w.warehouseCode = st.warehouseCode
       WHERE st.transactionType = 'IN' AND ${dateFilter}
       ORDER BY st.transactionDate DESC`,
      []
    );

    const [summary] = await pool.query(
      `SELECT COUNT(*) AS transactionCount, COALESCE(SUM(quantityMoved), 0) AS totalQuantity
       FROM stock_transactions st WHERE st.transactionType = 'IN' AND ${dateFilter}`,
      []
    );

    res.json({ ok: true, period, data: rows, summary: summary[0] });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get('/api/reports/stock-out', async (req, res) => {
  try {
    const period = req.query.period || 'daily';
    const [dateFilter] = periodClause('st.transactionDate', period);

    const [rows] = await pool.query(
      `SELECT st.*, p.productName, w.warehouseName
       FROM stock_transactions st
       JOIN products p ON p.productCode = st.productCode
       JOIN warehouses w ON w.warehouseCode = st.warehouseCode
       WHERE st.transactionType = 'OUT' AND ${dateFilter}
       ORDER BY st.transactionDate DESC`,
      []
    );

    const [summary] = await pool.query(
      `SELECT COUNT(*) AS transactionCount, COALESCE(SUM(quantityMoved), 0) AS totalQuantity
       FROM stock_transactions st WHERE st.transactionType = 'OUT' AND ${dateFilter}`,
      []
    );

    res.json({ ok: true, period, data: rows, summary: summary[0] });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

async function startServer() {
  try {
    await setupDatabase();
    console.log('Database SMS ready');
  } catch (e) {
    console.error('Database setup failed:', e.message);
    console.error('Check MySQL is running and DB_USER/DB_PASSWORD are correct.');
  }

  const server = app.listen(PORT, () => {
    console.log(`StockHub SMS backend running on http://localhost:${PORT}`);
    console.log(`Database: ${DB_NAME} | Default login: manager / password123`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`Port ${PORT} is still in use. Run: npm run stop`);
    } else {
      console.error('Server failed to start:', err.message);
    }
    process.exit(1);
  });
}

startServer();
