/** v7: service catalog (valor do produto + % de mão de obra editável). */
export const SCHEMA_V7_SQL = `
create table if not exists service_catalog (
  id uuid primary key,
  tenant_id uuid not null references tenants(id) on delete cascade,
  name text not null,
  description text,
  product_cost_cents integer not null default 0,
  labor_percent numeric(7,2) not null default 0,
  price_cents integer not null default 0,
  created_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists service_catalog_tenant_idx on service_catalog (tenant_id, name);
`;
