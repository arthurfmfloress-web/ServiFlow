import Link from "next/link";
import { PageHeader } from "@/components/ui";
import { ClientForm } from "@/components/client-form";
import { createClientAction } from "@/app/app/clientes/actions";
import { requireApp } from "@/lib/access";

export default async function NovoClientePage() {
  await requireApp("clientes");
  return (
    <>
      <PageHeader
        title="Novo cliente"
        description="Os dados ficam disponíveis para orçamentos, agenda e financeiro."
        actions={
          <Link href="/app/clientes" className="text-sm text-muted hover:text-ink">
            Voltar para clientes
          </Link>
        }
      />
      <ClientForm action={createClientAction} submitLabel="Cadastrar cliente" />
    </>
  );
}
