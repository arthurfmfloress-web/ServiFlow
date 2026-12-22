import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Card, Field, Input, Select, Textarea } from "@/components/ui";
import { DateInput } from "@/components/date-input";
import { toDateInput } from "@/lib/format";
import { APPOINTMENT_STATUS_LABEL } from "@/lib/types";
import type { FormState } from "@/lib/validation";

export type AppointmentDefaults = {
  client_id?: string;
  service_id?: string | null;
  title?: string;
  address?: string | null;
  assigned_to?: string | null;
  starts_at?: string;
  ends_at?: string;
  status?: string;
  notes?: string | null;
};

function timeOf(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function AppointmentForm({
  action,
  clients,
  services,
  users,
  defaults,
  submitLabel,
}: {
  action: (state: FormState, formData: FormData) => Promise<FormState>;
  clients: Array<{ id: string; name: string }>;
  services: Array<{ id: string; name: string; client_id: string }>;
  users: Array<{ id: string; name: string }>;
  defaults?: AppointmentDefaults;
  submitLabel: string;
}) {
  return (
    <ActionForm action={action}>
      <Card className="p-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cliente *" htmlFor="client_id">
            <Select id="client_id" name="client_id" required defaultValue={defaults?.client_id ?? ""}>
              <option value="">Selecione o cliente</option>
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Serviço vinculado" htmlFor="service_id" hint="Opcional. O serviço passa para Agendado.">
            <Select id="service_id" name="service_id" defaultValue={defaults?.service_id ?? ""}>
              <option value="">Sem vínculo</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Título do atendimento *" htmlFor="title">
              <Input id="title" name="title" required defaultValue={defaults?.title ?? ""} placeholder="Ex.: Manutenção preventiva" />
            </Field>
          </div>
          <Field label="Data *" htmlFor="date" hint="Formato dd/mm/aaaa.">
            <DateInput
              id="date"
              name="date"
              required
              defaultValue={defaults?.starts_at ? toDateInput(defaults.starts_at) : ""}
            />
          </Field>
          <Field label="Responsável" htmlFor="assigned_to">
            <Select id="assigned_to" name="assigned_to" defaultValue={defaults?.assigned_to ?? ""}>
              <option value="">Não definido</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Início *" htmlFor="start_time">
            <Input id="start_time" name="start_time" type="time" required defaultValue={timeOf(defaults?.starts_at)} />
          </Field>
          <Field label="Término *" htmlFor="end_time">
            <Input id="end_time" name="end_time" type="time" required defaultValue={timeOf(defaults?.ends_at)} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Endereço do atendimento" htmlFor="address" hint="Deixe vazio para usar o endereço do cliente.">
              <Input id="address" name="address" defaultValue={defaults?.address ?? ""} placeholder="Rua, número, bairro" />
            </Field>
          </div>
          <Field label="Status" htmlFor="status">
            <Select id="status" name="status" defaultValue={defaults?.status ?? "agendado"}>
              {Object.entries(APPOINTMENT_STATUS_LABEL).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Observações" htmlFor="notes">
              <Textarea id="notes" name="notes" defaultValue={defaults?.notes ?? ""} />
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
