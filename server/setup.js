import { readFile } from 'node:fs/promises';
import { pool } from './db.js';

for (const file of ['schema.sql', 'seed.sql']) {
  await pool.query(await readFile(new URL(file, import.meta.url), 'utf8'));
}
await pool.end();
console.log('Database ready');
