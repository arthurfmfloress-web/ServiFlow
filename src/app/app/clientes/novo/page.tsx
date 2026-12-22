import Link from "next/link";
import { Alert, PageHeader } from "@/components/ui";
import { ClientForm } from "@/components/client-form";
import { createClientAction } from "@/app/app/clientes/actions";
import { requireApp } from "@/lib/access";
import { one } from "@/lib/db";
import { PLAN_LABEL, planLimits } from "@/lib/permissions";

export default async function NovoClientePage() {
  const session = await requireApp("clientes");
  const limit = planLimits(session.tenant.plan_code).clients;
  const count = await one<{ total: number }>(
    "select count(*)::int as total from clients where tenant_id = $1",
    [session.tenant.id],
  );
  const total = Number(count?.total ?? 0);
  const full = limit !== null && total >= limit;

  return (
    <>
      <PageHeader
        title="Novo cliente"
        description={
          limit === null
            ? "Os dados ficam disponíveis para orçamentos, agenda e financeiro. Clientes ilimitados no seu plano."
            : `Os dados ficam disponíveis para orçamentos, agenda e financeiro. Plano ${PLAN_LABEL[session.tenant.plan_code]}: ${total} de ${limit} clientes usados.`
        }
        actions={
          <Link href="/app/clientes" className="text-sm text-muted hover:text-ink">
            Voltar para clientes
          </Link>
        }
      />
      {full ? (
        <div className="mb-4">
          <Alert tone="warning">
            Você atingiu o limite de {limit} clientes do plano {PLAN_LABEL[session.tenant.plan_code]}.{" "}
            <Link href="/app/planos" className="font-medium underline">
              Ver planos para liberar mais
            </Link>
            .
          </Alert>
        </div>
      ) : null}
      <ClientForm action={createClientAction} submitLabel="Cadastrar cliente" />
    </>
  );
}
