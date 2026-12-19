// Arranque da aplicação: aplica migrations e garante o admin.
// Corre antes do servidor (npm start). Tudo idempotente.
import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import bn from 'bcryptjs';

const { Pool } = pg;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

/* migrations */
const dir = path.join(process.cwd(), 'migrations');
const files = fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();
await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
  name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())`);
for (const file of files) {
  const seen = await pool.query('SELECT 1 FROM schema_migrations WHERE name = $1', [file]);
  if (seen.rowCount > 0) continue;
  await pool.query(fs.readFileSync(path.join(dir, file), 'utf8'));
  await pool.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
  console.log('migration aplicada:', file);
}

/* admin a partir do ambiente (opcional) */
const email = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? '';
if (email && password && password.length >= 8) {
  const hash = await bn.hash(password, 12);
  const user = await pool.query(
    `INSERT INTO users (email, password_hash, name, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (lower(btrim(email))) DO NOTHING RETURNING id`,
    [email, hash, 'Nhá Artista'],
  );
  if (user.rowCount > 0) {
    console.log('admin criado');
  } else {
    await pool.query(
      `UPDATE users SET password_hash = $1, role = 'admin', status = 'active'
       WHERE lower(btrim(email)) = $2`,
      [hash, email],
    );
    console.log('admin atualizado');
  }
}

await pool.end();
console.log('bootstrap OK');
