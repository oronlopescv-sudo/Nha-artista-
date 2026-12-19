// Cria (ou re-põe) a conta do administrador. Passe passada por argumento.
// Uso: node --env-file=.env scripts/create-admin.mjs <email> <passe> [nome]
import pg from 'pg';
const { Pool } = pg;
import bn from 'bcryptjs';

const [emailArg, pwArg, nameArg] = process.argv.slice(2);
if (!emailArg || !pwArg) {
  console.error('uso: node scripts/create-admin.mjs <email> <passe> [nome]');
  process.exit(1);
}
const email = String(emailArg).trim().toLowerCase();
const name = nameArg ?? 'Administrador';

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 1 });
const hash = await bn.hash(String(pwArg), 12);

const user = await pool.query(
  `INSERT INTO users (email, password_hash, name, role)
   VALUES ($1, $2, $3, 'admin')
   ON CONFLICT (lower(btrim(email))) DO NOTHING
   RETURNING id`,
  [email, hash, name],
);

if (user.rowCount > 0) {
  console.log('OK — admin criado, id', user.rows[0].id);
} else {
  await pool.query(
    `UPDATE users SET password_hash = $1, role = 'admin', name = $2, status = 'active'
     WHERE lower(btrim(email)) = $3`,
    [hash, name, email],
  );
  console.log('OK — passe/estado re-postos para', email);
}

await pool.end();
