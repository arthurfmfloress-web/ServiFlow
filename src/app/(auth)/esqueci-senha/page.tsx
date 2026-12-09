import type { Metadata } from "next";
import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { Field, Input } from "@/components/ui";
import { requestResetAction } from "@/app/(auth)/actions";

export const metadata: Metadata = { title: "Recuperar senha — ServiFlow" };

export default function EsqueciSenhaPage() {
  return (
    <>
      <h1 className="text-2xl font-semibold text-ink">Recuperar senha</h1>
      <p className="mt-1 text-sm text-muted">
        Informe o e-mail da conta. Vamos gerar um link de redefinição válido por 1 hora.
      </p>

      <div className="mt-6">
        <ActionForm action={requestResetAction} className="space-y-4">
          <Field label="E-mail" htmlFor="email">
            <Input id="email" name="email" type="email" required placeholder="voce@empresa.com.br" />
          </Field>
          <SubmitButton pendingLabel="Enviando..." className="w-full">
            Enviar link de redefinição
          </SubmitButton>
        </ActionForm>
      </div>

      <p className="mt-4 text-xs text-muted">
        O envio automático de e-mail depende de um provedor configurado. No ambiente local, o
        link aparece na mensagem de confirmação.
      </p>
      <p className="mt-4 text-sm">
        <Link href="/login" className="text-brand hover:underline">
          Voltar para o login
        </Link>
      </p>
    </>
  );
}
