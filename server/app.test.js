// Runs against the database in DATABASE_URL and resets it.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { app } from './app.js';
import { pool } from './db.js';

let server, base;
const send = (path, body) => fetch(base + path, {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
});
const reset = async () => {
  for (const f of ['schema.sql', 'seed.sql']) {
    await pool.query(await readFile(new URL(f, import.meta.url), 'utf8'));
  }
};

before(async () => {
  await reset();
  server = app.listen(0);
  base = `http://localhost:${server.address().port}`;
});
after(async () => { await reset(); server.close(); await pool.end(); });

test('dashboard lists low stock', async () => {
  const data = await (await fetch(`${base}/api/dashboard`)).json();
  assert.equal(data.products, 7);
  assert.equal(data.lowStock.length, 3);
});

test('stock cannot go below zero', async () => {
  const res = await send('/api/products/1/movements', { change: -999 });
  assert.equal(res.status, 409);
});

test('stock movement updates quantity', async () => {
  const res = await send('/api/products/1/movements', { change: -2, note: 'Sale' });
  assert.equal((await res.json()).quantity, 40);
});

test('duplicate SKU is rejected', async () => {
  const res = await send('/api/products', {
    sku: 'GRN-001', name: 'x', category: 'y', quantity: 1, reorder_level: 1, unit_price: 1,
  });
  assert.equal(res.status, 409);
});
