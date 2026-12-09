import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Field, Input } from "@/components/ui";
import { resetPasswordAction } from "@/app/(auth)/actions";

export const metadata: Metadata = { title: "Nova senha — ServiFlow" };

export default async function RedefinirSenhaPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const action = resetPasswordAction.bind(null, token);

  return (
    <>
      <h1 className="text-2xl font-semibold text-ink">Definir nova senha</h1>
      <p className="mt-1 text-sm text-muted">Escolha uma senha nova para a sua conta.</p>

      <div className="mt-6">
        <ActionForm action={action} className="space-y-4">
          <Field label="Nova senha" htmlFor="password" hint="Mínimo de 8 caracteres.">
            <Input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
          <Field label="Confirmar senha" htmlFor="confirm">
            <Input id="confirm" name="confirm" type="password" required minLength={8} autoComplete="new-password" />
          </Field>
          <SubmitButton pendingLabel="Salvando..." className="w-full">
            Salvar nova senha
          </SubmitButton>
        </ActionForm>
      </div>

      <p className="mt-4 text-sm">
        <Link href="/login" className="text-brand hover:underline">
          Voltar para o login
        </Link>
      </p>
    </>
  );
}
