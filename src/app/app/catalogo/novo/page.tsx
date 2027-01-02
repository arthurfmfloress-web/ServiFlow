import Link from "next/link";
import { redirect } from "next/navigation";
import { PageHeader } from "@/components/ui";
import { CatalogForm } from "@/components/catalog-form";
import { createCatalogServiceAction } from "@/app/app/catalogo/actions";
import { requireApp } from "@/lib/access";
import { isManager } from "@/lib/permissions";

export default async function NovoCatalogoPage() {
  const session = await requireApp("catalogo");
  if (!isManager(session.role)) redirect("/app/catalogo");

  return (
    <>
      <PageHeader
        title="Novo serviço do catálogo"
        description="Informe o valor do produto e o percentual de mão de obra. O preço final é calculado sozinho."
        actions={
          <Link href="/app/catalogo" className="text-sm text-muted hover:text-ink">
            Voltar
          </Link>
        }
      />
      <CatalogForm action={createCatalogServiceAction} submitLabel="Cadastrar serviço" />
    </>
  );
}
