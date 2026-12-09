import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { one } from "@/lib/db";
import { buildQuotePdf } from "@/lib/pdf";
import type { Client, Quote, Tenant } from "@/lib/types";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session?.tenant) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  const { id } = await params;
  const tenantId = session.tenant.id;

  const quote = await one<Quote>("select * from quotes where id = $1 and tenant_id = $2", [
    id,
    tenantId,
  ]);
  if (!quote) return NextResponse.json({ error: "Orçamento não encontrado." }, { status: 404 });

  const client = await one<Client>("select * from clients where id = $1 and tenant_id = $2", [
    quote.client_id,
    tenantId,
  ]);
  if (!client) return NextResponse.json({ error: "Cliente não encontrado." }, { status: 404 });

  const tenant = await one<Tenant>("select * from tenants where id = $1", [tenantId]);
  if (!tenant) return NextResponse.json({ error: "Empresa não encontrada." }, { status: 404 });

  const pdf = await buildQuotePdf({ tenant, client, quote, ownerName: session.name });

  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="orcamento-${quote.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
