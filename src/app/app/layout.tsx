import { AppShell } from "@/components/shell";
import { logoutAction } from "@/app/(auth)/actions";
import { requireApp } from "@/lib/access";
import { planHasFeature, type Feature } from "@/lib/permissions";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await requireApp();
  const features: Feature[] = (
    ["clientes", "orcamentos", "agenda", "servicos", "financeiro", "relatorios", "equipe"] as Feature[]
  ).filter((feature) => planHasFeature(session.tenant.plan_code, feature));

  return (
    <AppShell
      userName={session.name}
      userEmail={session.email}
      userRole={session.role}
      companyName={session.tenant.name}
      logoUrl={session.tenant.logo_url}
      plan={session.tenant.plan_code}
      features={features}
      isPlatformAdmin={session.is_platform_admin}
      logoutAction={logoutAction}
    >
      {children}
    </AppShell>
  );
}
