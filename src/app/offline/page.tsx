import type { Metadata } from "next";
import Link from "next/link";
import { Card, Logo } from "@/components/ui";

export const metadata: Metadata = { title: "Sem conexão — ServiFlow" };

export default function OfflinePage() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4">
      <Card className="w-full max-w-md p-7 text-center">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="mt-5 text-xl font-semibold text-ink">Sem conexão no momento</h1>
        <p className="mt-2 text-sm text-muted">
          O ServiFlow precisa de internet para carregar os dados da sua empresa. Verifique a conexão
          do celular ou do computador e tente de novo.
        </p>
        <Link
          href="/app"
          className="mt-5 inline-flex h-10 items-center rounded-xl bg-brand px-4 text-sm font-medium text-white hover:bg-brand-dark"
        >
          Tentar de novo
        </Link>
      </Card>
    </div>
  );
}
