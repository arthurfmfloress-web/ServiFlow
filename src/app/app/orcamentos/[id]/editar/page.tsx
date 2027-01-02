import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { QuoteForm } from "@/components/quote-form";
import { updateQuoteAction } from "@/app/app/orcamentos/actions";
import { requireApp } from "@/lib/access";
import { one, rows } from "@/lib/db";
import type { Quote } from "@/lib/types";

export default async function EditarOrcamentoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireApp("orcamentos");
  const { id } = await params;

  const quote = await one<Quote>("select * from quotes where id = $1 and tenant_id = $2", [
    id,
    session.tenant.id,
  ]);
  if (!quote) notFound();

  const [clients, catalog] = await Promise.all([
    rows<{ id: string; name: string }>(
      "select id, name from clients where tenant_id = $1 order by name asc",
      [session.tenant.id],
    ),
    // Só o preço final vai para o formulário. Custos e percentual ficam fora.
    rows<{ id: string; name: string; description: string | null; price_cents: number }>(
      "select id, name, description, price_cents from service_catalog where tenant_id = $1 order by name asc",
      [session.tenant.id],
    ),
  ]);
  const action = updateQuoteAction.bind(null, quote.id);

  return (
    <>
      <PageHeader
        title={`Editar ${quote.number}`}
        description="Alterações recalculam o valor final da proposta."
        actions={
          <Link href={`/app/orcamentos/${quote.id}`} className="text-sm text-muted hover:text-ink">
            Cancelar
          </Link>
        }
      />
      <QuoteForm
        action={action}
        clients={clients}
        catalog={catalog}
        quote={quote}
        submitLabel="Salvar alterações"
      />
    </>
  );
}
