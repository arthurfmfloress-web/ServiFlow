# Colocar o ServiFlow no ar

Ordem: **Vercel → Asaas → Supabase**.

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

## 2. Asaas (gateway, pessoa física)

O link de pagamento do Asaas funciona com conta de pessoa física (CPF). O cliente escolhe Pix,
cartão ou boleto na página do Asaas. Você não precisa de CNPJ para começar.

### 2.1 Criar a conta e a chave de API

1. Entre em https://www.asaas.com e crie a conta (CPF).
2. No painel, abra **Integrações → Chave de API** (ou **Configurações → API**).
3. Copie a **chave de API** (começa com `$aact_`).
   - Para testar sem dinheiro real, use a chave do **Sandbox** e defina
     `ASAAS_API_URL=https://api-sandbox.asaas.com/v3`.

### 2.2 Configurar o webhook

1. No painel do Asaas, abra **Configurações → Webhooks** → **Adicionar webhook**.
2. URL: `https://SEU-PROJETO.vercel.app/api/webhooks/asaas`
3. Token de autenticação: invente uma senha longa e copie. O Asaas envia esse valor no cabeçalho
   `asaas-access-token`. O app recusa notificações sem ele.
4. Eventos: marque **Cobranças → Recebida, Confirmada, Vencida e Estornada**.
5. Salve.

### 2.3 Variáveis na Vercel

**Settings → Environment Variables** (Production e Preview):

| Nome | Valor |
| --- | --- |
| `ASAAS_API_KEY` | a chave de API `$aact_...` |
| `ASAAS_WEBHOOK_TOKEN` | o token que você definiu no webhook |
| `NEXT_PUBLIC_SITE_URL` | `https://SEU-PROJETO.vercel.app` |

Clique em **Redeploy** para as variáveis entrarem no ar.

### 2.4 Testar

1. Rode `ASAAS_API_KEY="$aact_..." node scripts/check-asaas.mjs` e confirme "Chave válida".
2. Entre no app com o usuário **proprietário** da empresa.
3. Abra **Planos**. O botão agora diz **Assinar …** e leva ao Asaas.
4. Pague com Pix ou cartão.
5. O Asaas chama `/api/webhooks/asaas`. O app valida o token, consulta o pagamento e ativa o
   plano por 1 mês.
6. Confira em **Planos** (plano atual e data de vigência) e em `/admin/empresas`.

Se o plano não mudar, veja **Vercel → Deployments → Functions → Logs** e procure `asaas`.

### 2.5 O que o código faz

- `src/lib/asaas.ts`: cria o link de pagamento (`POST /v3/paymentLinks`), consulta o pagamento
  (`GET /v3/payments/{id}`) e valida o cabeçalho `asaas-access-token`.
- `src/app/api/webhooks/asaas/route.ts`: recebe a notificação, ignora repetidas
  (`webhook_events`), ativa o plano por 30 dias e grava o evento em `subscription_events`.
- O webhook responde 401 para token inválido e 500 para erro temporário, para o Asaas tentar de
  novo.
- A referência do link (`empresa:plano:data`) viaja no campo `externalReference` e volta no
  webhook.

### 2.6 Limites deste desenho

- A cobrança é **avulsa por mês**. O cliente paga de novo quando quiser renovar. Cobrança
  automática (assinatura recorrente) não está implementada.
- Não há estorno automático no app. Estorno é feito no painel do Asaas; o webhook marca o plano
  como `canceled`.

---

## 3. Supabase (banco)

1. Entre em https://supabase.com e crie um projeto.
   - Nome: `serviflow`
   - Região: `South America (São Paulo)`
   - Guarde a senha do banco.
2. Espere o projeto ficar verde (uns 2 minutos).
3. **Project Settings → Database → Connection string** → aba **Connection pooling** → modo
   **Transaction** (porta 5432 trocada para 6543). Copie a URL `postgresql://postgres.<ref>:...@...pooler.supabase.com:6543/postgres`.
   - O pooler funciona em IPv4 e é o recomendado para a Vercel.
   - Se a URL estiver com `:5432` num host `*.pooler.supabase.com`, o app troca a porta para
     `6543` sozinho. O modo Session tem limite de 15 conexões e causa erro 500 com várias
     funções serverless. Use `DATABASE_POOL_MODE=session` só se quiser manter o modo Session.
   - Troque `[YOUR-PASSWORD]` pela senha do passo 1.
4. (Opcional) **SQL Editor** → cole `supabase/schema.sql` → **Run**. O app também cria as tabelas
   no primeiro acesso.
5. Na Vercel, **Settings → Environment Variables** → adicione `DATABASE_URL` com essa URL
   (Production, Preview, Development) → **Redeploy**.

### Conferir

1. `https://SEU-PROJETO.vercel.app/api/health` deve mostrar
   `{"ok":true,"driver":"postgres","pool":"transaction","schema":"6",...}`.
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
| `ASAAS_API_KEY` | para cobrar | cria o link de pagamento |
| `ASAAS_WEBHOOK_TOKEN` | para cobrar | valida a notificação de pagamento |
| `ASAAS_API_URL` | opcional | `https://api-sandbox.asaas.com/v3` para testes |
| `NEXT_PUBLIC_SITE_URL` | recomendada | URL pública para retorno e webhook |
| `PG_POOL_MAX` | opcional | conexões por instância (padrão 1) |
| `DATABASE_POOL_MODE` | opcional | `session` mantém a porta 5432 da URL do Supabase |
| `PAYMENT_WEBHOOK_SECRET` | opcional | webhook genérico `/api/webhooks/payments` |
| `WHATSAPP_ACCESS_TOKEN` | opcional | token da WhatsApp Business Cloud API (Meta) |
| `WHATSAPP_PHONE_NUMBER_ID` | opcional | ID do número de WhatsApp Business |
| `NEXT_PUBLIC_CONTACT_EMAIL` | opcional | e-mail exibido no site e nas páginas legais |

## Integrações opcionais

- **NFS-e (Focus NFe)**: cada empresa salva o próprio token em `/app/notas`, com CNPJ, código IBGE do município e código de serviço. Use o ambiente de homologação para testar.
- **WhatsApp Business API**: defina `WHATSAPP_ACCESS_TOKEN` e `WHATSAPP_PHONE_NUMBER_ID` na Vercel e faça Redeploy. Sem as variáveis, o app continua usando links `wa.me`. A API oficial entrega texto livre somente se o cliente iniciou a conversa nas últimas 24 horas; fora desse prazo é preciso usar um template aprovado pela Meta.
- **Google Calendar e Outlook**: cada empresa tem um endereço ICS privado em Configurações. Não precisa de chave de API.
- **Logotipo**: o upload é feito no navegador (imagem reduzida para até 420px) e salvo no banco da empresa. Não precisa de serviço de armazenamento externo.
- **PWA**: o app pode ser instalado no celular. Os ícones ficam em `public/icons/`.
