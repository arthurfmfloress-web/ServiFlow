import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Alert, Field, Input } from "@/components/ui";
import { registerAction } from "@/app/(auth)/actions";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Criar conta — ServiFlow" };

export default async function CadastroPage({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string }>;
}) {
  const session = await getSession();
  if (session) redirect("/app");
  const params = await searchParams;
  const ref = (params.ref ?? "").trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);

  return (
    <>
      <h1 className="text-2xl font-semibold text-ink">Criar conta da empresa</h1>
      <p className="mt-1 text-sm text-muted">
        Você será o proprietário do ambiente. Outros usuários entram depois.
      </p>

      {ref ? (
        <div className="mt-4">
          <Alert tone="brand">Você chegou por indicação. O cadastro mantém esse vínculo.</Alert>
        </div>
      ) : null}

      <div className="mt-6">
        <ActionForm action={registerAction} className="space-y-4">
          {ref ? <input type="hidden" name="ref" value={ref} /> : null}
          <Field label="Nome da empresa" htmlFor="company">
            <Input id="company" name="company" required placeholder="Ex.: Clima Certo Refrigeração" />
          </Field>
          <Field label="Seu nome" htmlFor="name">
            <Input id="name" name="name" required placeholder="Nome completo" autoComplete="name" />
          </Field>
          <Field label="E-mail" htmlFor="email">
            <Input id="email" name="email" type="email" required placeholder="voce@empresa.com.br" autoComplete="email" />
          </Field>
          <Field label="Senha" htmlFor="password" hint="Mínimo de 8 caracteres.">
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              placeholder="Crie uma senha"
              autoComplete="new-password"
            />
          </Field>
          <label className="flex items-start gap-2.5 rounded-xl bg-canvas p-3 text-xs leading-relaxed text-muted">
            <input
              type="checkbox"
              name="accept"
              required
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-line accent-brand"
            />
            <span>
              Li e aceito os{" "}
              <Link href="/termos" target="_blank" className="font-medium text-brand hover:underline">
                Termos de Uso
              </Link>{" "}
              e a{" "}
              <Link href="/privacidade" target="_blank" className="font-medium text-brand hover:underline">
                Política de Privacidade
              </Link>
              .
            </span>
          </label>
          <SubmitButton pendingLabel="Criando conta..." className="w-full">
            Criar conta e começar
          </SubmitButton>
        </ActionForm>
      </div>

      <p className="mt-4 text-xs text-muted">
        O plano inicial tem 14 dias de teste e já inclui Financeiro, Relatórios e NFS-e (até 20 notas por mês).
      </p>
      <p className="mt-4 text-sm text-muted">
        Já tem conta?{" "}
        <Link href="/login" className="text-brand hover:underline">
          Entrar
        </Link>
      </p>
    </>
  );
}
