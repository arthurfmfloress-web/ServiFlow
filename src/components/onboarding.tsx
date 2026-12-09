import Link from "next/link";
import { ButtonLink, Card, Icon } from "@/components/ui";
import type { OnboardingStep } from "@/lib/pendencias";

export function Onboarding({
  steps,
  done,
  total,
}: {
  steps: OnboardingStep[];
  done: number;
  total: number;
}) {
  const next = steps.find((step) => !step.done);
  const percent = Math.round((done / total) * 100);

  return (
    <Card className="mb-5 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <h2 className="text-sm font-semibold text-ink">Primeiros passos</h2>
          <p className="mt-0.5 text-xs text-muted">
            {done} de {total} concluídos. Complete a configuração da sua empresa.
          </p>
        </div>
        {next ? (
          <ButtonLink href={next.href} size="sm">
            {next.cta}
          </ButtonLink>
        ) : null}
      </div>
      <div className="h-1 w-full bg-canvas">
        <div className="h-full bg-brand transition-all" style={{ width: `${percent}%` }} />
      </div>
      <ul className="grid gap-1 p-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((step) => (
          <li key={step.key}>
            <Link
              href={step.href}
              className="flex h-full items-start gap-2.5 rounded-xl p-2.5 transition hover:bg-canvas"
            >
              <span
                className={
                  step.done
                    ? "grid h-5 w-5 shrink-0 place-items-center rounded-full bg-success text-white"
                    : "grid h-5 w-5 shrink-0 place-items-center rounded-full border border-line text-muted"
                }
              >
                {step.done ? <Icon name="check" className="h-3 w-3" /> : null}
              </span>
              <span className="min-w-0">
                <span
                  className={
                    step.done ? "block text-xs font-medium text-muted line-through" : "block text-xs font-medium text-ink"
                  }
                >
                  {step.label}
                </span>
                <span className="mt-0.5 block text-[0.7rem] leading-snug text-muted">
                  {step.description}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
