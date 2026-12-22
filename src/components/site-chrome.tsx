import Link from "next/link";
import { ButtonLink, Logo } from "@/components/ui";
import { CONTACT_EMAIL, SITE_NAME } from "@/lib/site";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Link href="/">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-5 text-sm text-muted md:flex">
          <Link href="/#recursos" className="hover:text-ink">Recursos</Link>
          <Link href="/planos" className="hover:text-ink">Planos</Link>
          <Link href="/blog" className="hover:text-ink">Blog</Link>
          <Link href="/sobre" className="hover:text-ink">Sobre</Link>
          <Link href="/contato" className="hover:text-ink">Contato</Link>
        </nav>
        <div className="flex items-center gap-2">
          <ButtonLink href="/login" variant="ghost" size="sm">Entrar</ButtonLink>
          <ButtonLink href="/cadastro" size="sm">Criar conta</ButtonLink>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-line bg-canvas">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted">
            Gestão de serviços para empresas brasileiras: clientes, orçamentos, agenda, financeiro,
            estoque, contratos e NFS-e.
          </p>
          <p className="mt-3 text-xs text-muted">Feito no Brasil · {CONTACT_EMAIL}</p>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink">Produto</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/#recursos" className="hover:text-ink">Recursos</Link></li>
            <li><Link href="/planos" className="hover:text-ink">Planos e preços</Link></li>
            <li><Link href="/cadastro" className="hover:text-ink">Criar conta</Link></li>
            <li><Link href="/login" className="hover:text-ink">Entrar</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink">Empresa</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/sobre" className="hover:text-ink">Sobre</Link></li>
            <li><Link href="/blog" className="hover:text-ink">Blog</Link></li>
            <li><Link href="/contato" className="hover:text-ink">Contato</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-ink">Legal</p>
          <ul className="mt-3 space-y-2 text-sm text-muted">
            <li><Link href="/termos" className="hover:text-ink">Termos de Uso</Link></li>
            <li><Link href="/privacidade" className="hover:text-ink">Política de Privacidade</Link></li>
            <li><a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-ink">Fale com o suporte</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-xs text-muted sm:px-6">
          <p>© {year} {SITE_NAME}. Todos os direitos reservados.</p>
          <p>Os dados de cada empresa são isolados dos demais clientes.</p>
        </div>
      </div>
    </footer>
  );
}
