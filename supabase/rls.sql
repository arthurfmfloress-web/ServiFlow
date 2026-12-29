-- ServiFlow row level security.
-- Requires the application to set app.tenant_id per request:
--   select set_config('app.tenant_id', '<tenant uuid>', true);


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

