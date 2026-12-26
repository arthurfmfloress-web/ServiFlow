import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink, Icon } from "@/components/ui";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { rows } from "@/lib/db";
import { brl } from "@/lib/format";
import { REFERRAL_PERCENT } from "@/lib/referrals";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Planos e preços — ServiFlow" };

export const dynamic = "force-dynamic";

const COMPARISON: Array<{ label: string; plans: [string, string, string] }> = [
  { label: "Clientes cadastrados", plans: ["Até 100", "Até 500", "Ilimitados"] },
  { label: "Usuários", plans: ["1", "Até 5", "Ilimitados"] },
  { label: "Orçamentos em PDF", plans: ["sim", "sim", "sim"] },
  { label: "Agenda completa e ciclo de serviços", plans: ["sim", "sim", "sim"] },
  { label: "Controle financeiro", plans: ["sim", "sim", "sim"] },
  { label: "Relatórios e exportação", plans: ["sim", "sim", "sim"] },
  { label: "Materiais e estoque", plans: ["Até 50 itens", "Até 300 itens", "Ilimitados"] },
  { label: "Contratos recorrentes ativos", plans: ["Até 10", "Até 30", "Ilimitados"] },
  { label: "NFS-e por mês", plans: ["Até 20", "Até 100", "Ilimitadas"] },
  { label: "Sincronização com Google Calendar e Outlook", plans: ["nao", "sim", "sim"] },
  { label: "Envio por WhatsApp Business API", plans: ["nao", "sim", "sim"] },
  { label: "Aplicativo instalável no celular (PWA)", plans: ["sim", "sim", "sim"] },
  { label: "Gestão de equipe", plans: ["nao", "sim", "sim"] },
  { label: "Permissões de usuários (perfil administrador)", plans: ["nao", "nao", "sim"] },
];

function Mark({ value }: { value: string }) {
  if (value === "sim") return <Icon name="check" className="mx-auto h-4 w-4 text-brand" />;
  if (value === "nao") return <Icon name="x" className="mx-auto h-4 w-4 text-line" />;
  return <span className="block text-center text-xs font-semibold text-ink">{value}</span>;
}

export default async function PlanosPage() {
  const plans = await rows<Plan>("select * from plans order by sort");

  return (
    <div className="min-h-dvh bg-surface">
      <SiteHeader />

      <main className="relative overflow-hidden">
        <div className="flow-grid pointer-events-none absolute inset-x-0 top-0 h-64 opacity-50 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Assinatura mensal
            </span>
            <h1 className="mt-4 font-display text-3xl font-semibold tracking-tight text-ink sm:text-[2.75rem] sm:leading-[1.08]">
              Planos e preços
            </h1>
            <p className="mt-4 text-muted">
              Todos os planos incluem 14 dias de teste. A cobrança é mensal e pode ser cancelada a
              qualquer momento. Os limites valem por empresa e o plano Empresarial é ilimitado.
            </p>
          </div>

          <div className="mt-10 grid items-stretch gap-5 md:grid-cols-3">
            {plans.map((plan) => {
              const featured = plan.code === "profissional";
              return (
                <div
                  key={plan.code}
                  className={
                    featured
                      ? "relative flex flex-col rounded-2xl bg-ink p-6 text-white shadow-[0_28px_60px_-30px_rgba(10,34,40,0.7)] md:-my-3 md:py-9"
                      : "flex flex-col rounded-2xl border border-line bg-surface p-6"
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className={featured ? "font-display text-lg font-semibold text-white" : "font-display text-lg font-semibold text-ink"}>
                      {plan.name}
                    </h2>
                    {featured ? (
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[0.7rem] font-semibold text-ink">
                        Recomendado
                      </span>
                    ) : null}
                  </div>
                  <p className={featured ? "mt-3 font-display text-3xl font-semibold text-white" : "mt-3 font-display text-3xl font-semibold text-ink"}>
                    {brl(plan.price_cents)}
                    <span className={featured ? "text-sm font-normal text-white/60" : "text-sm font-normal text-muted"}>
                      /mês
                    </span>
                  </p>
                  <ul className={featured ? "mt-5 flex-1 space-y-2 text-sm text-white/75" : "mt-5 flex-1 space-y-2 text-sm text-muted"}>
                    {plan.features.map((feature) => (
                      <li key={feature} className="flex gap-2">
                        <Icon
                          name="check"
                          className={featured ? "mt-0.5 h-4 w-4 shrink-0 text-[#3fc7a5]" : "mt-0.5 h-4 w-4 shrink-0 text-brand"}
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                  <ButtonLink
                    href="/cadastro"
                    variant={featured ? "primary" : "outline"}
                    className="mt-6 w-full"
                  >
                    Começar teste
                  </ButtonLink>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-brand/15 bg-brand-soft/60 px-6 py-5 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface text-brand shadow-soft">
                <Icon name="gift" className="h-5 w-5" />
              </span>
              <div>
                <h2 className="font-display text-base font-semibold text-ink">
                  Indique e ganhe {REFERRAL_PERCENT}% de cada mensalidade
                </h2>
                <p className="mt-1 text-sm text-muted">
                  Quem indica recebe comissão por cada pagamento confirmado de quem se cadastrar
                  pelo link.
                </p>
              </div>
            </div>
            <ButtonLink href="/cadastro" variant="outline" size="sm" className="shrink-0">
              Criar conta
            </ButtonLink>
          </div>

          <div className="mt-10 overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-display font-semibold text-ink">Comparativo de recursos</h2>
            </div>
            <div className="scroll-thin overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-line bg-canvas/60 text-xs uppercase tracking-wide text-muted">
                    <th className="px-5 py-3 text-left font-medium">Recurso</th>
                    <th className="px-3 py-3 font-medium">Inicial</th>
                    <th className="px-3 py-3 font-medium">Profissional</th>
                    <th className="px-3 py-3 font-medium">Empresarial</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map((row) => (
                    <tr key={row.label} className="border-b border-line/70 last:border-0 hover:bg-canvas/40">
                      <td className="px-5 py-3 text-ink">{row.label}</td>
                      <td className="px-3 py-3"><Mark value={row.plans[0]} /></td>
                      <td className="px-3 py-3"><Mark value={row.plans[1]} /></td>
                      <td className="px-3 py-3"><Mark value={row.plans[2]} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <p className="mt-6 text-xs leading-relaxed text-muted">
            A ativação da assinatura depende de um provedor de pagamentos configurado. O ServiFlow
            não registra cobranças sem a confirmação segura do provedor. Veja também os{" "}
            <Link href="/termos" className="font-medium text-brand hover:underline">
              Termos de Uso
            </Link>{" "}
            e a{" "}
            <Link href="/privacidade" className="font-medium text-brand hover:underline">
              Política de Privacidade
            </Link>
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
