import type { Metadata } from "next";
import Link from "next/link";
import { Badge, ButtonLink, Card, Icon } from "@/components/ui";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { rows } from "@/lib/db";
import { brl } from "@/lib/format";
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
    q: "Consigo usar o WhatsApp que já tenho?",
    a: "Sim. Todos os envios têm link direto wa.me. Se você tiver WhatsApp Business API (Meta), pode ativar o envio oficial pelo servidor.",
  },
  {
    q: "Meus dados ficam separados de outras empresas?",
    a: "Sim. Cada empresa tem um espaço isolado no banco e o acesso é validado no servidor em todas as requisições.",
  },
];

export default async function LandingPage() {
  const plans = await rows<Plan>("select * from plans order by sort");

  return (
    <div className="min-h-dvh bg-surface">
      <SiteHeader />

      <section id="recursos" className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-2 lg:items-center lg:py-20">
          <div>
            <Badge tone="brand">Feito para prestadores de serviços</Badge>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl">
              Toda a operação da sua empresa em um só fluxo.
            </h1>
            <p className="mt-4 max-w-lg text-[1.05rem] leading-relaxed text-muted">
              O ServiFlow organiza clientes, orçamentos, agenda, serviços, finanças, estoque,
              contratos e NFS-e. Menos planilhas, mais serviços concluídos.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <ButtonLink href="/cadastro">Começar teste de 14 dias</ButtonLink>
              <ButtonLink href="/planos" variant="outline">Ver planos e preços</ButtonLink>
            </div>
            <p className="mt-3 text-xs text-muted">
              Sem cartão de crédito. Dados isolados por empresa. Instalável no celular.
            </p>
          </div>

          <Card className="overflow-hidden p-0 shadow-soft">
            <div className="flex items-center gap-2 border-b border-line bg-canvas px-4 py-3">
              <span className="h-2.5 w-2.5 rounded-full bg-danger/40" />
              <span className="h-2.5 w-2.5 rounded-full bg-warning/40" />
              <span className="h-2.5 w-2.5 rounded-full bg-success/40" />
              <span className="ml-2 text-xs text-muted">Painel ServiFlow</span>
            </div>
            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ["Faturamento do mês", "R$ —", "brand"],
                  ["Orçamentos pendentes", "—", "warning"],
                  ["Serviços concluídos", "—", "success"],
                  ["Taxa de conversão", "—", "neutral"],
                ].map(([label, value, tone]) => (
                  <div key={label} className="rounded-xl border border-line p-3">
                    <p className="text-[0.7rem] text-muted">{label}</p>
                    <p className="mt-1 text-lg font-semibold text-ink">{value}</p>
                    <div className={`mt-2 h-1 w-8 rounded-full ${tone === "brand" ? "bg-brand" : tone === "success" ? "bg-success" : tone === "warning" ? "bg-warning" : "bg-line"}`} />
                  </div>
                ))}
              </div>
              <div className="rounded-xl border border-line p-4">
                <div className="flex items-end gap-1.5">
                  {[28, 44, 36, 58, 48, 70, 62, 84, 76, 92].map((h, i) => (
                    <div key={i} className="flex-1 rounded-t bg-brand/15" style={{ height: `${h}px` }}>
                      <div className="h-full rounded-t bg-brand/40" style={{ height: `${h * 0.5}px`, marginTop: `${h * 0.5}px` }} />
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[0.7rem] text-muted">
                  Os indicadores aparecem aqui assim que a conta recebe os primeiros registros.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section id="modulos" className="border-y border-line bg-canvas py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold text-ink sm:text-3xl">Módulos que cobrem o dia inteiro</h2>
            <p className="mt-2 text-muted">
              Cada módulo usa os dados reais da sua empresa. Nada de números de exemplo.
            </p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {MODULES.map((item) => (
              <div key={item.title} className="card p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon name={item.icon} />
                </span>
                <h3 className="mt-3 text-[0.95rem] font-semibold text-ink">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold text-ink sm:text-3xl">Planos simples</h2>
              <p className="mt-2 text-muted">
                Todos os planos incluem Financeiro, Relatórios, estoque, contratos e NFS-e.
              </p>
            </div>
            <ButtonLink href="/planos" variant="outline" size="sm">Comparar planos</ButtonLink>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {plans.map((plan) => (
              <Card key={plan.code} className={plan.code === "profissional" ? "relative p-6 ring-1 ring-brand/30" : "p-6"}>
                {plan.code === "profissional" ? (
                  <span className="absolute -top-3 left-6">
                    <Badge tone="brand">Mais escolhido</Badge>
                  </span>
                ) : null}
                <h3 className="text-lg font-semibold text-ink">{plan.name}</h3>
                <p className="mt-1 text-2xl font-semibold text-ink">
                  {brl(plan.price_cents)}
                  <span className="text-sm font-normal text-muted">/mês</span>
                </p>
                <ul className="mt-4 space-y-2 text-sm text-muted">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex gap-2">
                      <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                      {feature}
                    </li>
                  ))}
                </ul>
                <ButtonLink
                  href="/cadastro"
                  variant={plan.code === "profissional" ? "primary" : "outline"}
                  className="mt-5 w-full"
                >
                  Começar agora
                </ButtonLink>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-canvas py-14">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-semibold text-ink sm:text-3xl">Compromissos do ServiFlow</h2>
            <p className="mt-2 text-muted">Regras claras, sem letra miúda.</p>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["clock", "14 dias de teste", "Sem cartão de crédito e sem cobrança automática no cadastro."],
              ["shield", "Dados isolados", "Cada empresa vê apenas os próprios clientes, valores e agenda."],
              ["finance", "Cobrança transparente", "O plano só é liberado quando o provedor confirma o pagamento."],
              ["check", "Cancelamento simples", "Assinatura mensal. Cancele quando quiser, sem multa."],
            ].map(([icon, title, text]) => (
              <div key={title} className="card p-5">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon name={icon} />
                </span>
                <h3 className="mt-3 text-[0.95rem] font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="seguranca" className="bg-ink py-14 text-white">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <h2 className="text-2xl font-semibold sm:text-3xl">Segurança desde a primeira linha</h2>
            <p className="mt-3 max-w-lg text-white/70">
              Cada empresa tem seu próprio espaço. O acesso é validado no servidor e o banco
              aplica políticas de isolamento por empresa.
            </p>
          </div>
          <ul className="space-y-3 text-sm text-white/80">
            {[
              "Isolamento por empresa (multi-tenant)",
              "Row Level Security no Postgres",
              "Sessões assinadas e cookies httpOnly",
              "Permissões por perfil de usuário",
              "Registro de ações importantes",
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <Icon name="shield" className="h-4 w-4 text-brand" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="py-14">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-semibold text-ink sm:text-3xl">Perguntas frequentes</h2>
          <div className="mt-8 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="card group p-4">
                <summary className="cursor-pointer list-none text-sm font-medium text-ink">
                  {item.q}
                </summary>
                <p className="mt-2 text-sm leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
          </div>
          <p className="mt-6 text-center text-sm text-muted">
            Outra dúvida?{" "}
            <Link href="/contato" className="text-brand hover:underline">
              Fale com a gente
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="border-t border-line py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-2xl font-semibold text-ink sm:text-3xl">
            Pronto para organizar o próximo serviço?
          </h2>
          <p className="mt-2 text-muted">Crie a conta da sua empresa em menos de um minuto.</p>
          <ButtonLink href="/cadastro" className="mt-6">Criar conta gratuita</ButtonLink>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
