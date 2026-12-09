import Link from "next/link";
import { Card, Logo } from "@/components/ui";
import { logoutAction } from "@/app/(auth)/actions";

export default function ContaSuspensaPage() {
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <Card className="w-full max-w-md p-7 text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-6 text-xl font-semibold text-ink">Conta suspensa</h1>
        <p className="mt-2 text-sm text-muted">
          O acesso da empresa está temporariamente suspenso. Fale com o suporte do ServiFlow para
          regularizar a assinatura e liberar o sistema.
        </p>
        <div className="mt-6 flex flex-col gap-2">
          <form action={logoutAction}>
            <button
              type="submit"
              className="w-full rounded-xl border border-line px-4 py-2.5 text-sm text-ink hover:bg-canvas"
            >
              Sair da conta
            </button>
          </form>
          <Link href="/" className="text-xs text-muted hover:text-ink">
            Voltar ao site
          </Link>
        </div>
      </Card>
    </div>
  );
}
