# ServiFlow

SaaS de gestão de serviços para pequenas e médias empresas: clientes, orçamentos, agenda, serviços, financeiro, relatórios, planos e painel da plataforma.

Deploy (Supabase + Vercel): veja [DEPLOY.md](DEPLOY.md).

## Como rodar

```bash
npm install
npm run dev
```

Abra `http://127.0.0.1:3000`, crie a conta da empresa em `/cadastro`. O banco é criado sozinho no primeiro acesso (Postgres embutido em `.data/pglite`).

### Administrador da plataforma

Pare o servidor antes de rodar o comando. Dois processos no mesmo banco local corrompem os arquivos.

```bash
# Ctrl+C no servidor primeiro
node scripts/create-admin.mjs "Seu Nome" admin@serviflow.com "senha-forte"
npm run dev
```

Depois entre em `/login` com esse e-mail. O painel fica em `/admin`.

## Arquitetura

| Camada | Escolha |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 |
| Linguagem | TypeScript |
| Estilo | Tailwind CSS 4 |
| Banco | Postgres (PGlite local, Supabase em produção via `DATABASE_URL`) |
| Autenticação | Sessões próprias com scrypt + cookie httpOnly |
| PDF | pdf-lib no servidor |
| Pagamentos | Webhook assinado (`/api/webhooks/payments`) |

### Pastas

```
src/app                 rotas (marketing, auth, /app, /admin, /api)
src/components          UI, shell, gráficos, formulários
src/lib                 banco, auth, validação, dados, PDF, WhatsApp
supabase/               SQL para o Supabase (schema + RLS)
scripts/                utilitários (criar administrador)
```

### Isolamento por empresa

Toda consulta usa `tenant_id` da sessão. As políticas de Row Level Security ficam em `supabase/rls.sql` e usam `current_setting('app.tenant_id')`. Veja `supabase/README.md`.

## Regras de negócio importantes

- Orçamento aprovado gera **serviço** e **conta a receber pendente**. Não gera receita recebida.
- Receita só entra no faturamento quando um lançamento financeiro está com status **pago**.
- Agenda valida conflito de horário antes de salvar.
- Cada mudança de status de serviço grava histórico em `service_events`.
- Ações importantes são registradas em `activity_log`.

## Planos

| Plano | Preço | Recursos e limites |
| --- | --- | --- |
| Inicial | R$ 29,90 | Clientes, orçamentos, agenda, serviços, financeiro, relatórios, estoque, contratos e NFS-e. Limites: 1 usuário, 100 clientes, 50 materiais, 10 contratos ativos, 20 NFS-e/mês. Sem WhatsApp API e sem sincronização de calendário |
| Profissional | R$ 59,90 | Todos os recursos do Inicial com: até 5 usuários (gestão de equipe), 500 clientes, 300 materiais, 30 contratos ativos, 100 NFS-e/mês, WhatsApp Business API, sincronização com Google Calendar e Outlook, suporte prioritário |
| Empresarial | R$ 99,90 | Tudo ilimitado: usuários, clientes, materiais, contratos e NFS-e. Permissões de usuário (perfil administrador) e atendimento dedicado |

Os limites ficam em `src/lib/permissions.ts` (`PLAN_LIMITS`) e são aplicados no servidor nas ações de criação, nas rotas de API e no bloqueio de módulos (`src/lib/access.ts`), não apenas na interface.

## Recursos adicionais

- **PWA**: `src/app/manifest.ts`, `public/sw.js` e `public/icons/`. O app pode ser instalado no celular.
- **Materiais e estoque**: `/app/materiais` (entradas, saídas e aviso de estoque baixo).
- **Contratos recorrentes**: `/app/contratos` gera contas a receber no financeiro.
- **NFS-e**: `/app/notas` integra com a Focus NFe usando o token da própria empresa.
- **Sincronização de agenda**: feed ICS em `/api/calendar/<token>.ics` para Google Calendar e Outlook.
- **WhatsApp Business API**: envio oficial em `/api/whatsapp/send` quando `WHATSAPP_ACCESS_TOKEN` e `WHATSAPP_PHONE_NUMBER_ID` estão definidos.
- **Datas brasileiras**: componente `DateInput` (dd/mm/aaaa) usado nos formulários e filtros.

## Banco: local e produção

- **Local**: sem `DATABASE_URL`, o app usa PGlite em `.data/pglite`.
- **Produção**: com `DATABASE_URL`, o app usa `pg` e fala com o Postgres do Supabase. As tabelas são criadas no primeiro acesso, com trava de migração para vários servidores iniciando juntos.
- Verificação: `GET /api/health` mostra `driver` (`postgres` ou `embedded`) e a versão do schema.

## Banco local: cuidado com dois processos

O banco embutido (`.data/pglite`) aceita **um único processo**. Um segundo processo abre os mesmos arquivos e pode corromper o log de escrita. O app grava `.data/app.lock` ao iniciar e o script `create-admin` se recusa a rodar enquanto o servidor estiver ativo. Se o banco não abrir, apague `.data/pglite` e o app cria um banco vazio no próximo acesso (os dados locais são perdidos).

Em produção use Postgres gerenciado (Supabase).

## Pagamentos

Nada é simulado. O webhook exige `PAYMENT_WEBHOOK_SECRET` e valida a assinatura HMAC `sha256`. Sem a variável, a rota responde 503 e o administrador ativa o plano manualmente em `/admin/empresas/[id]`.
