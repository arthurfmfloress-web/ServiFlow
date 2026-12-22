"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Icon } from "@/components/ui";

const STEPS = [
  {
    icon: "clients",
    title: "Bem-vindo ao ServiFlow",
    text: "Em poucos minutos você organiza clientes, orçamentos, agenda, serviços e finanças. Siga este tour rápido para conhecer o caminho.",
    href: null as string | null,
    cta: null as string | null,
  },
  {
    icon: "clients",
    title: "1. Cadastre seus clientes",
    text: "O cadastro do cliente guarda telefone, WhatsApp, endereço e histórico. Ele é usado em todos os módulos.",
    href: "/app/clientes/novo",
    cta: "Cadastrar primeiro cliente",
  },
  {
    icon: "quotes",
    title: "2. Envie orçamentos profissionais",
    text: "Monte o orçamento, gere o PDF e envie pelo WhatsApp. Quando o cliente aprovar, o serviço e a conta a receber são criados.",
    href: "/app/orcamentos/novo",
    cta: "Criar orçamento",
  },
  {
    icon: "calendar",
    title: "3. Organize a agenda",
    text: "Agende visitas com data, horário, responsável e endereço. O sistema bloqueia conflitos de horário.",
    href: "/app/agenda",
    cta: "Abrir agenda",
  },
  {
    icon: "finance",
    title: "4. Acompanhe o dinheiro",
    text: "Registre receitas e despesas. O faturamento só conta quando o pagamento é confirmado. Os relatórios mostram lucro e conversão.",
    href: "/app/financeiro/novo",
    cta: "Novo lançamento",
  },
  {
    icon: "services",
    title: "5. Materiais, contratos e NFS-e",
    text: "Controle estoque de materiais, crie contratos recorrentes que geram cobranças e emita NFS-e com a sua conta Focus NFe.",
    href: "/app/materiais",
    cta: "Ver materiais",
  },
  {
    icon: "settings",
    title: "Pronto para começar",
    text: "Ajuste os dados da empresa, envie o logotipo e conecte o WhatsApp e o calendário em Configurações.",
    href: "/app/configuracoes",
    cta: "Abrir configurações",
  },
];

const STORAGE_KEY = "serviflow_tour_done_v1";

/** Guided tour shown on the dashboard for new accounts. */
export function GuidedTour() {
  const [step, setStep] = useState<number | null>(null);

  useEffect(() => {
    try {
      if (!window.localStorage.getItem(STORAGE_KEY)) setStep(0);
    } catch {
      setStep(0);
    }
  }, []);

  function close() {
    try {
      window.localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      // ignore storage errors
    }
    setStep(null);
  }

  if (step === null) return null;
  const current = STEPS[step];
  const last = step === STEPS.length - 1;

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/60 p-4 sm:items-center">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tour pelo ServiFlow"
        className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-soft"
      >
        <div className="flex items-start justify-between gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-brand-soft text-brand">
            <Icon name={current.icon} className="h-5 w-5" />
          </span>
          <button
            type="button"
            onClick={close}
            className="rounded-lg px-2 py-1 text-xs text-muted hover:bg-canvas hover:text-ink"
          >
            Pular tour
          </button>
        </div>
        <p className="mt-4 text-xs font-medium uppercase tracking-wide text-brand">
          Passo {step + 1} de {STEPS.length}
        </p>
        <h2 className="mt-1 text-lg font-semibold text-ink">{current.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{current.text}</p>

        {current.href && current.cta ? (
          <Link
            href={current.href}
            onClick={close}
            className="mt-4 inline-flex text-sm font-medium text-brand hover:underline"
          >
            {current.cta} →
          </Link>
        ) : null}

        <div className="mt-5 h-1 w-full overflow-hidden rounded-full bg-canvas">
          <div
            className="h-full rounded-full bg-brand transition-all"
            style={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
          />
        </div>

        <div className="mt-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setStep((value) => Math.max(0, (value ?? 0) - 1))}
            disabled={step === 0}
            className="rounded-xl px-3 py-2 text-sm text-muted hover:bg-canvas disabled:opacity-40"
          >
            Anterior
          </button>
          <button
            type="button"
            onClick={() => (last ? close() : setStep(step + 1))}
            className="inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-medium text-white hover:bg-brand-dark"
          >
            {last ? "Começar a usar" : "Próximo"}
          </button>
        </div>
      </div>
    </div>
  );
}
