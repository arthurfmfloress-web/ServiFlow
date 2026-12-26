/**
 * ServiFlow schema.
 *
 * The same SQL runs on the embedded Postgres used in local development and on a
 * Supabase Postgres project. Every business row carries `tenant_id`; RLS policies
 * at the bottom of this file enforce isolation when the database is reached with
 * `app.tenant_id` set (see supabase/README.md).
 */
export const SCHEMA_SQL = `
create table if not exists _serviflow_meta (
  key text primary key,
  value text not null
);

create table if not exists plans (
  code text primary key,
  name text not null,
  price_cents integer not null,
  features jsonb not null default '[]'::jsonb,
  sort integer not null default 0
);

create table if not exists tenants (
  id uuid primary key,
  name text not null,
  slug text not null unique,
  plan_code text not null default 'inicial',
  subscription_status text not null default 'trialing'
    check (subscription_status in ('trialing','active','past_due','canceled','suspended')),
  trial_ends_at timestamptz,
  current_period_end timestamptz,
  phone text,
  email text,
  address text,
  logo_url text,
  business_hours text,
  business_info text,
  suspended_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists users (
  id uuid primary key,
  tenant_id uuid references tenants(id) on delete cascade,
  name text not null,
  email text not null,
  password_hash text not null,
  role text not null default 'member' check (role in ('owner','admin','member')),
  is_platform_admin boolean not null default false,
  created_at timestamptz not null default now(),
  last_login_at timestamptz
);
create unique index if not exists users_email_key on users (lower(email));
create index if not exists users_tenant_idx on users (tenant_id);

create table if not exists sessions (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists password_resets (
  id uuid primary key,
  user_id uuid not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists clients (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  phone text,
  whatsapp text,
  email text,
  document text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists clients_tenant_idx on clients (tenant_id, created_at desc);

create table if not exists quotes (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  number text not null,
  client_id uuid not null references clients(id) on delete cascade,
  service_name text not null,
  description text,
  amount_cents integer not null default 0,
  discount_cents integer not null default 0,
  total_cents integer not null default 0,
  status text not null default 'rascunho'
    check (status in ('rascunho','enviado','aguardando','aprovado','recusado','expirado')),
  valid_until date,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists quotes_number_key on quotes (tenant_id, number);
create index if not exists quotes_tenant_idx on quotes (tenant_id, created_at desc);

create table if not exists services (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  quote_id uuid references quotes(id) on delete set null,
  appointment_id uuid,
  name text not null,
  description text,
  value_cents integer not null default 0,
  status text not null default 'solicitado'
    check (status in ('solicitado','orcamento_enviado','aprovado','agendado','em_andamento','concluido','cancelado')),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);
create index if not exists services_tenant_idx on services (tenant_id, created_at desc);

create table if not exists service_events (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  service_id uuid not null references services(id) on delete cascade,
  from_status text,
  to_status text not null,
  note text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists appointments (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  service_id uuid references services(id) on delete set null,
  title text not null,
  address text,
  assigned_to uuid references users(id) on delete set null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'agendado'
    check (status in ('agendado','confirmado','concluido','cancelado')),
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists appointments_tenant_idx on appointments (tenant_id, starts_at);

create table if not exists finance_entries (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  type text not null check (type in ('receita','despesa')),
  category text not null,
  description text not null,
  amount_cents integer not null,
  due_date date,
  paid_at timestamptz,
  status text not null default 'pendente' check (status in ('pendente','pago')),
  client_id uuid references clients(id) on delete set null,
  service_id uuid references services(id) on delete set null,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists finance_tenant_idx on finance_entries (tenant_id, created_at desc);

create table if not exists activity_log (
  id uuid primary key,
  tenant_id uuid references tenants(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  action text not null,
  entity text not null,
  entity_id uuid,
  detail text,
  created_at timestamptz not null default now()
);
create index if not exists activity_tenant_idx on activity_log (tenant_id, created_at desc);

create table if not exists subscription_events (
  id uuid primary key,
  tenant_id uuid references tenants(id) on delete cascade,
  kind text not null,
  plan_code text,
  status text,
  provider_ref text,
  payload jsonb,
  created_at timestamptz not null default now()
);

create table if not exists webhook_events (
  id text primary key,
  provider text not null,
  received_at timestamptz not null default now()
);

-- v2: fiscal data, calendar feed, stock, contracts, invoices, contact messages.
alter table tenants add column if not exists calendar_token text;
alter table tenants add column if not exists cnpj text;
alter table tenants add column if not exists municipal_registration text;
alter table tenants add column if not exists city_code text;
alter table tenants add column if not exists service_code text;
alter table tenants add column if not exists fiscal_token text;
alter table tenants add column if not exists fiscal_env text not null default 'homologacao';
alter table users add column if not exists terms_accepted_at timestamptz;

create table if not exists materials (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  unit text not null default 'un',
  quantity numeric(14,3) not null default 0,
  min_quantity numeric(14,3) not null default 0,
  cost_cents integer not null default 0,
  notes text,
  created_at timestamptz not null default now()
);
create index if not exists materials_tenant_idx on materials (tenant_id, name);

create table if not exists stock_movements (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  material_id uuid not null references materials(id) on delete cascade,
  kind text not null check (kind in ('entrada','saida')),
  quantity numeric(14,3) not null check (quantity > 0),
  reason text,
  service_id uuid references services(id) on delete set null,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists stock_movements_tenant_idx on stock_movements (tenant_id, created_at desc);

create table if not exists contracts (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  name text not null,
  description text,
  amount_cents integer not null default 0,
  frequency text not null default 'mensal'
    check (frequency in ('semanal','mensal','bimestral','trimestral','semestral','anual')),
  next_run date not null,
  status text not null default 'ativo' check (status in ('ativo','pausado','cancelado')),
  last_generated_at timestamptz,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists contracts_tenant_idx on contracts (tenant_id, status, next_run);

create table if not exists invoices (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  service_id uuid references services(id) on delete set null,
  kind text not null default 'nfse' check (kind in ('nfse')),
  reference text not null,
  description text not null,
  amount_cents integer not null,
  status text not null default 'pendente'
    check (status in ('pendente','processando','autorizada','rejeitada','cancelada')),
  number text,
  provider_message text,
  pdf_url text,
  xml_url text,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  issued_at timestamptz
);
create unique index if not exists invoices_reference_key on invoices (tenant_id, reference);
create index if not exists invoices_tenant_idx on invoices (tenant_id, created_at desc);

create table if not exists contact_messages (
  id uuid primary key,
  name text not null,
  email text not null,
  company text,
  message text not null,
  created_at timestamptz not null default now()
);

-- v6: referral program (indique e ganhe 15% da mensalidade).
alter table tenants add column if not exists referral_code text;
alter table tenants add column if not exists referred_by_tenant_id uuid references tenants(id) on delete set null;
alter table tenants add column if not exists referred_at timestamptz;
create unique index if not exists tenants_referral_code_key on tenants (referral_code) where referral_code is not null;

create table if not exists referral_clicks (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  code text not null,
  created_at timestamptz not null default now()
);
create index if not exists referral_clicks_tenant_idx on referral_clicks (tenant_id, created_at desc);

create table if not exists referral_commissions (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  referred_tenant_id uuid not null references tenants(id) on delete cascade,
  plan_code text,
  base_cents integer not null default 0,
  percent integer not null default 15,
  amount_cents integer not null default 0,
  provider_ref text not null,
  status text not null default 'pendente' check (status in ('pendente','pago','cancelado')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create unique index if not exists referral_commissions_ref_key on referral_commissions (provider_ref);
create index if not exists referral_commissions_tenant_idx on referral_commissions (tenant_id, created_at desc);
`;

