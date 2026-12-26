import type { Metadata } from "next";
import { Badge, Card, CardHeader, EmptyState, Icon, PageHeader, Stat } from "@/components/ui";
import { CopyLink } from "@/components/copy-link";
import { requireApp } from "@/lib/access";
import { one, rows } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { ensureReferralCode, REFERRAL_PERCENT } from "@/lib/referrals";
import { PLAN_LABEL, STATUS_TONE, SUBSCRIPTION_LABEL } from "@/lib/permissions";
import { SITE_URL } from "@/lib/site";
import type { PlanCode } from "@/lib/types";

export const metadata: Metadata = { title: "Divulgação — ServiFlow" };

type CommissionRow = {
  id: string;
  plan_code: string | null;
  base_cents: number;
  percent: number;
  amount_cents: number;
  status: "pendente" | "pago" | "cancelado";
  created_at: string;
  referred_name: string;
};

type ReferredRow = {
  id: string;
  name: string;
  plan_code: PlanCode;
  subscription_status: string;
  created_at: string;
};

const COMMISSION_LABEL: Record<string, string> = {
  pendente: "Pendente",
  pago: "Paga",
  cancelado: "Cancelada",
};

const COMMISSION_TONE = {
  pendente: "warning",
  pago: "success",
  cancelado: "neutral",
} as const;

