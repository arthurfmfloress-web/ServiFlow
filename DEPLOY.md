# Deploy: Supabase + Vercel

O código já está pronto para os dois. Falta você criar as contas e colar as credenciais.
Nenhuma chave privada deve ir para o navegador: `DATABASE_URL` fica só na Vercel.

---

## 1. Supabase (banco)

1. Entre em https://supabase.com e crie um projeto.
   - Nome: `serviflow`
   - Região: `South America (São Paulo)`
   - Guarde a senha do banco.
2. Espere o projeto ficar verde (uns 2 minutos).
3. Abra **Project Settings → Database → Connection string** e escolha
   **Connection pooling** no modo **Session** (porta 5432) ou **Transaction** (porta 6543).
   Copie a URL que começa com `postgresql://postgres.<ref>:...`.
   - A URL do pooler funciona no IPv4 e é a recomendada para a Vercel.
   - Troque `[YOUR-PASSWORD]` pela senha do passo 1.
4. (Opcional) Abra **SQL Editor** e rode o conteúdo de `supabase/schema.sql`.
   O app também cria as tabelas sozinho no primeiro acesso.

## 2. Vercel (hospedagem)

1. Suba o projeto para um repositório no GitHub (o comando está no fim deste arquivo).
2. Em https://vercel.com → **Add New → Project** → escolha o repositório.
3. Framework: **Next.js** (detectado automático). Não mude build nem output.
4. Em **Environment Variables**, adicione:

   | Nome | Valor | Ambiente |
   | --- | --- | --- |
   | `DATABASE_URL` | a URL do pooler do Supabase | Production, Preview, Development |

   Opcional: `PG_POOL_MAX` (padrão 5) e `PAYMENT_WEBHOOK_SECRET`.
5. Clique em **Deploy**.

## 3. Conferir

1. Abra `https://SEU-PROJETO.vercel.app/api/health`.
   Deve responder `{"ok":true,"driver":"postgres","schema":"1",...}`.
   - `driver: embedded` significa que `DATABASE_URL` não chegou na Vercel.
2. Crie o administrador da plataforma apontando para o banco da nuvem:

   ```bash
   DATABASE_URL="postgresql://postgres.<ref>:<senha>@...pooler.supabase.com:6543/postgres?sslmode=require" \
   node scripts/create-admin.mjs "Seu Nome" admin@seudominio.com "senha-forte"
   ```

3. Abra `https://SEU-PROJETO.vercel.app/login` e entre com esse e-mail.
4. Crie a primeira empresa em `/cadastro` ou teste o painel em `/admin`.

## 4. Depois do deploy

- **Domínio**: Vercel → Settings → Domains. Adicione `app.seudominio.com.br` e aponte o CNAME.
- **Senha esquecida**: ainda não há envio de e-mail. O link de redefinição aparece no log da função
  (Vercel → Deployments → Logs). Para envio automático, conecte um provedor de e-mail.
- **Pagamentos**: sem `PAYMENT_WEBHOOK_SECRET`, `/api/webhooks/payments` responde 503 e o plano é
  ativado à mão em `/admin/empresas/[id]`.
- **RLS**: `supabase/rls.sql` é opcional. A aplicação filtra por empresa em todas as consultas e
  conecta com o usuário dono do banco, que ignora RLS. Ative o RLS se outros clientes (chave anon)
  forem acessar as tabelas.

## Subir para o GitHub

```bash
git init
git add .
git commit -m "ServiFlow: SaaS de gestão de serviços"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/serviflow.git
git push -u origin main
```

O `.gitignore` já deixa `.env*`, `.data/` e `.next/` fora do repositório.
