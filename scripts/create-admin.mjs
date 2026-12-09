/**
 * Creates (or promotes) a platform administrator.
 *
 * Local database (default):
 *   node scripts/create-admin.mjs "Nome" email@dominio.com "senha"
 *
 * Supabase / any Postgres:
 *   DATABASE_URL="postgresql://..." node scripts/create-admin.mjs "Nome" email@dominio.com "senha"
 *
 * The schema must exist first. Visit /api/health once after the deploy, or run
 * supabase/schema.sql in the Supabase SQL editor.
 */
import { randomBytes, randomUUID, scryptSync } from 'node:crypto';
import { mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const [name, email, password] = process.argv.slice(2);

if (!name || !email || !password) {
  console.error('Uso: node scripts/create-admin.mjs "Nome" email@dominio.com "senha"');
  process.exit(1);
}
if (password.length < 8) {
  console.error('A senha precisa ter ao menos 8 caracteres.');
  process.exit(1);
}

function hash(value) {
  const salt = randomBytes(16).toString('hex');
  return `scrypt$${salt}$${scryptSync(value, salt, 64).toString('hex')}`;
}

const connectionString = (process.env.DATABASE_URL || process.env.SUPABASE_DB_URL || '').trim();
const hashValue = hash(password);
const mail = email.toLowerCase();

if (connectionString) {
  const { default: pg } = await import('pg');
  const local = /localhost|127\.0\.0\.1/.test(connectionString);
  const pool = new pg.Pool({
    connectionString,
    ssl: local ? undefined : { rejectUnauthorized: false },
    connectionTimeoutMillis: 15000,
  });

  try {
    const tables = await pool.query("select to_regclass('public.users') as t");
    if (!tables.rows[0]?.t) {
      console.error(
        'A tabela users não existe neste banco. Abra a aplicação uma vez (/api/health) ou rode supabase/schema.sql.',
      );
      process.exit(1);
    }

    const existing = await pool.query('select id from users where lower(email) = $1', [mail]);
    if (existing.rows.length > 0) {
      await pool.query(
        'update users set is_platform_admin = true, password_hash = $1, tenant_id = null where lower(email) = $2',
        [hashValue, mail],
      );
      console.log(`Conta existente promovida a administradora: ${mail}`);
    } else {
      await pool.query(
        `insert into users (id, tenant_id, name, email, password_hash, role, is_platform_admin)
         values ($1, null, $2, $3, $4, 'owner', true)`,
        [randomUUID(), name, mail, hashValue],
      );
      console.log(`Administrador criado no Postgres: ${mail}`);
    }
  } finally {
    await pool.end();
  }
} else {
  const dataDir = process.env.PGLITE_DIR
    ? path.resolve(process.env.PGLITE_DIR)
    : path.resolve(process.cwd(), '.data', 'pglite');

  // Two writers on the embedded database corrupt the write-ahead log.
  const lockFile = path.resolve(process.cwd(), '.data', 'app.lock');
  try {
    const lock = JSON.parse(await readFile(lockFile, 'utf8'));
    if (lock?.pid) {
      process.kill(Number(lock.pid), 0);
      console.error(
        `O servidor está rodando (pid ${lock.pid}). Pare o servidor (Ctrl+C) e rode este comando de novo.`,
      );
      process.exit(1);
    }
  } catch {
    // No lock file or a stale one: safe to continue.
  }

  await mkdir(path.dirname(dataDir), { recursive: true });
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite(dataDir);

  const tables = await db.query("select 1 from information_schema.tables where table_name = 'users'");
  if (tables.rows.length === 0) {
    console.error('Banco ainda não inicializado. Rode "npm run dev" uma vez e tente de novo.');
    process.exit(1);
  }

  const existing = await db.query('select id from users where lower(email) = $1', [mail]);
  if (existing.rows.length > 0) {
    await db.query(
      "update users set is_platform_admin = true, password_hash = $1, tenant_id = null where lower(email) = $2",
      [hashValue, mail],
    );
    console.log(`Conta existente promovida a administradora: ${mail}`);
  } else {
    await db.query(
      `insert into users (id, tenant_id, name, email, password_hash, role, is_platform_admin)
       values ($1, null, $2, $3, $4, 'owner', true)`,
      [randomUUID(), name, mail, hashValue],
    );
    console.log(`Administrador criado: ${mail}`);
  }

  await db.close();
}
