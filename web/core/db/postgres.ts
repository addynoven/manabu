import pg from 'pg';
import fs from 'fs';
import path from 'path';

let pool: pg.Pool | null = null;

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', 'db', 'postgres']);

/**
 * TLS policy: certificates are always verified. Providers with public CAs
 * (Neon, Supabase, RDS...) need nothing extra; PGSSL_CA / ca.pem is only for
 * private CAs. Plain connections are allowed solely to local development hosts.
 */
function resolveSslConfig(connectionString: string | undefined, ca: string | undefined) {
  const host = connectionString ? safeHostname(connectionString) : process.env.PGHOST;
  if (host && LOCAL_HOSTS.has(host)) return false;
  return ca ? { rejectUnauthorized: true, ca } : { rejectUnauthorized: true };
}

/**
 * DATABASE_URL is split into explicit fields: handing pg the raw URL (with
 * ?sslmode=require) hangs against Neon on Node 24 (Vercel), while explicit
 * host/user/password plus an `ssl` object connects in milliseconds.
 */
function connectionFieldsFromUrl(connectionString: string): pg.PoolConfig {
  const url = new URL(connectionString);
  return {
    host: url.hostname,
    port: Number(url.port || 5432),
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    database: decodeURIComponent(url.pathname.slice(1)) || undefined,
  };
}

function safeHostname(connectionString: string): string | undefined {
  try {
    return new URL(connectionString).hostname;
  } catch {
    return undefined;
  }
}

export function getDbPool(): pg.Pool {
  if (pool) return pool;

  let ca: string | undefined;
  if (process.env.PGSSL_CA) {
    ca = process.env.PGSSL_CA;
  } else {
    const caPath = path.resolve(process.cwd(), 'ca.pem');
    if (fs.existsSync(caPath)) {
      ca = fs.readFileSync(caPath, 'utf8');
    }
  }

  const connectionString = process.env.DATABASE_URL;
  const sslConfig = resolveSslConfig(connectionString, ca);
  const poolOptions = {
    ssl: sslConfig,
    max: 5,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };

  pool = connectionString
    ? new pg.Pool({ ...connectionFieldsFromUrl(connectionString), ...poolOptions })
    : new pg.Pool({
        host: process.env.PGHOST,
        port: Number(process.env.PGPORT || 5432),
        user: process.env.PGUSER,
        password: process.env.PGPASSWORD,
        database: process.env.PGDATABASE || 'postgres',
        ...poolOptions,
      });

  pool.on('error', (err) => {
    console.error('[DB] Unexpected error on idle PostgreSQL client:', err);
  });

  return pool;
}

export async function query<T extends pg.QueryResultRow = any>(
  text: string,
  params?: any[]
): Promise<pg.QueryResult<T>> {
  const p = getDbPool();
  return p.query<T>(text, params);
}

export async function withTransaction<T>(
  callback: (client: pg.PoolClient) => Promise<T>
): Promise<T> {
  const p = getDbPool();
  const client = await p.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