/** RLS policies for Supabase deployments. Kept separate so local dev can skip them. */
export const RLS_SQL = `
do $$
declare t text;
begin
  foreach t in array array['clients','quotes','services','service_events','appointments','finance_entries','activity_log','subscription_events','materials','stock_movements','contracts','invoices','referral_clicks','referral_commissions']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists %I on %I', t || '_tenant_isolation', t);
    execute format(
      'create policy %I on %I using (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid) with check (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid)',
      t || '_tenant_isolation', t
    );
  end loop;
  execute 'alter table tenants enable row level security';
  execute 'drop policy if exists tenants_self on tenants';
  execute 'create policy tenants_self on tenants using (id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid)';
  execute 'alter table users enable row level security';
  execute 'drop policy if exists users_tenant on users';
  execute 'create policy users_tenant on users using (tenant_id = nullif(current_setting(''app.tenant_id'', true), '''')::uuid)';
end $$;
`;

export const PLAN_SEED = [
  {
    code: "inicial",
    name: "Inicial",
    price_cents: 2990,
    sort: 1,
    features: [
      "Cadastro de clientes e histórico (até 100 clientes)",
      "Orçamentos em PDF",
      "Agenda diária, semanal e mensal",
      "Ciclo completo de serviços",
      "Controle financeiro completo",
      "Relatórios e exportação",
      "1 usuário",
      "Materiais e estoque (até 50 itens)",
      "Contratos recorrentes (até 10 ativos)",
      "NFS-e: até 20 notas por mês",
      "Suporte por e-mail",
    ],
  },
  {
    code: "profissional",
    name: "Profissional",
    price_cents: 5990,
    sort: 2,
    features: [
      "Todos os recursos do Inicial, com mais limites",
      "Até 5 usuários e gestão de equipe",
      "Até 500 clientes",
      "Materiais e estoque (até 300 itens)",
      "Contratos recorrentes (até 30 ativos)",
      "NFS-e: até 100 notas por mês",
      "Envio por WhatsApp Business API",
      "Sincronização com Google Calendar e Outlook",
      "Suporte prioritário",
    ],
  },
  {
    code: "empresarial",
    name: "Empresarial",
    price_cents: 9990,
    sort: 3,
    features: [
      "Todos os recursos do Profissional",
      "Clientes ilimitados",
      "Usuários ilimitados",
      "Materiais e estoque ilimitados",
      "Contratos recorrentes ilimitados",
      "NFS-e ilimitadas",
      "Permissões de usuários e perfil administrador",
      "Recursos administrativos avançados",
      "Atendimento dedicado",
    ],
  },
];
