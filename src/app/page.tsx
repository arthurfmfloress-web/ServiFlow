import type { Metadata } from "next";
import Link from "next/link";
import { Badge, ButtonLink, Card, Icon } from "@/components/ui";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { rows } from "@/lib/db";
import { brl } from "@/lib/format";
import { REFERRAL_PERCENT } from "@/lib/referrals";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = {
  title: "ServiFlow — Gestão inteligente para empresas de serviços",
  description:
    "Clientes, orçamentos em PDF, agenda, serviços, financeiro, relatórios, estoque, contratos recorrentes e NFS-e em um só sistema. Teste de 14 dias sem cartão.",
};

// Plan prices are edited in /admin, so this page reads the database on every request.
export const dynamic = "force-dynamic";

const MODULES = [
  { icon: "clients", title: "Clientes", text: "Cadastro completo, histórico de serviços e orçamentos por cliente." },
  { icon: "quotes", title: "Orçamentos", text: "Proposta profissional em PDF e envio direto pelo WhatsApp." },
  { icon: "calendar", title: "Agenda", text: "Visão diária, semanal e mensal, com responsável e endereço." },
  { icon: "services", title: "Serviços", text: "Ciclo completo, do pedido ao concluído, com histórico." },
  { icon: "finance", title: "Financeiro", text: "Receitas, despesas, contas a receber e lucro real." },
  { icon: "reports", title: "Relatórios", text: "Conversão, serviços mais vendidos e desempenho mensal." },
  { icon: "box", title: "Materiais e estoque", text: "Entradas, saídas, custo e aviso quando o saldo está baixo." },
  { icon: "repeat", title: "Contratos recorrentes", text: "Cobranças periódicas geradas com um clique no financeiro." },
  { icon: "invoice", title: "Notas fiscais (NFS-e)", text: "Emissão pela sua conta Focus NFe, com PDF e XML guardados." },
];

const FLOW = [
  { icon: "quotes", label: "Orçamento enviado", meta: "Aprovado pelo cliente", tone: "success" },
  { icon: "calendar", label: "Serviço agendado", meta: "Com responsável e endereço", tone: "brand" },
  { icon: "invoice", label: "NFS-e emitida", meta: "PDF e XML guardados", tone: "brand" },
  { icon: "finance", label: "Pagamento recebido", meta: "Lançado no financeiro", tone: "success" },
] as const;

const FAQ = [
  {
    q: "Preciso de cartão de crédito para testar?",
    a: "Não. O teste dura 14 dias e não pede cartão. A cobrança só começa se você assinar um plano.",
  },
  {
    q: "O plano Inicial tem Financeiro e Relatórios?",
    a: "Sim. O plano Inicial já inclui Financeiro, Relatórios, estoque, contratos recorrentes e NFS-e, com limites: 1 usuário, 100 clientes, 50 materiais, 10 contratos ativos e 20 NFS-e por mês. Os planos maiores liberam mais limite e o Empresarial é ilimitado.",
  },
  {
    q: "Como funciona a NFS-e?",
    a: "Você usa a sua conta Focus NFe. O ServiFlow envia os dados da nota com o seu CNPJ e código de serviço e guarda o número, o PDF e o XML.",
  },
  {
    q: "Funciona no celular?",
    a: "Sim. O ServiFlow é instalável como aplicativo (PWA) no Android, no iPhone e no computador, com barra de navegação rápida no celular.",
  },
  {
    q: "Consigo indicar o ServiFlow e ganhar comissão?",
    a: `Sim. Dentro do sistema, na área Divulgação, você gera um link próprio e recebe ${REFERRAL_PERCENT}% de cada mensalidade paga por quem se cadastrar pelo seu link.`,
  },
  {
    q: "Meus dados ficam separados de outras empresas?",
    a: "Sim. Cada empresa tem um espaço isolado no banco e o acesso é validado no servidor em todas as requisições.",
  },
];

const TONE_DOT: Record<string, string> = {
  success: "bg-success",
  brand: "bg-brand",
};

