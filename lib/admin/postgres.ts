import { Pool, type QueryResultRow } from "pg";

export const postgresUrl = () => process.env.IVS_DATABASE_URL?.trim() || "";
export const postgresConfigured = () => Boolean(postgresUrl());

let pool: Pool | null = null;

function db() {
  if (!postgresConfigured()) throw new Error("PostgreSQL не подключён");
  if (!pool) {
    pool = new Pool({
      connectionString: postgresUrl(),
      max: 8,
      idleTimeoutMillis: 10_000,
      connectionTimeoutMillis: 6_000,
    });
  }
  return pool;
}

async function query<T extends QueryResultRow>(text: string, values: unknown[] = []) {
  return db().query<T>(text, values);
}

export type StoreRow = { version: number; data: unknown };

export async function readContentRow(): Promise<StoreRow | null> {
  const result = await query<StoreRow>("select version, data from ivs_content where id = 1");
  return result.rows[0] ?? null;
}

export async function writeContentRow(version: number, data: unknown, nextVersion: number): Promise<boolean> {
  const result = await query<{ version: string }>(
    "update ivs_content set version = $1, data = $2::jsonb where id = 1 and version = $3 returning version",
    [nextVersion, JSON.stringify(data), version],
  );
  return result.rowCount === 1;
}

export async function readDirectoryRow(): Promise<StoreRow | null> {
  const result = await query<StoreRow>("select version, data from ivs_admin_directory where id = 1");
  return result.rows[0] ?? null;
}

export async function writeDirectoryRow(version: number, data: unknown, nextVersion: number): Promise<boolean> {
  const result = await query<{ version: string }>(
    "update ivs_admin_directory set version = $1, data = $2::jsonb where id = 1 and version = $3 returning version",
    [nextVersion, JSON.stringify(data), version],
  );
  return result.rowCount === 1;
}
