import { AppShell } from "@/components/shell";
import { requireApp } from "@/lib/access";
import { planHasFeature, roleCanAccess, type Feature } from "@/lib/permissions";

const ALL_FEATURES: Feature[] = [
  "clientes",
  "orcamentos",
  "agenda",
  "servicos",
  "catalogo",
  "financeiro",
  "relatorios",
  "equipe",
];

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireApp();
  const features: Feature[] = ALL_FEATURES.filter(
    (feature) =>
      planHasFeature(session.tenant.plan_code, feature) && roleCanAccess(session.role, feature),
  );

  return (
    <AppShell
      userName={session.name}
      userEmail={session.email}
      role={session.role}
      companyName={session.tenant.name}
      logoUrl={session.tenant.logo_url}
      plan={session.tenant.plan_code}
      features={features}
      isPlatformAdmin={session.is_platform_admin}
    >
      {children}
    </AppShell>
  );
}
