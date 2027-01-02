import "server-only";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { PLAN_SEED, SCHEMA_SQL } from "@/lib/schema";
import { SCHEMA_V7_SQL } from "@/lib/schema-v7";

type Row = Record<string, unknown>;

export interface DbDriver {
  query<T = Row>(sql: string, params?: unknown[]): Promise<T[]>;
  exec(sql: string): Promise<void>;
}

/** Bump this when SCHEMA_SQL changes. New statements must be additive (if not exists). */
const SCHEMA_VERSION = "7";
const LOCK_KEY = 9153301;

const rawConnectionString = (process.env.DATABASE_URL ?? process.env.SUPABASE_DB_URL ?? "").trim();

/**
 * Supabase caps the Session pooler at 15 clients per project. Vercel runs many serverless
 * instances, so use the Transaction pooler (port 6543) for Supabase pooler URLs.
 * Set DATABASE_POOL_MODE=session to keep the original port.
 */
function resolveConnectionString(raw: string): string {
  if (!raw) return raw;
  const mode = (process.env.DATABASE_POOL_MODE ?? "").trim().toLowerCase();
  if (mode === "session") return raw;
  return raw.replace(/(\.pooler\.supabase\.com):5432(?=[/?#]|$)/i, "$1:6543");
}

const connectionString = resolveConnectionString(rawConnectionString);
const isProduction = process.env.NODE_ENV === "production";

/** Tells which connection mode is in use. Shown by /api/health. */
export function poolMode(): "transaction" | "session" | "direct" | "embedded" {
  if (!rawConnectionString) return "embedded";
  if (/\.pooler\.supabase\.com:6543(?=[/?#]|$)/i.test(connectionString)) return "transaction";
  if (/\.pooler\.supabase\.com/i.test(connectionString)) return "session";
  return "direct";
}

const globalForDb = globalThis as unknown as { __sfDb?: Promise<DbDriver> };

function params(value: unknown[] = []): unknown[] {
  return value;
}

/**
 * Creates tables once and seeds the plans without overwriting prices that the
 * platform administrator already changed.
 */
async function prepare(driver: DbDriver): Promise<void> {
  let version: string | null = null;
  try {
    const meta = await driver.query<{ value: string }>(
      "select value from _serviflow_meta where key = 'schema_version'",
    );
    version = meta[0]?.value ?? null;
  } catch {
    version = null; // Table does not exist yet.
  }

  if (version !== SCHEMA_VERSION) {
    // Plan copy follows the current version, but only when the admin did not edit the plan.
    const previousFeatures: Record<string, string[][]> = {
      inicial: [
        [
          "Cadastro de clientes e histórico",
          "Orçamentos em PDF",
          "Agenda diária, semanal e mensal",
          "Ciclo completo de serviços",
          "Controle financeiro completo",
          "Relatórios e exportação",
          "Controle de materiais e estoque",
          "Contratos e serviços recorrentes",
          "NFS-e com a sua conta Focus NFe",
          "Sincronização com Google Calendar e Outlook",
          "3 usuários",
          "Suporte por e-mail",
        ],
        [
          "Cadastro de clientes e histórico (até 50 clientes)",
          "Orçamentos em PDF",
          "Agenda diária, semanal e mensal",
          "Ciclo completo de serviços",
          "Controle financeiro completo",
          "Relatórios e exportação",
          "1 usuário",
          "Materiais e estoque (até 30 itens)",
          "Contratos recorrentes (até 5 ativos)",
          "NFS-e: até 10 notas por mês",
          "Suporte por e-mail",
        ],
      ],
      profissional: [
        [
          "Todos os recursos do Inicial",
          "Envio por WhatsApp Business API",
          "Usuários ilimitados no plano",
          "Histórico completo de serviços",
          "Suporte prioritário",
        ],
        [
          "Todos os recursos do Inicial",
          "Controle financeiro completo",
          "Relatórios e exportação",
          "Histórico completo de serviços",
          "Usuários ilimitados no plano",
        ],
      ],
      empresarial: [
        [
          "Todos os recursos do Profissional",
          "Gestão de equipe",
          "Permissões de usuários",
          "Recursos administrativos avançados",
          "Suporte prioritário",
        ],
      ],
    };

    // Everything runs in one transaction, so the advisory lock works on the transaction
    // pooler and only one serverless instance migrates at a time.
    await driver.exec("begin");
    try {
      await driver.query("select pg_advisory_xact_lock($1::bigint)", [LOCK_KEY]);

      // Another instance may have finished the migration while this one waited for the lock.
      // to_regclass returns null instead of failing when the meta table does not exist yet,
      // which would abort the transaction.
      const exists = await driver.query<{ present: boolean }>(
        "select to_regclass('_serviflow_meta') is not null as present",
      );
      let migratedVersion: string | null = null;
      if (exists[0]?.present) {
        const current = await driver.query<{ value: string }>(
          "select value from _serviflow_meta where key = 'schema_version'",
        );
        migratedVersion = current[0]?.value ?? null;
      }
      if (migratedVersion !== SCHEMA_VERSION) {
        await driver.exec(SCHEMA_SQL);
        await driver.exec(SCHEMA_V7_SQL);
        await driver.query(
          `insert into _serviflow_meta (key, value) values ('schema_version', $1)
           on conflict (key) do update set value = excluded.value`,
          [SCHEMA_VERSION],
        );
        for (const plan of PLAN_SEED) {
          const variants = previousFeatures[plan.code];
          if (!variants) continue;
          for (const oldFeatures of variants) {
            await driver.query(
              `update plans set features = $1::jsonb where code = $2 and features = $3::jsonb`,
              [JSON.stringify(plan.features), plan.code, JSON.stringify(oldFeatures)],
            );
          }
        }
      }
      await driver.exec("commit");
    } catch (error) {
      await driver.exec("rollback").catch(() => undefined);
      throw error;
    }
  }

  for (const plan of PLAN_SEED) {
    await driver.query(
      `insert into plans (code, name, price_cents, features, sort)
       values ($1,$2,$3,$4::jsonb,$5)
       on conflict (code) do nothing`,
      [plan.code, plan.name, plan.price_cents, JSON.stringify(plan.features), plan.sort],
    );
  }
}

/** Postgres driver: Supabase (or any managed Postgres) in production. */
async function createPostgresDriver(): Promise<DbDriver> {
  const pgModule = await import("pg");
  const pg = pgModule.default;

  // Keep DATE columns as "YYYY-MM-DD" so calendar dates are not shifted by timezone.
  pg.types.setTypeParser(1082, (value: string) => value);

  const local = /localhost|127\.0\.0\.1/.test(connectionString);
  const pool = new pg.Pool({
    connectionString,
    // One connection per serverless instance. The transaction pooler shares backend
    // connections, so this does not limit other instances.
    max: Math.max(1, Number(process.env.PG_POOL_MAX ?? 1)),
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 5000,
    allowExitOnIdle: true,
    ssl: local ? undefined : { rejectUnauthorized: false },
  });

  const driver: DbDriver = {
    async query<T>(sql: string, values: unknown[] = []) {
      const result = await pool.query(sql, params(values) as never[]);
      return result.rows as T[];
    },
    async exec(sql: string) {
      await pool.query(sql);
    },
  };

  const client = await pool.connect();
  try {
    const migration: DbDriver = {
      async query<T>(sql: string, values: unknown[] = []) {
        const result = await client.query(sql, params(values) as never[]);
        return result.rows as T[];
      },
      async exec(sql: string) {
        await client.query(sql);
      },
    };
    await prepare(migration);
  } finally {
    client.release();
  }

  return driver;
}

/** Embedded Postgres for local development: one file, one process. */
async function createEmbeddedDriver(): Promise<DbDriver> {
  const dataDir = process.env.PGLITE_DIR
    ? path.resolve(process.env.PGLITE_DIR)
    : path.resolve(process.cwd(), ".data", "pglite");

  await mkdir(dataDir, { recursive: true });
  // Marker read by scripts/: a second process on the same files corrupts them.
  await writeFile(
    path.resolve(process.cwd(), ".data", "app.lock"),
    JSON.stringify({ pid: process.pid, at: new Date().toISOString() }),
    "utf8",
  ).catch(() => undefined);

  const { PGlite } = await import("@electric-sql/pglite");
  const client = new PGlite(dataDir, {
    relaxedDurability: false,
    parsers: { 1082: (value: string) => value },
  });
  await client.waitReady;

  const driver: DbDriver = {
    async query<T>(sql: string, values: unknown[] = []) {
      const result = await client.query<T>(sql, params(values) as never[]);
      return result.rows;
    },
    async exec(sql: string) {
      await client.exec(sql);
    },
  };

  await prepare(driver);
  return driver;
}

export function db(): Promise<DbDriver> {
  if (!globalForDb.__sfDb) {
    const created = connectionString
      ? createPostgresDriver()
      : isProduction
        ? Promise.reject(
            new Error(
              "DATABASE_URL não configurada. Defina a URL do Postgres (Supabase) nas variáveis da Vercel.",
            ),
          )
        : createEmbeddedDriver();
    // Drop a failed connection attempt so the next request can try again instead of
    // keeping this instance broken until it is recycled.
    globalForDb.__sfDb = created.catch((error) => {
      globalForDb.__sfDb = undefined;
      throw error;
    });
  }
  return globalForDb.__sfDb;
}

/** Run a statement that returns rows. */
export async function rows<T = Row>(sql: string, values: unknown[] = []): Promise<T[]> {
  const driver = await db();
  return driver.query<T>(sql, values);
}

export async function one<T = Row>(sql: string, values: unknown[] = []): Promise<T | null> {
  const list = await rows<T>(sql, values);
  return list[0] ?? null;
}

export async function exec(sql: string): Promise<void> {
  const driver = await db();
  await driver.exec(sql);
}
