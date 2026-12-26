import { NextResponse } from "next/server";
import { one, poolMode } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const driver = process.env.DATABASE_URL || process.env.SUPABASE_DB_URL ? "postgres" : "embedded";

  try {
    const result = await one<{ version: string | null; tenants: number }>(
      `select (select value from _serviflow_meta where key = 'schema_version') as version,
              (select count(*)::int from tenants) as tenants`,
    );
    return NextResponse.json({
      ok: true,
      driver,
      pool: poolMode(),
      schema: result?.version ?? null,
      tenants: Number(result?.tenants ?? 0),
    });
  } catch (error) {
    console.error("[ServiFlow] health check failed", error);
    return NextResponse.json(
      { ok: false, driver, pool: poolMode(), error: error instanceof Error ? error.message : "erro desconhecido" },
      { status: 500 },
    );
  }
}
