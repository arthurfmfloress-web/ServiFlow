import Link from "next/link";
import { Alert, PageHeader } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Card, Field, Input, Select, Textarea } from "@/components/ui";
import { createServiceAction } from "@/app/app/servicos/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { SERVICE_STATUS_LABEL } from "@/lib/types";

export default async function NovoServicoPage({
  searchParams,
}: {
  searchParams: Promise<{ cliente?: string }>;
}) {
  const session = await requireApp("servicos");
  const params = await searchParams;
  const clients = await rows<{ id: string; name: string }>(
    "select id, name from clients where tenant_id = $1 order by name asc",
    [session.tenant.id],
  );

  return (
    <>
      <PageHeader
        title="Novo serviço"
        description="Use para atendimentos que não passaram por orçamento."
        actions={
          <Link href="/app/servicos" className="text-sm text-muted hover:text-ink">
            Voltar
          </Link>
        }
      />
      {clients.length === 0 ? (
        <div className="mb-4">
          <Alert tone="warning">
            Cadastre um cliente antes de criar um serviço.{" "}
            <Link href="/app/clientes/novo" className="font-medium underline">
              Cadastrar cliente
            </Link>
          </Alert>
        </div>
      ) : null}

      <ActionForm action={createServiceAction}>
        <Card className="p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Cliente *" htmlFor="client_id">
              <Select id="client_id" name="client_id" required defaultValue={params.cliente ?? ""}>
                <option value="">Selecione o cliente</option>
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Status inicial" htmlFor="status">
              <Select id="status" name="status" defaultValue="solicitado">
                {Object.entries(SERVICE_STATUS_LABEL).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Serviço *" htmlFor="name">
                <Input id="name" name="name" required placeholder="Ex.: Limpeza de split" />
              </Field>
            </div>
            <Field label="Valor (R$)" htmlFor="value">
              <Input id="value" name="value" inputMode="decimal" placeholder="0,00" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Descrição" htmlFor="description">
                <Textarea id="description" name="description" placeholder="Detalhes do atendimento" />
              </Field>
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <SubmitButton>Criar serviço</SubmitButton>
          </div>
        </Card>
      </ActionForm>
    </>
  );
}
