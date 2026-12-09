import type { Metadata } from "next";
import Link from "next/link";
import { Badge, ButtonLink, Card, Icon, Logo } from "@/components/ui";
import { rows } from "@/lib/db";
import { brl } from "@/lib/format";
import type { Plan } from "@/lib/types";

export const metadata: Metadata = { title: "Planos e preços — ServiFlow" };

export const dynamic = "force-dynamic";

const COMPARISON: Array<{ label: string; plans: [string, string, string] }> = [
  { label: "Clientes e histórico", plans: ["sim", "sim", "sim"] },
  { label: "Orçamentos em PDF", plans: ["sim", "sim", "sim"] },
  { label: "Agenda completa", plans: ["sim", "sim", "sim"] },
  { label: "Ciclo de serviços", plans: ["sim", "sim", "sim"] },
  { label: "Controle financeiro", plans: ["nao", "sim", "sim"] },
  { label: "Relatórios e exportação", plans: ["nao", "sim", "sim"] },
  { label: "Gestão de equipe", plans: ["nao", "nao", "sim"] },
  { label: "Permissões de usuários", plans: ["nao", "nao", "sim"] },
];

function Mark({ value }: { value: string }) {
  return value === "sim" ? (
    <Icon name="check" className="mx-auto h-4 w-4 text-success" />
  ) : (
    <Icon name="x" className="mx-auto h-4 w-4 text-line" />
  );
}

export default async function PlanosPage() {
  const plans = await rows<Plan>("select * from plans order by sort");

  return (
    <div className="min-h-dvh bg-surface">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/"><Logo /></Link>
          <div className="flex items-center gap-2">
            <ButtonLink href="/login" variant="ghost" size="sm">Entrar</ButtonLink>
            <ButtonLink href="/cadastro" size="sm">Criar conta</ButtonLink>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="max-w-2xl">
          <Badge tone="brand">Assinatura mensal</Badge>
          <h1 className="mt-3 text-3xl font-semibold text-ink sm:text-4xl">Planos e preços</h1>
          <p className="mt-3 text-muted">
            Todos os planos incluem 14 dias de teste. A cobrança é mensal e pode ser cancelada
            a qualquer momento.
          </p>
        </div>

        <div className="mt-9 grid gap-4 md:grid-cols-3">
          {plans.map((plan) => (
            <Card
              key={plan.code}
              className={plan.code === "profissional" ? "p-6 ring-1 ring-brand/30" : "p-6"}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-ink">{plan.name}</h2>
                {plan.code === "profissional" ? <Badge tone="brand">Recomendado</Badge> : null}
              </div>
              <p className="mt-2 text-3xl font-semibold text-ink">
                {brl(plan.price_cents)}
                <span className="text-sm font-normal text-muted">/mês</span>
              </p>
              <ul className="mt-5 space-y-2 text-sm text-muted">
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
                className="mt-6 w-full"
              >
                Começar teste
              </ButtonLink>
            </Card>
          ))}
        </div>

        <Card className="mt-8 overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-semibold text-ink">Comparativo de recursos</h2>
          </div>
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-line text-xs uppercase tracking-wide text-muted">
                  <th className="px-5 py-3 text-left font-medium">Recurso</th>
                  <th className="px-3 py-3 font-medium">Inicial</th>
                  <th className="px-3 py-3 font-medium">Profissional</th>
                  <th className="px-3 py-3 font-medium">Empresarial</th>
                </tr>
              </thead>
              <tbody>
                {COMPARISON.map((row) => (
                  <tr key={row.label} className="border-b border-line/70 last:border-0">
                    <td className="px-5 py-3 text-ink">{row.label}</td>
                    <td className="px-3 py-3"><Mark value={row.plans[0]} /></td>
                    <td className="px-3 py-3"><Mark value={row.plans[1]} /></td>
                    <td className="px-3 py-3"><Mark value={row.plans[2]} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <p className="mt-6 text-xs text-muted">
          A ativação da assinatura depende de um provedor de pagamentos configurado. O ServiFlow
          não registra cobranças sem a confirmação segura do provedor.
        </p>
      </main>
    </div>
  );
}
