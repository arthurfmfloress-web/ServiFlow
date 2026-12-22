import Link from "next/link";
import { Badge, Card, CardHeader, Icon, PageHeader, Stat, buttonClass } from "@/components/ui";
import { InlineForm } from "@/components/inline-form";
import { setPlatformAdminAction } from "@/app/admin/actions";
import { requirePlatformAdmin } from "@/lib/auth";
import { one, rows } from "@/lib/db";
import { dateBR, dateTimeBR } from "@/lib/format";
import { PLAN_LABEL, STATUS_TONE, SUBSCRIPTION_LABEL } from "@/lib/permissions";
import type { PlanCode } from "@/lib/types";

const ROLE_LABEL: Record<string, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
};

type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  is_platform_admin: boolean;
  created_at: string;
  last_login_at: string | null;
  tenant_id: string | null;
  tenant_name: string | null;
  plan_code: PlanCode | null;
  subscription_status: string | null;
};

export default async function AdminUsuariosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; empresa?: string; papel?: string }>;
}) {
  const admin = await requirePlatformAdmin();
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const empresa = params.empresa ?? "todos";
  const papel = params.papel ?? "todos";

  const [users, tenants, totals] = await Promise.all([
    rows<AdminUserRow>(
      `select u.id, u.name, u.email, u.role, u.is_platform_admin, u.created_at, u.last_login_at,
              t.id as tenant_id, t.name as tenant_name, t.plan_code, t.subscription_status
         from users u
         left join tenants t on t.id = u.tenant_id
        where ($1 = '' or u.name ilike '%' || $1 || '%' or u.email ilike '%' || $1 || '%')
          and ($2 = 'todos' or ($2 = 'plataforma' and u.tenant_id is null) or u.tenant_id::text = $2)
          and ($3 = 'todos'
               or ($3 = 'plataforma' and u.is_platform_admin)
               or ($3 <> 'plataforma' and u.role = $3))
        order by u.created_at desc`,
      [q, empresa, papel],
    ),
    rows<{ id: string; name: string; plan_code: PlanCode }>(
      `select t.id, t.name, t.plan_code
         from tenants t
        where exists (select 1 from users u where u.tenant_id = t.id)
        order by t.name asc`,
    ),
    one<{ total: number; platform_admins: number; recent_logins: number }>(
      `select count(*)::int as total,
              count(*) filter (where is_platform_admin)::int as platform_admins,
              count(*) filter (where last_login_at > now() - interval '7 days')::int as recent_logins
         from users`,
    ),
  ]);

  return (
    <>
      <PageHeader
        title="Usuários"
        description="Todos os usuários da plataforma, com empresa, plano e acesso."
      />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Stat
          label="Usuários cadastrados"
          value={String(totals?.total ?? 0)}
          hint="Inclui administradores da plataforma"
          icon="team"
          tone="brand"
        />
        <Stat
          label="Administradores da plataforma"
          value={String(totals?.platform_admins ?? 0)}
          hint="Acesso ao painel /admin"
          icon="shield"
          tone="neutral"
        />
        <Stat
          label="Acessos nos últimos 7 dias"
          value={String(totals?.recent_logins ?? 0)}
          hint="Pelo último login registrado"
          icon="clock"
          tone="success"
        />
      </div>

      <Card className="mb-4 p-3">
        <form className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              name="q"
              defaultValue={q}
              placeholder="Buscar por nome ou e-mail"
              className="w-full rounded-xl border border-line bg-surface py-2.5 pl-9 pr-3 text-sm focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
            />
          </div>
          <select
            name="empresa"
            defaultValue={empresa}
            className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink"
          >
            <option value="todos">Todas as empresas</option>
            <option value="plataforma">Sem empresa (plataforma)</option>
            {tenants.map((tenant) => (
              <option key={tenant.id} value={tenant.id}>
                {tenant.name}
              </option>
            ))}
          </select>
          <select
            name="papel"
            defaultValue={papel}
            className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm text-ink"
          >
            <option value="todos">Todos os perfis</option>
            <option value="owner">Proprietário</option>
            <option value="admin">Administrador</option>
            <option value="member">Membro</option>
            <option value="plataforma">Administrador da plataforma</option>
          </select>
          <button type="submit" className={buttonClass("outline", "md")}>Filtrar</button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader title="Lista de usuários" description={`${users.length} usuário(s) encontrado(s)`} />
        <div className="scroll-thin overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                <th className="px-5 py-3 text-left font-medium">Usuário</th>
                <th className="px-3 py-3 text-left font-medium">Empresa</th>
                <th className="px-3 py-3 text-left font-medium">Plano</th>
                <th className="px-3 py-3 text-left font-medium">Perfil</th>
                <th className="px-3 py-3 text-left font-medium">Cadastro</th>
                <th className="px-3 py-3 text-left font-medium">Último acesso</th>
                <th className="px-5 py-3 text-right font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                  <td className="px-5 py-3">
                    <p className="font-medium text-ink">
                      {user.name}
                      {user.id === admin.id ? <span className="ml-1.5 text-xs text-muted">(você)</span> : null}
                    </p>
                    <p className="text-xs text-muted">{user.email}</p>
                  </td>
                  <td className="px-3 py-3">
                    {user.tenant_id ? (
                      <Link href={`/admin/empresas/${user.tenant_id}`} className="text-ink hover:text-brand">
                        {user.tenant_name}
                      </Link>
                    ) : (
                      <span className="text-muted">Plataforma</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    {user.plan_code ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone="neutral">{PLAN_LABEL[user.plan_code]}</Badge>
                        {user.subscription_status ? (
                          <Badge tone={STATUS_TONE[user.subscription_status] ?? "neutral"}>
                            {SUBSCRIPTION_LABEL[user.subscription_status] ?? user.subscription_status}
                          </Badge>
                        ) : null}
                      </div>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={user.role === "owner" ? "brand" : "neutral"}>
                        {ROLE_LABEL[user.role] ?? user.role}
                      </Badge>
                      {user.is_platform_admin ? <Badge tone="success">Plataforma</Badge> : null}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-muted">{dateBR(user.created_at)}</td>
                  <td className="px-3 py-3 text-muted">
                    {user.last_login_at ? dateTimeBR(user.last_login_at) : "nunca acessou"}
                  </td>
                  <td className="px-5 py-3 text-right">
                    {user.id === admin.id ? null : (
                      <InlineForm
                        action={setPlatformAdminAction}
                        fields={{ id: user.id, value: user.is_platform_admin ? "false" : "true" }}
                        label={user.is_platform_admin ? "Remover admin da plataforma" : "Tornar admin da plataforma"}
                        variant={user.is_platform_admin ? "danger" : "outline"}
                        confirm={
                          user.is_platform_admin
                            ? `Remover ${user.name} dos administradores da plataforma?`
                            : `Dar acesso ao painel da plataforma para ${user.name}?`
                        }
                      />
                    )}
                  </td>
                </tr>
              ))}
              {users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-muted">
                    Nenhum usuário encontrado.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
