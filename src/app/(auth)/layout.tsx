import Link from "next/link";
import { Logo } from "@/components/ui";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-8 inline-block">
            <Logo />
          </Link>
          {children}
        </div>
      </div>
      <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-end">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-brand/25 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-brand/15 blur-3xl" />
        <div className="relative max-w-md">
          <p className="text-sm font-medium text-brand">Gestão inteligente de serviços</p>
          <h2 className="mt-3 text-3xl font-semibold leading-tight">
            Do primeiro orçamento ao pagamento, tudo no mesmo fluxo.
          </h2>
          <ul className="mt-6 space-y-3 text-sm text-white/70">
            <li>Clientes, orçamentos e agenda conectados.</li>
            <li>Indicadores calculados com os dados da sua empresa.</li>
            <li>Cada empresa enxerga apenas os próprios dados.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
