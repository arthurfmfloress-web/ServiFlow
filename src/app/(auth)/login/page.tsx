import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Alert, ButtonLink, Field, Input } from "@/components/ui";
import { loginAction } from "@/app/(auth)/actions";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Entrar — ServiFlow" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ redefinida?: string; sair?: string }>;
}) {
  const session = await getSession();
  if (session) redirect(session.is_platform_admin && !session.tenant ? "/admin" : "/app");
  const params = await searchParams;

  return (
    <>
      <h1 className="text-2xl font-semibold text-ink">Entrar na conta</h1>
      <p className="mt-1 text-sm text-muted">Use o e-mail cadastrado pela sua empresa.</p>

      {params.redefinida ? (
        <div className="mt-4">
          <Alert tone="success">Senha redefinida. Entre com a nova senha.</Alert>
        </div>
      ) : null}

      <div className="mt-6">
        <ActionForm action={loginAction} className="space-y-4">
          <Field label="E-mail" htmlFor="email">
            <Input id="email" name="email" type="email" autoComplete="email" required placeholder="voce@empresa.com.br" />
          </Field>
          <Field label="Senha" htmlFor="password">
            <Input id="password" name="password" type="password" autoComplete="current-password" required placeholder="Sua senha" />
          </Field>
          <SubmitButton pendingLabel="Entrando..." className="w-full">
            Entrar
          </SubmitButton>
        </ActionForm>
      </div>

      <div className="mt-5 flex items-center justify-between text-sm">
        <Link href="/esqueci-senha" className="text-brand hover:underline">
          Esqueci minha senha
        </Link>
        <Link href="/cadastro" className="text-muted hover:text-ink">
          Criar conta
        </Link>
      </div>

      <div className="mt-8 rounded-xl border border-line bg-canvas p-4">
        <p className="text-xs font-medium text-ink">Ainda não tem conta?</p>
        <p className="mt-1 text-xs text-muted">
          Crie o ambiente da sua empresa e comece com 14 dias de teste.
        </p>
        <ButtonLink href="/cadastro" variant="outline" size="sm" className="mt-3 w-full">
          Cadastrar empresa
        </ButtonLink>
      </div>
    </>
  );
}