export default async function LandingPage() {
  const plans = await rows<Plan>("select * from plans order by sort");

  return (
    <div className="min-h-dvh bg-surface">
      <SiteHeader />

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="flow-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_80%)]" />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-40 -top-52 h-[34rem] w-[34rem] rounded-full bg-brand/10 blur-3xl"
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-4 pb-16 pt-14 sm:px-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:pb-24 lg:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" />
              Para empresas de serviços
            </span>
            <h1 className="mt-5 font-display text-[2.6rem] font-semibold leading-[1.04] tracking-[-0.035em] text-ink sm:text-[4rem]">
              Sua operação de serviços, do orçamento à nota fiscal, em um só{" "}
              <span className="relative inline-block">
                fluxo
                <svg
                  aria-hidden="true"
                  viewBox="0 0 120 14"
                  preserveAspectRatio="none"
                  className="absolute -bottom-1 left-0 h-2.5 w-full text-accent sm:-bottom-1.5"
                >
                  <path
                    d="M3 9 C 26 2, 44 12, 66 7 S 102 2, 117 8"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
              .
            </h1>
            <p className="mt-6 max-w-lg text-[1.06rem] leading-relaxed text-muted">
              Clientes, orçamentos, agenda, serviços, finanças, estoque, contratos e NFS-e no mesmo
              lugar. Menos planilha, mais serviço concluído.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <ButtonLink href="/cadastro">Começar teste de 14 dias</ButtonLink>
              <ButtonLink href="/planos" variant="outline">
                Ver planos e preços
              </ButtonLink>
            </div>
            <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted">
              {["14 dias grátis", "Sem cartão de crédito", "Instalável no celular"].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <Icon name="check" className="h-4 w-4 text-brand" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          {/* Product illustration: the flow of one service. */}
          <div className="relative">
            <Card className="relative overflow-hidden p-0 shadow-soft">
              <div className="flex items-center justify-between gap-2 border-b border-line bg-canvas/70 px-5 py-3.5">
                <p className="text-sm font-semibold text-ink">Fluxo de um serviço</p>
                <span className="rounded-full bg-brand-soft px-2.5 py-0.5 text-[0.7rem] font-semibold text-brand-dark">
                  Tudo conectado
                </span>
              </div>
              <div className="p-5 sm:p-6">
                <ol className="relative space-y-5 before:absolute before:bottom-4 before:left-[1.15rem] before:top-4 before:w-px before:bg-line">
                  {FLOW.map((step) => (
                    <li key={step.label} className="relative flex items-center gap-4">
                      <span className="relative z-10 grid h-9 w-9 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink">
                        <Icon name={step.icon} className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1 rounded-xl border border-line bg-canvas/40 px-4 py-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium text-ink">{step.label}</p>
                          <span className="flex items-center gap-1.5 text-[0.7rem] font-medium text-muted">
                            <span className={`h-1.5 w-1.5 rounded-full ${TONE_DOT[step.tone]}`} />
                            {step.meta}
                          </span>
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </Card>
            <div className="absolute -bottom-5 -left-3 hidden items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-medium text-ink shadow-soft sm:flex">
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-brand-soft text-brand">
                <Icon name="shield" className="h-3.5 w-3.5" />
              </span>
              Dados isolados por empresa
            </div>
          </div>
        </div>
      </section>

      {/* Modules */}
      <section id="recursos" className="bg-canvas py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-[2.1rem]">
              Módulos que cobrem o dia inteiro
            </h2>
            <p className="mt-3 text-muted">
              Cada módulo usa os dados reais da sua empresa. Nada de números de exemplo.
            </p>
          </div>
          <div className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((item) => (
              <div key={item.title} className="group bg-surface p-6 transition hover:bg-brand-soft/40">
                <Icon name={item.icon} className="h-6 w-6 text-brand" />
                <h3 className="mt-4 text-[1rem] font-semibold text-ink">{item.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Plans */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-xl">
              <h2 className="font-display text-2xl font-semibold text-ink sm:text-[2.1rem]">
                Planos simples
              </h2>
              <p className="mt-3 text-muted">
                Todos os planos incluem Financeiro, Relatórios, estoque, contratos e NFS-e. O
                Empresarial é ilimitado.
              </p>
            </div>
            <ButtonLink href="/planos" variant="outline" size="sm">
              Comparar planos
            </ButtonLink>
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
                    <h3 className={featured ? "font-display text-lg font-semibold text-white" : "font-display text-lg font-semibold text-ink"}>
                      {plan.name}
                    </h3>
                    {featured ? (
                      <span className="rounded-full bg-accent px-2.5 py-0.5 text-[0.7rem] font-semibold text-ink">
                        Mais escolhido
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
                    Começar agora
                  </ButtonLink>
                </div>
              );
            })}
          </div>

          {/* Referral promo */}
          <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl border border-brand/15 bg-brand-soft/60 px-6 py-6 sm:flex-row sm:items-center">
            <div className="flex items-start gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface text-brand shadow-soft">
                <Icon name="gift" className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-lg font-semibold text-ink">
                  Indique e ganhe {REFERRAL_PERCENT}% de cada mensalidade
                </h3>
                <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
                  Gerencie seu link de divulgação dentro do sistema e acompanhe as comissões das
                  empresas que você indicar.
                </p>
              </div>
            </div>
            <ButtonLink href="/cadastro" variant="secondary" size="sm" className="shrink-0">
              Quero indicar
            </ButtonLink>
          </div>
        </div>
      </section>

      {/* Commitments */}
      <section className="border-y border-line bg-canvas py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="font-display text-2xl font-semibold text-ink sm:text-[2.1rem]">
              Compromissos do ServiFlow
            </h2>
            <p className="mt-3 text-muted">Regras claras, sem letra miúda.</p>
          </div>
          <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["clock", "14 dias de teste", "Sem cartão de crédito e sem cobrança automática no cadastro."],
              ["shield", "Dados isolados", "Cada empresa vê apenas os próprios clientes, valores e agenda."],
              ["finance", "Cobrança transparente", "O plano só é liberado quando o provedor confirma o pagamento."],
              ["check", "Cancelamento simples", "Assinatura mensal. Cancele quando quiser, sem multa."],
            ].map(([icon, title, text]) => (
              <div key={title}>
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-surface text-brand shadow-soft">
                  <Icon name={icon} className="h-5 w-5" />
                </span>
                <h3 className="mt-3.5 text-[0.98rem] font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security */}
      <section id="seguranca" className="relative overflow-hidden bg-ink py-16 text-white sm:py-20">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "radial-gradient(circle at 12% 20%, #12947a 0, transparent 38%), radial-gradient(circle at 90% 90%, #0f7a63 0, transparent 42%)",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            <h2 className="font-display text-2xl font-semibold sm:text-[2.1rem]">
              Segurança desde a primeira linha
            </h2>
            <p className="mt-4 max-w-lg leading-relaxed text-white/70">
              Cada empresa tem seu próprio espaço. O acesso é validado no servidor e o banco aplica
              políticas de isolamento por empresa.
            </p>
          </div>
          <ul className="divide-y divide-white/10 rounded-2xl border border-white/10 bg-white/[0.04] px-5 py-2 text-sm text-white/85">
            {[
              "Isolamento por empresa (multi-tenant)",
              "Row Level Security no Postgres",
              "Sessões assinadas e cookies httpOnly",
              "Permissões por perfil de usuário",
              "Registro de ações importantes",
            ].map((item) => (
              <li key={item} className="flex items-center gap-3 py-3">
                <Icon name="shield" className="h-4 w-4 shrink-0 text-[#3fc7a5]" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="py-16 sm:py-20">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center font-display text-2xl font-semibold text-ink sm:text-[2.1rem]">
            Perguntas frequentes
          </h2>
          <Card className="mt-8 divide-y divide-line overflow-hidden">
            {FAQ.map((item) => (
              <details key={item.q} className="group px-5 py-4">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-medium text-ink">
                  {item.q}
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line text-muted transition group-open:rotate-45">
                    <Icon name="plus" className="h-3.5 w-3.5" />
                  </span>
                </summary>
                <p className="mt-2.5 pr-10 text-sm leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </Card>
          <p className="mt-6 text-center text-sm text-muted">
            Outra dúvida?{" "}
            <Link href="/contato" className="font-medium text-brand hover:underline">
              Fale com a gente
            </Link>
            .
          </p>
        </div>
      </section>

      {/* Final CTA */}
      <section className="px-4 pb-20 sm:px-6">
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-[linear-gradient(130deg,#0c4f42,#0f7a63_55%,#12947a)] px-6 py-14 text-center text-white sm:px-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                "radial-gradient(circle at 80% 10%, #ffffff 0, transparent 32%)",
            }}
          />
          <div className="relative">
            <h2 className="font-display text-2xl font-semibold sm:text-[2.1rem]">
              Pronto para organizar o próximo serviço?
            </h2>
            <p className="mt-3 text-white/75">
              Crie a conta da sua empresa em menos de um minuto.
            </p>
            <ButtonLink
              href="/cadastro"
              className="mt-7 bg-white text-ink hover:bg-white/90"
            >
              Criar conta gratuita
            </ButtonLink>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
