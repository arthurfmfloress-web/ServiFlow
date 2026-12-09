import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { ClientForm } from "@/components/client-form";
import { updateClientAction } from "@/app/app/clientes/actions";
import { requireApp } from "@/lib/access";
import { one } from "@/lib/db";
import type { Client } from "@/lib/types";

export default async function EditarClientePage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireApp("clientes");
  const { id } = await params;
  const client = await one<Client>("select * from clients where id = $1 and tenant_id = $2", [
    id,
    session.tenant.id,
  ]);
  if (!client) notFound();

  const action = updateClientAction.bind(null, client.id);

  return (
    <>
      <PageHeader
        title="Editar cliente"
        description={client.name}
        actions={
          <Link href={`/app/clientes/${client.id}`} className="text-sm text-muted hover:text-ink">
            Cancelar
          </Link>
        }
      />
      <ClientForm action={action} client={client} submitLabel="Salvar alterações" />
    </>
  );
}
