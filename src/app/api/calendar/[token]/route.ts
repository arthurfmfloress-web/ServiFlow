import { NextResponse } from "next/server";
import { one } from "@/lib/db";
import { buildTenantIcs } from "@/lib/ics";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!token || !/^[a-z0-9]{24,}$/i.test(token)) {
    return NextResponse.json({ error: "Calendário não encontrado." }, { status: 404 });
  }

  const tenant = await one<{ id: string; name: string }>(
    "select id, name from tenants where calendar_token = $1",
    [token],
  );
  if (!tenant) {
    return NextResponse.json({ error: "Calendário não encontrado." }, { status: 404 });
  }

  const ics = await buildTenantIcs(tenant.id, tenant.name);
  return new NextResponse(ics ?? "", {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="serviflow.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
