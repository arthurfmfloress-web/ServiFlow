import type { Metadata } from "next";
import { Card, Field, Input, Textarea } from "@/components/ui";
import { ActionForm } from "@/components/action-form";
import { SubmitButton } from "@/components/submit-button";
import { contactAction } from "@/app/(site)/actions";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contato — ServiFlow",
  description: "Fale com o suporte do ServiFlow. Envie dúvidas, sugestões ou solicitações.",
};

export default function ContatoPage() {
  return (
    <section className="mx-auto grid max-w-5xl gap-8 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-ink">Fale com a gente</h1>
        <p className="mt-3 leading-relaxed text-muted">
          Envie sua dúvida, sugestão ou problema. A mensagem fica registrada no painel do ServiFlow
          e respondemos no e-mail informado.
        </p>
        <div className="mt-6 space-y-3 text-sm text-muted">
          <p>
            <span className="font-medium text-ink">E-mail:</span>{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand hover:underline">
              {CONTACT_EMAIL}
            </a>
          </p>
          <p>
            <span className="font-medium text-ink">Horário de atendimento:</span> segunda a sexta,
            das 9h às 18h (horário de Brasília).
          </p>
          <p>
            <span className="font-medium text-ink">Suporte técnico:</span> informe o e-mail da conta
            e, se possível, o passo a passo do problema.
          </p>
        </div>
      </div>

      <Card className="p-6">
        <h2 className="text-sm font-semibold text-ink">Enviar mensagem</h2>
        <div className="mt-4">
          <ActionForm action={contactAction} className="space-y-4">
            <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Seu nome *" htmlFor="name">
                <Input id="name" name="name" required placeholder="Nome completo" autoComplete="name" />
              </Field>
              <Field label="E-mail *" htmlFor="email">
                <Input id="email" name="email" type="email" required placeholder="voce@empresa.com.br" autoComplete="email" />
              </Field>
            </div>
            <Field label="Empresa" htmlFor="company">
              <Input id="company" name="company" placeholder="Nome da sua empresa" autoComplete="organization" />
            </Field>
            <Field label="Mensagem *" htmlFor="message">
              <Textarea id="message" name="message" required className="min-h-[140px]" placeholder="Escreva sua dúvida ou sugestão" />
            </Field>
            <SubmitButton className="w-full">Enviar mensagem</SubmitButton>
          </ActionForm>
        </div>
      </Card>
    </section>
  );
}
