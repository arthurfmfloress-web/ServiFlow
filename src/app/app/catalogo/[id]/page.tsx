import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { CatalogForm } from "@/components/catalog-form";
import { updateCatalogServiceAction } from "@/app/app/catalogo/actions";
import { requireApp } from "@/lib/access";
import { one } from "@/lib/db";
import { isManager } from "@/lib/permissions";

export default async function EditarCatalogoPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireApp("catalogo");
  if (!isManager(session.role)) redirect("/app/catalogo");
  const { id } = await params;
  const item = await one<{
    id: string;
    name: string;
    description: string | null;
    product_cost_cents: number;
    labor_percent: string | number;
  }>(
    "select id, name, description, product_cost_cents, labor_percent from service_catalog where id = $1 and tenant_id = $2",
    [id, session.tenant.id],
  );
  if (!item) notFound();

  const action = updateCatalogServiceAction.bind(null, item.id);

  return (
    <>
      <PageHeader
        title="Editar serviço do catálogo"
        description={item.name}
        actions={
          <Link href="/app/catalogo" className="text-sm text-muted hover:text-ink">
            Voltar
          </Link>
        }
      />
      <CatalogForm
        action={action}
        submitLabel="Salvar alterações"
        initial={{
          name: item.name,
          description: item.description ?? "",
          product_cost_cents: Number(item.product_cost_cents),
          labor_percent: Number(item.labor_percent),
        }}
      />
    </>
  );
}