export default async function DivulgacaoPage() {
  const session = await requireApp();
  const code = await ensureReferralCode(session.tenant.id);
  const link = `${SITE_URL}/r/${code}`;
  const shareText = encodeURIComponent(
    `Conheça o ServiFlow: clientes, orçamentos, agenda, financeiro e NFS-e em um só sistema. Teste 14 dias grátis: ${link}`,
  );

  const [stats, commissions, referred] = await Promise.all([
    one<{
      clicks: number;
      signups: number;
      pending_cents: number;
      paid_cents: number;
    }>(
      `select
         (select count(*)::int from referral_clicks where tenant_id = $1) as clicks,
         (select count(*)::int from tenants where referred_by_tenant_id = $1) as signups,
         (select coalesce(sum(amount_cents), 0)::int from referral_commissions
           where tenant_id = $1 and status = 'pendente') as pending_cents,
         (select coalesce(sum(amount_cents), 0)::int from referral_commissions
           where tenant_id = $1 and status = 'pago') as paid_cents`,
      [session.tenant.id],
    ),
    rows<CommissionRow>(
      `select rc.id, rc.plan_code, rc.base_cents, rc.percent, rc.amount_cents, rc.status,
              rc.created_at, t.name as referred_name
         from referral_commissions rc
         join tenants t on t.id = rc.referred_tenant_id
        where rc.tenant_id = $1
        order by rc.created_at desc
        limit 50`,
      [session.tenant.id],
    ),
    rows<ReferredRow>(
      `select id, name, plan_code, subscription_status, created_at
         from tenants
        where referred_by_tenant_id = $1
        order by created_at desc
        limit 50`,
      [session.tenant.id],
    ),
  ]);

  const clicks = Number(stats?.clicks ?? 0);
  const signups = Number(stats?.signups ?? 0);
  const pendingCents = Number(stats?.pending_cents ?? 0);
  const paidCents = Number(stats?.paid_cents ?? 0);

  return (
    <>
      <PageHeader
        title="Divulgação"
        description="Gere seu link, indique o ServiFlow e acompanhe suas comissões."
      />

      <div className="relative overflow-hidden rounded-2xl bg-ink text-white shadow-soft">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.16]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 85% 15%, #2bb797 0, transparent 42%), radial-gradient(circle at 10% 100%, #0f7a63 0, transparent 45%)",
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 600 200"
          className="pointer-events-none absolute -bottom-6 right-0 h-44 w-[70%] text-white/[0.07]"
          preserveAspectRatio="none"
        >
          <path d="M0 120 C 120 40, 220 170, 340 100 S 520 20, 600 90" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M0 160 C 140 90, 230 190, 360 130 S 530 70, 600 140" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>

        <div className="relative p-6 sm:p-8">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/80">
            <Icon name="gift" className="h-3.5 w-3.5" />
            Programa de indicação
          </span>
          <h2 className="mt-4 max-w-xl font-display text-2xl font-semibold leading-tight sm:text-[1.9rem]">
            Indique o ServiFlow e ganhe {REFERRAL_PERCENT}% de cada mensalidade.
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/70">
            Compartilhe seu link com outros prestadores de serviço. Quando a pessoa assinar um
            plano, você recebe {REFERRAL_PERCENT}% do valor da mensalidade confirmada.
          </p>

          <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-white/10 bg-white/[0.07] px-4 py-3">
              <Icon name="link" className="h-4 w-4 shrink-0 text-white/50" />
              <span className="truncate text-sm text-white/90">{link}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <CopyLink link={link} />
              <a
                href={`https://wa.me/?text=${shareText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 text-sm font-semibold text-white transition hover:bg-brand-dark active:translate-y-px"
              >
                <Icon name="whatsapp" className="h-4 w-4" />
                Enviar no WhatsApp
              </a>
            </div>
          </div>
          <p className="mt-3 text-xs text-white/50">
            Seu código: <span className="font-medium text-white/80">{code}</span>
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          label="Cliques no link"
          value={String(clicks)}
          hint="Visitas feitas pelo seu link"
          icon="trend"
          tone="neutral"
        />
        <Stat
          label="Empresas indicadas"
          value={String(signups)}
          hint="Cadastros gerados pelo seu link"
          icon="clients"
          tone="brand"
        />
        <Stat
          label="Comissões pendentes"
          value={brl(pendingCents)}
          hint="Aguardando repasse"
          icon="clock"
          tone="warning"
        />
        <Stat
          label="Comissões pagas"
          value={brl(paidCents)}
          hint={`${REFERRAL_PERCENT}% de cada mensalidade`}
          icon="finance"
          tone="success"
        />
      </div>

      <Card className="mt-4 p-5">
        <h2 className="font-display text-sm font-semibold text-ink">Como funciona</h2>
        <ol className="mt-4 grid gap-4 md:grid-cols-3">
          {[
            ["Compartilhe seu link", "Envie o link por WhatsApp, e-mail ou redes sociais."],
            ["A pessoa cria a conta", "O cadastro feito pelo link fica vinculado à sua empresa."],
            [
              `Você recebe ${REFERRAL_PERCENT}%`,
              "Cada mensalidade confirmada gera uma comissão de 15% do valor do plano.",
            ],
          ].map(([title, text], index) => (
            <li key={title} className="flex gap-3">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-brand-dark">
                {index + 1}
              </span>
              <div>
                <p className="text-sm font-medium text-ink">{title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-[1.35fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Suas comissões"
            description={`${REFERRAL_PERCENT}% do valor de cada mensalidade confirmada.`}
          />
          {commissions.length === 0 ? (
            <EmptyState
              title="Nenhuma comissão ainda"
              description="Quando uma empresa indicada por você assinar, a comissão aparece aqui."
            />
          ) : (
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full min-w-[620px] text-sm">
                <thead>
                  <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 text-left font-medium">Empresa indicada</th>
                    <th className="px-3 py-3 text-left font-medium">Plano</th>
                    <th className="px-3 py-3 text-right font-medium">Mensalidade</th>
                    <th className="px-3 py-3 text-right font-medium">Comissão</th>
                    <th className="px-3 py-3 text-left font-medium">Situação</th>
                    <th className="px-5 py-3 text-right font-medium">Data</th>
                  </tr>
                </thead>
                <tbody>
                  {commissions.map((item) => (
                    <tr key={item.id} className="border-b border-line/70 last:border-0">
                      <td className="px-5 py-3 font-medium text-ink">{item.referred_name}</td>
                      <td className="px-3 py-3 text-muted">
                        {item.plan_code ? PLAN_LABEL[item.plan_code as PlanCode] : "—"}
                      </td>
                      <td className="px-3 py-3 text-right text-muted">{brl(item.base_cents)}</td>
                      <td className="px-3 py-3 text-right font-semibold text-brand-dark">
                        {brl(item.amount_cents)}
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={COMMISSION_TONE[item.status]}>{COMMISSION_LABEL[item.status]}</Badge>
                      </td>
                      <td className="px-5 py-3 text-right text-muted">{dateBR(item.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Empresas indicadas" description="Cadastros feitos pelo seu link." />
          {referred.length === 0 ? (
            <EmptyState
              title="Nenhuma empresa indicada"
              description="Compartilhe seu link para começar a indicar."
            />
          ) : (
            <ul className="divide-y divide-line">
              {referred.map((item) => (
                <li key={item.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand">
                    <Icon name="building" className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-muted">
                      {PLAN_LABEL[item.plan_code]} · desde {dateBR(item.created_at)}
                    </p>
                  </div>
                  <Badge tone={STATUS_TONE[item.subscription_status] ?? "neutral"}>
                    {SUBSCRIPTION_LABEL[item.subscription_status] ?? item.subscription_status}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-muted">
        As comissões entram como pendentes quando o pagamento da mensalidade é confirmado. O repasse
        é feito pela equipe do ServiFlow e a comissão passa para paga depois da confirmação.
        Mensalidades reembolsadas têm a comissão cancelada.
      </p>
    </>
  );
}
