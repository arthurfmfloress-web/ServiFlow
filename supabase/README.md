# Supabase

O ServiFlow usa Postgres. Em produção, aponte o banco para um projeto Supabase.

## Passos

1. Crie o projeto em supabase.com (plano gratuito).
2. Abra o **SQL Editor** e rode `schema.sql`, depois `rls.sql`.
3. Copie as credenciais para as variáveis de ambiente da Vercel:

```
SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>   # somente no servidor
SUPABASE_DB_URL=postgresql://postgres:<senha>@db.<project-ref>.supabase.co:5432/postgres
```

4. Crie o administrador da plataforma com `node scripts/create-admin.mjs`.

## Isolamento por empresa

`rls.sql` habilita Row Level Security em todas as tabelas de negócio. Cada política compara
`tenant_id` com `current_setting('app.tenant_id')`. A aplicação define esse valor por requisição,
em uma transação:

```sql
begin;
select set_config('app.tenant_id', '<uuid da empresa>', true);
-- consultas da requisição
commit;
```

A camada de aplicação também filtra por `tenant_id` em todas as consultas, como defesa em
profundidade.

## Armazenamento

Logotipos usam URL pública hoje (`tenants.logo_url`). Para upload direto, crie um bucket
`logos` no Supabase Storage e grave o caminho público na mesma coluna.
