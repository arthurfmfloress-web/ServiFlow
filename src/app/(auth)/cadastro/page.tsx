import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Field, Input } from "@/components/ui";
import { registerAction } from "@/app/(auth)/actions";
import { getSession } from "@/lib/auth";

export const metadata: Metadata = { title: "Criar conta — ServiFlow" };

export default async function CadastroPage() {
  const session = await getSession();
  if (session) redirect("/app");

  return (
    <>
      <h1 className="text-2xl font-semibold text-ink">Criar conta da empresa</h1>
      <p className="mt-1 text-sm text-muted">
        Você será o proprietário do ambiente. Outros usuários entram depois.
      </p>

      <div className="mt-6">
        <ActionForm action={registerAction} className="space-y-4">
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
          <SubmitButton pendingLabel="Criando conta..." className="w-full">
            Criar conta e começar
          </SubmitButton>
        </ActionForm>
      </div>

      <p className="mt-4 text-xs text-muted">
        Ao criar a conta você aceita os termos de uso da plataforma. O plano inicial tem 14 dias
        de teste.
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
