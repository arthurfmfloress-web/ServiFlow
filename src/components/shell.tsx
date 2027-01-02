"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Badge, Icon, Logo, cn } from "@/components/ui";
import type { Feature, Role } from "@/lib/permissions";
import { PLAN_LABEL, ROLE_LABEL } from "@/lib/permissions";
import type { PlanCode } from "@/lib/types";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  feature?: Feature;
  roles?: Role[];
};

const MANAGERS: Role[] = ["owner", "admin"];

const NAV: NavItem[] = [
  { href: "/app", label: "Dashboard", icon: "dashboard" },
  { href: "/app/clientes", label: "Clientes", icon: "clients", feature: "clientes" },
  { href: "/app/orcamentos", label: "Orçamentos", icon: "quotes", feature: "orcamentos" },
  { href: "/app/agenda", label: "Agenda", icon: "calendar", feature: "agenda" },
  { href: "/app/servicos", label: "Serviços", icon: "services", feature: "servicos" },
  { href: "/app/catalogo", label: "Catálogo", icon: "box", feature: "catalogo" },
  { href: "/app/financeiro", label: "Financeiro", icon: "finance", feature: "financeiro" },
  { href: "/app/materiais", label: "Materiais", icon: "box", roles: MANAGERS },
  { href: "/app/contratos", label: "Contratos", icon: "repeat", roles: MANAGERS },
  { href: "/app/notas", label: "Notas fiscais", icon: "invoice", roles: MANAGERS },
  { href: "/app/relatorios", label: "Relatórios", icon: "reports", feature: "relatorios" },
  { href: "/app/divulgacao", label: "Divulgação", icon: "gift", roles: ["owner"] },
  { href: "/app/equipe", label: "Equipe", icon: "team", feature: "equipe" },
  { href: "/app/configuracoes", label: "Configurações", icon: "settings", roles: ["owner"] },
];

const MOBILE_HREFS = ["/app", "/app/orcamentos", "/app/agenda", "/app/servicos"];

export function AppShell({
  children,
  userName,
  userEmail,
  role,
  companyName,
  logoUrl,
  plan,
  features,
  isPlatformAdmin,
}: {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  role: Role;
  companyName: string;
  logoUrl?: string | null;
  plan: PlanCode;
  features: Feature[];
  isPlatformAdmin: boolean;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const visible = NAV.filter(
    (item) =>
      (!item.feature || features.includes(item.feature)) &&
      (!item.roles || item.roles.includes(role)),
  );
  const mobileItems = MOBILE_HREFS.map((href) => visible.find((item) => item.href === href)).filter(
    (item): item is NavItem => Boolean(item),
  );

  const nav = (
    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-3">
      {visible.map((item) => {
        const active =
          item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            className={cn(
              "relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition",
              active
                ? "bg-white/[0.09] font-semibold text-white"
                : "text-white/60 hover:bg-white/5 hover:text-white",
            )}
          >
            {active ? (
              <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-full bg-[#3fc7a5]" />
            ) : null}
            <Icon name={item.icon} className={cn("h-[18px] w-[18px]", active && "text-[#3fc7a5]")} />
            {item.label}
          </Link>
        );
      })}
      {isPlatformAdmin ? (
        <Link
          href="/admin"
          onClick={() => setOpen(false)}
          className={cn(
            "mt-2 flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm transition",
            pathname.startsWith("/admin")
              ? "bg-white/[0.09] font-semibold text-white"
              : "text-white/60 hover:bg-white/5 hover:text-white",
          )}
        >
          <Icon name="shield" className="h-[18px] w-[18px]" />
          Painel da plataforma
        </Link>
      ) : null}
    </nav>
  );

  const sidebarInner = (
    <>
      <div className="flex items-center justify-between px-4 py-4">
        <Link href="/app">
          <Logo className="[&_span:last-child]:text-white" />
        </Link>
        <button
          type="button"
          className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Fechar menu"
        >
          <Icon name="x" className="h-5 w-5" />
        </button>
      </div>
      <div className="mx-3 mb-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5">
        <div className="flex items-center gap-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt=""
              className="h-6 w-6 shrink-0 rounded bg-white object-contain p-0.5"
            />
          ) : null}
          <p className="truncate text-[0.8rem] font-medium text-white">{companyName}</p>
        </div>
        <p className="mt-0.5 text-[0.7rem] text-white/50">Plano {PLAN_LABEL[plan]}</p>
      </div>
      {nav}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-2.5 rounded-xl px-2 py-2">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(140deg,#12947a,#0b5e4c)] text-xs font-semibold text-white">
            {userName.slice(0, 2).toUpperCase()}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.8rem] font-medium text-white">{userName}</p>
            <p className="truncate text-[0.7rem] text-white/50">{userEmail}</p>
          </div>
        </div>
        <form action="/api/logout" method="post">
          <button
            type="submit"
            className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[0.8rem] text-white/60 transition hover:bg-white/5 hover:text-white"
          >
            <Icon name="logout" className="h-4 w-4" />
            Sair da conta
          </button>
        </form>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-ink lg:flex">
        {sidebarInner}
      </aside>

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fechar"
            className="absolute inset-0 bg-ink/50"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[17rem] flex-col bg-ink shadow-xl">
            {sidebarInner}
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-ink hover:bg-canvas lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Abrir menu"
          >
            <Icon name="menu" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{companyName}</p>
            <p className="truncate text-xs text-muted">Gestão inteligente de serviços</p>
          </div>
          <Badge tone={plan === "empresarial" ? "brand" : "neutral"}>
            Plano {PLAN_LABEL[plan]}
          </Badge>
          <span className="hidden text-xs text-muted sm:block">{ROLE_LABEL[role]}</span>
        </header>
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 pb-24 sm:px-6 lg:py-8 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Bottom navigation for phones: faster access while working in the field. */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {mobileItems.map((item) => {
          const active =
            item.href === "/app" ? pathname === "/app" : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 py-2.5 text-[0.65rem]",
                active ? "text-brand" : "text-muted",
              )}
            >
              <Icon name={item.icon} className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex flex-col items-center gap-0.5 py-2.5 text-[0.65rem] text-muted"
        >
          <Icon name="menu" className="h-5 w-5" />
          Menu
        </button>
      </nav>
    </div>
  );
}
