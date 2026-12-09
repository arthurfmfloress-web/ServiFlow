# Colocar o ServiFlow no ar

Ordem: **Vercel → Mercado Pago → Supabase**.

Sobre a ordem: a Vercel precisa do banco no passo 3 para o app funcionar. Faça os passos 1 e 2
primeiro e o passo 3 por último. Depois do passo 3, clique em **Redeploy** na Vercel. Enquanto o
banco não estiver configurado, o site mostra a página "Algo deu errado", porque o app não grava
dados em disco na nuvem.

---

## 1. Vercel (hospedagem)

**Antes:** o projeto precisa estar no GitHub.

```bash
git remote add origin https://github.com/SEU-USUARIO/serviflow.git
git push -u origin main
```

1. Entre em https://vercel.com com a conta do GitHub.
2. **Add New… → Project** → **Import** no repositório `serviflow`.
3. Framework: **Next.js** (a Vercel detecta sozinha). Não mude Build Command nem Output Directory.
4. Ainda não adicione variáveis. Clique em **Deploy**.
5. Ao terminar, abra **Settings → Domains** se quiser usar um domínio próprio
   (`app.seudominio.com.br`). A Vercel mostra o CNAME para colar no seu registrador.

A URL do projeto (algo como `serviflow.vercel.app`) é a sua `NEXT_PUBLIC_SITE_URL`. Guarde.

---

## 2. Mercado Pago (gateway, pessoa física)

O Checkout Pro funciona com conta de pessoa física (CPF). O comprador digita o CPF na tela do
Mercado Pago. Você não precisa de CNPJ para começar.

### 2.1 Criar a aplicação

1. Entre em https://www.mercadopago.com.br com sua conta.
2. Abra https://www.mercadopago.com.br/developers/panel/app → **Criar aplicação**.
   - Nome: `ServiFlow`
   - Modelo de integração: **Pagamentos online** → **Checkout Pro**
3. Abra a aplicação → **Credenciais de produção**. Copie o **Access token**
   (começa com `APP_USR-`).
   - Use as credenciais de **teste** primeiro, se quiser testar sem dinheiro real.
4. Abra **Webhooks → Configurar notificações**.
   - URL: `https://SEU-PROJETO.vercel.app/api/webhooks/mercadopago`
   - Eventos: marque **Pagamentos**.
   - Copie a **chave secreta** (Assinatura secreta).

### 2.2 Variáveis na Vercel

**Settings → Environment Variables** (Production e Preview):

| Nome | Valor |
| --- | --- |
| `MERCADOPAGO_ACCESS_TOKEN` | o access token `APP_USR-...` |
| `MERCADOPAGO_WEBHOOK_SECRET` | a chave secreta do webhook |
| `NEXT_PUBLIC_SITE_URL` | `https://SEU-PROJETO.vercel.app` |

Clique em **Redeploy** para as variáveis entrarem no ar.

### 2.3 Testar

1. Entre no app com o usuário **proprietário** da empresa.
2. Abra **Planos**. O botão agora diz **Assinar …** e leva ao Mercado Pago.
3. Pague com Pix ou cartão de teste.
4. O Mercado Pago chama `/api/webhooks/mercadopago`. O app valida a assinatura, consulta o
   pagamento e ativa o plano por 1 mês.
5. Confira em **Planos** (plano atual e data de vigência) e em `/admin/empresas`.

Se o plano não mudar, veja **Vercel → Deployments → Functions → Logs** e procure `mercadopago`.

### 2.4 O que o código faz

- `src/lib/mercadopago.ts`: cria o checkout, consulta o pagamento e valida a assinatura
  HMAC-SHA256 (`id:<data.id>;request-id:<x-request-id>;ts:<ts>;`, tolerância de 5 minutos).
- `src/app/api/webhooks/mercadopago/route.ts`: recebe a notificação, ignora repetidas
  (`webhook_events`), ativa o plano por 30 dias e grava o evento em `subscription_events`.
- O webhook responde 401 para assinatura inválida e 500 para erro temporário, para o Mercado Pago
  tentar de novo.

### 2.5 Limites deste desenho

- A cobrança é **avulsa por mês**. O cliente paga de novo quando quiser renovar. Cobrança
  automática (assinatura recorrente) usa outro produto do Mercado Pago (`preapproval`) e não está
  implementada.
- Não há estorno automático no app. Estorno é feito no painel do Mercado Pago; o webhook marca o
  plano como `canceled`.

---

## 3. Supabase (banco)

1. Entre em https://supabase.com e crie um projeto.
   - Nome: `serviflow`
   - Região: `South America (São Paulo)`
   - Guarde a senha do banco.
2. Espere o projeto ficar verde (uns 2 minutos).
3. **Project Settings → Database → Connection string** → aba **Connection pooling** → modo
   **Session** (porta 5432). Copie a URL `postgresql://postgres.<ref>:...@...pooler.supabase.com:5432/postgres`.
   - O pooler funciona em IPv4 e é o recomendado para a Vercel.
   - Troque `[YOUR-PASSWORD]` pela senha do passo 1.
4. (Opcional) **SQL Editor** → cole `supabase/schema.sql` → **Run**. O app também cria as tabelas
   no primeiro acesso.
5. Na Vercel, **Settings → Environment Variables** → adicione `DATABASE_URL` com essa URL
   (Production, Preview, Development) → **Redeploy**.

### Conferir

1. `https://SEU-PROJETO.vercel.app/api/health` deve mostrar
   `{"ok":true,"driver":"postgres","schema":"1",...}`.
   `driver: embedded` significa que `DATABASE_URL` não chegou na Vercel.
2. Crie o administrador da plataforma no banco da nuvem:

   ```bash
   DATABASE_URL="postgresql://postgres.<ref>:<senha>@...pooler.supabase.com:5432/postgres" \
   node scripts/create-admin.mjs "Seu Nome" admin@seudominio.com "senha-forte"
   ```

3. Abra `/login`, entre e teste `/admin`.

---

## Depois do deploy

- **Senha esquecida**: ainda não há envio de e-mail. O link aparece no log da função na Vercel
  (Deployments → Logs).
- **Ativação manual**: `/admin/empresas/[id]` muda plano e situação sem pagamento.
- **RLS**: `supabase/rls.sql` é opcional. O app filtra por empresa em todas as consultas e conecta
  como dono do banco, que ignora RLS.

## Variáveis de ambiente

| Nome | Obrigatória | Função |
| --- | --- | --- |
| `DATABASE_URL` | em produção | Postgres do Supabase |
| `MERCADOPAGO_ACCESS_TOKEN` | para cobrar | cria o checkout |
| `MERCADOPAGO_WEBHOOK_SECRET` | para cobrar | valida a notificação de pagamento |
| `NEXT_PUBLIC_SITE_URL` | recomendada | URL pública para retorno e webhook |
| `PG_POOL_MAX` | opcional | conexões por instância (padrão 5) |
| `PAYMENT_WEBHOOK_SECRET` | opcional | webhook genérico `/api/webhooks/payments` |
