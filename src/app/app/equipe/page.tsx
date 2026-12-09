import { Alert, Badge, Card, CardHeader, Field, Icon, Input, PageHeader, Select } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { InlineForm } from "@/components/inline-form";
import {
  createTeamMemberAction,
  removeMemberAction,
  updateMemberRoleAction,
} from "@/app/app/equipe/actions";
import { requireApp } from "@/lib/access";
import { rows } from "@/lib/db";
import { dateBR, dateTimeBR } from "@/lib/format";

const ROLE_LABEL: Record<string, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
};

export default async function EquipePage() {
  const session = await requireApp("equipe");

  const members = await rows<{
    id: string;
    name: string;
    email: string;
    role: string;
    created_at: string;
    last_login_at: string | null;
  }>(
    `select id, name, email, role, created_at, last_login_at from users
      where tenant_id = $1 order by
        case role when 'owner' then 0 when 'admin' then 1 else 2 end, name asc`,
    [session.tenant.id],
  );

  const canManage = session.role === "owner";

  return (
    <>
      <PageHeader
        title="Equipe"
        description="Usuários da empresa, permissões e acesso ao sistema."
      />

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Usuários da empresa" description={`${members.length} usuário(s)`} />
          <ul className="divide-y divide-line">
            {members.map((member) => (
              <li key={member.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand-dark">
                  {member.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">
                    {member.name}
                    {member.id === session.id ? <span className="ml-1.5 text-xs text-muted">(você)</span> : null}
                  </p>
                  <p className="truncate text-xs text-muted">{member.email}</p>
                  <p className="text-[0.7rem] text-muted">
                    Desde {dateBR(member.created_at)}
                    {member.last_login_at ? ` · último acesso ${dateTimeBR(member.last_login_at)}` : " · nunca acessou"}
                  </p>
                </div>
                <Badge tone={member.role === "owner" ? "brand" : "neutral"}>
                  {ROLE_LABEL[member.role]}
                </Badge>
                {canManage && member.role !== "owner" ? (
                  <div className="flex items-center gap-1.5">
                    <InlineForm
                      action={updateMemberRoleAction}
                      fields={{ id: member.id, role: member.role === "admin" ? "member" : "admin" }}
                      label={member.role === "admin" ? "Tornar membro" : "Tornar admin"}
                      variant="ghost"
                    />
                    <InlineForm
                      action={removeMemberAction}
                      fields={{ id: member.id }}
                      label="Remover"
                      variant="danger"
                      confirm={`Remover ${member.name} da empresa?`}
                    />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
          {!canManage ? (
            <div className="border-t border-line px-5 py-3">
              <Alert tone="brand">Somente o proprietário pode alterar permissões e remover usuários.</Alert>
            </div>
          ) : null}
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-semibold text-ink">Adicionar usuário</h2>
          <p className="mt-1 text-xs text-muted">
            O novo usuário acessa apenas os dados desta empresa.
          </p>
          {canManage ? (
            <div className="mt-4">
              <ActionForm action={createTeamMemberAction} className="space-y-3">
                <Field label="Nome" htmlFor="name">
                  <Input id="name" name="name" required placeholder="Nome do colaborador" />
                </Field>
                <Field label="E-mail" htmlFor="email">
                  <Input id="email" name="email" type="email" required placeholder="colaborador@empresa.com.br" />
                </Field>
                <Field label="Senha inicial" htmlFor="password" hint="Mínimo de 8 caracteres.">
                  <Input id="password" name="password" type="password" required minLength={8} />
                </Field>
                <Field label="Perfil" htmlFor="role">
                  <Select id="role" name="role" defaultValue="member">
                    <option value="member">Membro — opera o dia a dia</option>
                    <option value="admin">Administrador — configurações e exclusões</option>
                  </Select>
                </Field>
                <SubmitButton className="w-full">Adicionar usuário</SubmitButton>
              </ActionForm>
            </div>
          ) : (
            <p className="mt-4 rounded-xl bg-canvas p-3 text-sm text-muted">
              Peça ao proprietário da conta para adicionar novos usuários.
            </p>
          )}

          <div className="mt-5 rounded-xl border border-line p-3">
            <p className="flex items-center gap-1.5 text-xs font-medium text-ink">
              <Icon name="shield" className="h-3.5 w-3.5 text-brand" /> Permissões
            </p>
            <ul className="mt-2 space-y-1 text-xs text-muted">
              <li>Proprietário: acesso total, equipe, configurações e exclusões.</li>
              <li>Administrador: configurações, exclusões e operação.</li>
              <li>Membro: clientes, orçamentos, agenda, serviços e financeiro.</li>
            </ul>
          </div>
        </Card>
      </div>
    </>
  );
}
