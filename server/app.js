import express from 'express';
import { pool } from './db.js';

export const app = express();
app.use(express.json());

const isCount = (n) => Number.isInteger(n) && n >= 0 && n <= 1_000_000;

app.get('/api/products', async (req, res) => {
  const search = `%${req.query.search ?? ''}%`;
  const { rows } = await pool.query(
    `SELECT * FROM products WHERE name ILIKE $1 OR sku ILIKE $1 ORDER BY name`,
    [search],
  );
  res.json(rows);
});

app.post('/api/products', async (req, res) => {
  const { sku, name, category, quantity, reorder_level, unit_price } = req.body ?? {};
  const text = [sku, name, category].every((v) => typeof v === 'string' && v.trim());
  if (!text || !isCount(quantity) || !isCount(reorder_level) ||
      typeof unit_price !== 'number' || unit_price < 0 || unit_price >= 1e10) {
    return res.status(400).json({ error: 'Please fill in every field with a valid value' });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO products (sku, name, category, quantity, reorder_level, unit_price)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
      [sku.trim(), name.trim(), category.trim(), quantity, reorder_level, unit_price],
    );
    res.status(201).json(rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'That SKU already exists' });
    throw err;
  }
});

// Change stock and record the movement in one transaction
app.post('/api/products/:id/movements', async (req, res) => {
  const id = Number(req.params.id);
  const { change, note = '' } = req.body ?? {};
  if (!Number.isInteger(id) || !Number.isInteger(change) || change === 0 ||
      Math.abs(change) > 1_000_000) {
    return res.status(400).json({ error: 'Change must be a non-zero whole number' });
  }
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE products SET quantity = quantity + $1
       WHERE id = $2 AND quantity + $1 >= 0 RETURNING *`,
      [change, id],
    );
    if (!rows.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'Product not found or not enough stock' });
    }
    await client.query(
      'INSERT INTO movements (product_id, change, note) VALUES ($1,$2,$3)',
      [id, change, String(note).slice(0, 200)],
    );
    await client.query('COMMIT');
    res.status(201).json(rows[0]);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
});

app.get('/api/dashboard', async (_req, res) => {
  const [totals, low, recent] = await Promise.all([
    pool.query(`SELECT count(*)::int AS products,
                       coalesce(sum(quantity),0)::int AS units,
                       coalesce(sum(quantity * unit_price),0)::float AS value
                FROM products`),
    pool.query('SELECT * FROM products WHERE quantity <= reorder_level ORDER BY quantity'),
    pool.query(`SELECT m.id, m.change, m.note, m.created_at, p.name
                FROM movements m JOIN products p ON p.id = m.product_id
                ORDER BY m.id DESC LIMIT 6`),
  ]);
  res.json({ ...totals.rows[0], lowStock: low.rows, recent: recent.rows });
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Something went wrong' });
});
