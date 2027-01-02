import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { rows } from "@/lib/db";
import { planHasFeature, roleCanAccess } from "@/lib/permissions";
import { brl, dateBR, dateTimeBR } from "@/lib/format";

function toCsv(headers: string[], data: Array<Array<string | number | null>>): string {
  const escape = (value: string | number | null) => {
    const text = value === null || value === undefined ? "" : String(value);
    return `"${text.replace(/"/g, '""')}"`;
  };
  const lines = [headers.map(escape).join(";")];
  for (const row of data) lines.push(row.map(escape).join(";"));
  return `\uFEFF${lines.join("\r\n")}`;
}

export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.tenant) {
    return NextResponse.json({ error: "Não autenticado." }, { status: 401 });
  }
  if (
    !planHasFeature(session.tenant.plan_code, "relatorios") ||
    !roleCanAccess(session.role, "relatorios")
  ) {
    return NextResponse.json({ error: "Seu perfil não tem acesso a relatórios." }, { status: 403 });
  }

  const url = new URL(request.url);
  const tipo = url.searchParams.get("tipo") ?? "financeiro";
  const from = url.searchParams.get("de") ?? "1900-01-01";
  const to = url.searchParams.get("ate") ?? "2999-12-31";
  const tenantId = session.tenant.id;

  let csv = "";
  let filename = `serviflow-${tipo}.csv`;

  if (tipo === "financeiro") {
    const data = await rows<{
      type: string;
      category: string;
      description: string;
      amount_cents: number;
      status: string;
      due_date: string | null;
      paid_at: string | null;
      client_name: string | null;
    }>(
      `select f.type, f.category, f.description, f.amount_cents, f.status, f.due_date, f.paid_at,
              c.name as client_name
         from finance_entries f left join clients c on c.id = f.client_id
        where f.tenant_id = $1
          and coalesce(f.paid_at, f.created_at) >= $2::date
          and coalesce(f.paid_at, f.created_at) < ($3::date + interval '1 day')
        order by coalesce(f.paid_at, f.created_at) desc`,
      [tenantId, from, to],
    );
    csv = toCsv(
      ["Tipo", "Categoria", "Descrição", "Cliente", "Valor", "Status", "Vencimento", "Pago em"],
      data.map((row) => [
        row.type,
        row.category,
        row.description,
        row.client_name,
        brl(row.amount_cents),
        row.status,
        dateBR(row.due_date),
        row.paid_at ? dateTimeBR(row.paid_at) : "",
      ]),
    );
  } else if (tipo === "servicos") {
    const data = await rows<{
      name: string;
      client_name: string;
      value_cents: number;
      status: string;
      created_at: string;
      completed_at: string | null;
    }>(
      `select s.name, c.name as client_name, s.value_cents, s.status, s.created_at, s.completed_at
         from services s join clients c on c.id = s.client_id
        where s.tenant_id = $1 order by s.created_at desc`,
      [tenantId],
    );
    csv = toCsv(
      ["Serviço", "Cliente", "Valor", "Status", "Aberto em", "Concluído em"],
      data.map((row) => [
        row.name,
        row.client_name,
        brl(row.value_cents),
        row.status,
        dateTimeBR(row.created_at),
        row.completed_at ? dateTimeBR(row.completed_at) : "",
      ]),
    );
  } else if (tipo === "clientes") {
    const data = await rows<{
      name: string;
      phone: string | null;
      email: string | null;
      document: string | null;
      address: string | null;
      created_at: string;
      service_count: number;
    }>(
      `select c.name, c.phone, c.email, c.document, c.address, c.created_at,
              count(s.id)::int as service_count
         from clients c left join services s on s.client_id = c.id
        where c.tenant_id = $1 group by c.id order by c.name asc`,
      [tenantId],
    );
    csv = toCsv(
      ["Cliente", "Telefone", "E-mail", "CPF/CNPJ", "Endereço", "Cadastrado em", "Serviços"],
      data.map((row) => [
        row.name,
        row.phone,
        row.email,
        row.document,
        row.address,
        dateBR(row.created_at),
        row.service_count,
      ]),
    );
  } else if (tipo === "orcamentos") {
    const data = await rows<{
      number: string;
      client_name: string;
      service_name: string;
      total_cents: number;
      status: string;
      created_at: string;
      valid_until: string | null;
    }>(
      `select q.number, c.name as client_name, q.service_name, q.total_cents, q.status,
              q.created_at, q.valid_until
         from quotes q join clients c on c.id = q.client_id
        where q.tenant_id = $1 order by q.created_at desc`,
      [tenantId],
    );
    csv = toCsv(
      ["Número", "Cliente", "Serviço", "Total", "Status", "Emitido em", "Validade"],
      data.map((row) => [
        row.number,
        row.client_name,
        row.service_name,
        brl(row.total_cents),
        row.status,
        dateBR(row.created_at),
        dateBR(row.valid_until),
      ]),
    );
  } else {
    return NextResponse.json({ error: "Tipo de relatório inválido." }, { status: 400 });
  }

  filename = `serviflow-${tipo}-${from}-a-${to}.csv`;

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
