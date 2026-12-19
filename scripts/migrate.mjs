// Migration runner: aplica migrations/*.sql por ordem, regista aplicadas em schema_migrations.
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
const { Pool } = pg;

const dir = path.join(process.cwd(), 'migrations');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
  name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);

for (const file of files) {
  const seen = await pool.query('SELECT 1 FROM schema_migrations WHERE name = $1', [file]);
  if (seen.rowCount > 0) {
    console.log('·', file, '(já aplicada)');
    continue;
  }
  const sql = fs.readFileSync(path.join(dir, file), 'utf8');
  await pool.query(sql);
  await pool.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
  console.log('✓', file);
}

await pool.end();
console.log('Migrations OK');
