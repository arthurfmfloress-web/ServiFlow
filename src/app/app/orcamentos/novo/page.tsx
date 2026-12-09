import Link from "next/link";
import { Alert, PageHeader } from "@/components/ui";
import { QuoteForm } from "@/components/quote-form";
import { createQuoteAction } from "@/app/app/orcamentos/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";

export default async function NovoOrcamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string }>;
}) {
  const session = await requireApp("orcamentos");
  const params = await searchParams;
  const clients = await rows<{ id: string; name: string }>(
    "select id, name from clients where tenant_id = $1 order by name asc",
    [session.tenant.id],
  );

  return (
    <>
      <PageHeader
        title="Novo orçamento"
        description="Preencha os dados da proposta. O número é gerado automaticamente."
        actions={
          <Link href="/app/orcamentos" className="text-sm text-muted hover:text-ink">
            Voltar
          </Link>
        }
      />
      {clients.length === 0 ? (
        <div className="mb-4">
          <Alert tone="warning">
            Cadastre um cliente antes de criar um orçamento.{" "}
            <Link href="/app/clientes/novo" className="font-medium underline">
              Cadastrar cliente
            </Link>
          </Alert>
        </div>
      ) : null}
      <QuoteForm
        action={createQuoteAction}
        clients={clients}
        defaults={{ clientId: params.cliente }}
        submitLabel="Criar orçamento"
      />
    </>
  );
}
