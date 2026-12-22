import Link from "next/link";
import { Icon, Logo } from "@/components/ui";
import { logoutAction } from "@/app/(auth)/actions";
import { requirePlatformAdmin } from "@/lib/auth";

const NAV = [
  { href: "/admin", label: "Visão geral", icon: "dashboard" },
  { href: "/admin/empresas", label: "Empresas", icon: "building" },
  { href: "/admin/usuarios", label: "Usuários", icon: "team" },
  { href: "/admin/planos", label: "Planos", icon: "reports" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requirePlatformAdmin();

  return (
    <div className="min-h-dvh bg-canvas">
      <header className="border-b border-line bg-ink">
        <div className="mx-auto flex h-16 max-w-6xl flex-wrap items-center gap-4 px-4 sm:px-6">
          <Link href="/admin">
            <Logo className="[&_span:last-child]:text-white" />
          </Link>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[0.7rem] font-medium text-white/80">
            Administração da plataforma
          </span>
          <nav className="ml-auto flex items-center gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-white/70 transition hover:bg-white/10 hover:text-white"
              >
                <Icon name={item.icon} className="h-4 w-4" />
                <span className="hidden sm:inline">{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-xs font-medium text-white">{admin.name}</p>
              <p className="text-[0.7rem] text-white/50">{admin.email}</p>
            </div>
            <form action={logoutAction}>
              <button
                type="submit"
                className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs text-white/70 hover:bg-white/10 hover:text-white"
              >
                Sair
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">{children}</main>
    </div>
  );
}
