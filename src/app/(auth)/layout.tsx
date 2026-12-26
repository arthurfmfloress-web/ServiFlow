import Link from "next/link";
import { Icon, Logo } from "@/components/ui";

const HIGHLIGHTS = [
  ["quotes", "Orçamento aprovado vira serviço agendado."],
  ["invoice", "Serviço concluído gera NFS-e e receita."],
  ["shield", "Cada empresa enxerga apenas os próprios dados."],
] as const;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.05fr]">
      <div className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <Link href="/" className="mb-9 inline-block">
            <Logo />
          </Link>
          {children}
        </div>
      </div>

      <div className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-25"
          style={{
            backgroundImage:
              "radial-gradient(circle at 85% 8%, #12947a 0, transparent 42%), radial-gradient(circle at 5% 100%, #0f7a63 0, transparent 45%)",
          }}
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 600 220"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-56 w-full text-white/[0.06]"
        >
          <path d="M0 130 C 120 50, 230 180, 350 110 S 520 30, 600 100" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M0 170 C 140 100, 240 200, 370 140 S 530 80, 600 150" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M0 200 C 160 140, 250 220, 390 170 S 540 120, 600 190" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>

        <span className="relative inline-flex w-fit items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
          <span className="h-1.5 w-1.5 rounded-full bg-[#3fc7a5]" />
          Gestão inteligente de serviços
        </span>

        <div className="relative max-w-md">
          <h2 className="font-display text-[2.3rem] font-semibold leading-[1.1] tracking-[-0.03em]">
            Do primeiro orçamento ao pagamento, tudo no mesmo fluxo.
          </h2>
          <ul className="mt-8 space-y-4 text-sm text-white/75">
            {HIGHLIGHTS.map(([icon, text]) => (
              <li key={text} className="flex items-start gap-3">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-white/10 bg-white/5 text-[#3fc7a5]">
                  <Icon name={icon} className="h-4 w-4" />
                </span>
                <span className="pt-1.5 leading-relaxed">{text}</span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-white/45">
          ServiFlow · dados isolados por empresa · feito no Brasil
        </p>
      </div>
    </div>
  );
}
