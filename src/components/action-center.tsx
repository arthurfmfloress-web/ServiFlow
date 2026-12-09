import Link from "next/link";
import { Badge, Card, CardHeader, Icon, cn } from "@/components/ui";
import type { ActionCenter as ActionCenterData, ActionItem } from "@/lib/pendencias";

const KIND_META: Record<ActionItem["kind"], { icon: string; label: string }> = {
  orcamento: { icon: "quotes", label: "Orçamento" },
  cobranca: { icon: "finance", label: "Cobrança" },
  agenda: { icon: "calendar", label: "Agenda" },
  servico: { icon: "services", label: "Serviço" },
};

const TONE_ICON: Record<ActionItem["tone"], string> = {
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
  brand: "bg-brand-soft text-brand",
  success: "bg-success-soft text-success",
};

export function ActionCenter({ data }: { data: ActionCenterData }) {
  const total = data.items.length;

  return (
    <Card className="mt-5">
      <CardHeader
        title={
          <span className="flex items-center gap-2">
            Precisa de atenção
            {total > 0 ? <Badge tone="warning">{total}</Badge> : null}
          </span>
        }
        description="Pendências calculadas com os dados da sua empresa, em ordem de urgência."
        action={
          <div className="flex flex-wrap gap-2 text-[0.7rem] text-muted">
            {data.counts.today > 0 ? <span>Hoje: {data.counts.today}</span> : null}
            {data.counts.overdue > 0 ? (
              <span className="text-danger">Em atraso: {data.counts.overdue}</span>
            ) : null}
            {data.counts.unassigned > 0 ? <span>Sem agenda: {data.counts.unassigned}</span> : null}
          </div>
        }
      />

      {total === 0 ? (
        <div className="flex items-center gap-3 px-5 py-6">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-success-soft text-success">
            <Icon name="check" />
          </span>
          <div>
            <p className="text-sm font-medium text-ink">Nada pendente agora</p>
            <p className="text-xs text-muted">
              Orçamentos, cobranças e atendimentos estão em dia.
            </p>
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {data.items.slice(0, 8).map((item) => (
            <li key={item.id} className="flex flex-wrap items-center gap-3 px-5 py-3">
              <span
                className={cn(
                  "grid h-9 w-9 shrink-0 place-items-center rounded-lg",
                  TONE_ICON[item.tone],
                )}
                title={KIND_META[item.kind].label}
              >
                <Icon name={KIND_META[item.kind].icon} className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <Link href={item.href} className="block truncate text-sm font-medium text-ink hover:text-brand">
                  {item.title}
                </Link>
                <p className="truncate text-xs text-muted">{item.subtitle}</p>
              </div>
              <Badge tone={item.tone === "brand" ? "brand" : item.tone}>{item.meta}</Badge>
              <div className="flex items-center gap-1">
                {item.whatsapp ? (
                  <a
                    href={item.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg p-1.5 text-muted transition hover:bg-canvas hover:text-ink"
                    title="Enviar mensagem no WhatsApp"
                  >
                    <Icon name="whatsapp" className="h-4 w-4" />
                  </a>
                ) : null}
                <Link
                  href={item.href}
                  className="rounded-lg px-2 py-1.5 text-xs font-medium text-brand hover:bg-brand-soft"
                >
                  Resolver
                </Link>
              </div>
            </li>
          ))}
          {total > 8 ? (
            <li className="px-5 py-2.5 text-xs text-muted">
              Mais {total - 8} pendência(s). Resolva as acima para ver o restante.
            </li>
          ) : null}
        </ul>
      )}
    </Card>
  );
}
