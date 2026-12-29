import { NextResponse } from "next/server";
import { one } from "@/lib/db";
import { buildTenantIcs } from "@/lib/ics";
import { planLimits } from "@/lib/permissions";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  // The feed URL ends in .ics (Google Calendar needs the extension), so strip it before lookup.
  const token = (await params).token?.replace(/\.ics$/i, "");
  if (!token || !/^[a-z0-9]{24,}$/i.test(token)) {
    return NextResponse.json({ error: "Calendário não encontrado." }, { status: 404 });
  }

  const tenant = await one<{ id: string; name: string; plan_code: "inicial" | "profissional" | "empresarial" }>(
    "select id, name, plan_code from tenants where calendar_token = $1",
    [token],
  );
  if (!tenant) {
    return NextResponse.json({ error: "Calendário não encontrado." }, { status: 404 });
  }
  if (!planLimits(tenant.plan_code).calendarSync) {
    return NextResponse.json(
      { error: "A sincronização de calendário está disponível a partir do plano Profissional." },
      { status: 403 },
    );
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
