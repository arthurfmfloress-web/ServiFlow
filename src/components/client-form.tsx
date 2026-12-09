import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Card, Field, Input, Textarea } from "@/components/ui";
import type { Client } from "@/lib/types";
import type { FormState } from "@/lib/validation";

export function ClientForm({
  action,
  client,
  submitLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  client?: Client;
  submitLabel: string;
}) {
  return (
    <ActionForm action={action}>
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Nome completo *" htmlFor="name">
              <Input id="name" name="name" required defaultValue={client?.name ?? ""} placeholder="Nome do cliente" />
            </Field>
          </div>
          <Field label="Telefone" htmlFor="phone">
            <Input id="phone" name="phone" defaultValue={client?.phone ?? ""} placeholder="(11) 3333-0000" />
          </Field>
          <Field label="WhatsApp" htmlFor="whatsapp" hint="Usado nos atalhos de mensagem.">
            <Input id="whatsapp" name="whatsapp" defaultValue={client?.whatsapp ?? ""} placeholder="(11) 99999-0000" />
          </Field>
          <Field label="E-mail" htmlFor="email">
            <Input id="email" name="email" type="email" defaultValue={client?.email ?? ""} placeholder="cliente@email.com" />
          </Field>
          <Field label="CPF / CNPJ" htmlFor="document" hint="Opcional.">
            <Input id="document" name="document" defaultValue={client?.document ?? ""} placeholder="000.000.000-00" />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Endereço" htmlFor="address">
              <Input
                id="address"
                name="address"
                defaultValue={client?.address ?? ""}
                placeholder="Rua, número, bairro, cidade"
              />
            </Field>
          </div>
          <div className="sm:col-span-2">
            <Field label="Observações" htmlFor="notes">
              <Textarea id="notes" name="notes" defaultValue={client?.notes ?? ""} placeholder="Informações úteis sobre o cliente" />
            </Field>
          </div>
        </div>
        <div className="mt-5 flex justify-end">
          <SubmitButton>{submitLabel}</SubmitButton>
        </div>
      </Card>
    </ActionForm>
  );
}
