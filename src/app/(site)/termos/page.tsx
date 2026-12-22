import type { Metadata } from "next";
import { CONTACT_EMAIL, LEGAL_UPDATED_AT, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Termos de Uso — ServiFlow",
  description: "Termos de Uso da plataforma ServiFlow.",
};

const SECTIONS: Array<{ title: string; paragraphs: string[] }> = [
  {
    title: "1. Aceitação",
    paragraphs: [
      `Estes Termos de Uso regulam o acesso e o uso da plataforma ${SITE_NAME}, um sistema de gestão para empresas prestadoras de serviços. Ao criar uma conta ou usar a plataforma, você declara que leu e aceita estes termos e a Política de Privacidade.`,
      "Se você usa a plataforma em nome de uma empresa, declara ter poderes para representá-la.",
    ],
  },
  {
    title: "2. Conta e responsabilidade",
    paragraphs: [
      "Cada empresa recebe um ambiente isolado. O proprietário da conta é responsável por manter a senha em sigilo e por orientar os usuários que convidar.",
      "Você é responsável pelas informações cadastradas, inclusive dados de clientes, valores, orçamentos e notas fiscais.",
      "Avise imediatamente pelo e-mail de contato se suspeitar de acesso não autorizado.",
    ],
  },
  {
    title: "3. Planos, teste e cobrança",
    paragraphs: [
      "Novas contas recebem 14 dias de teste sem cobrança. Depois do período de teste, o uso continuado depende de uma assinatura ativa em um dos planos disponíveis.",
      "Os preços são cobrados mensalmente e podem mudar; qualquer alteração será avisada com antecedência e não vale para períodos já pagos.",
      "O pagamento é processado por um provedor de pagamentos terceirizado (Asaas). O ServiFlow não armazena dados completos de cartão.",
      "O plano é liberado depois da confirmação do pagamento pelo provedor. Não há cobrança sem essa confirmação.",
      "A assinatura pode ser cancelada a qualquer momento. O acesso permanece até o fim do período pago.",
    ],
  },
  {
    title: "4. Uso adequado",
    paragraphs: [
      "É proibido usar a plataforma para atividades ilegais, para enviar mensagens não solicitadas (spam), para tentar acessar dados de outras empresas ou para comprometer a segurança e a disponibilidade do serviço.",
      "O envio de mensagens pelo WhatsApp deve respeitar as políticas do WhatsApp Business e a legislação aplicável.",
    ],
  },
  {
    title: "5. Notas fiscais e integrações",
    paragraphs: [
      "A emissão de NFS-e depende de uma conta própria da empresa na Focus NFe e das configurações fiscais corretas, como CNPJ, inscrição municipal e código de serviço. A responsabilidade pela veracidade dos dados fiscais é da empresa.",
      "As integrações com Google Calendar, Outlook e WhatsApp dependem de serviços de terceiros e podem sofrer indisponibilidade fora do controle do ServiFlow.",
    ],
  },
  {
    title: "6. Disponibilidade e suporte",
    paragraphs: [
      "Trabalhamos para manter a plataforma disponível e corrigir falhas com rapidez, mas não garantimos funcionamento ininterrupto nem ausência total de erros.",
      "O suporte é prestado por e-mail e por meio do formulário de contato.",
    ],
  },
  {
    title: "7. Encerramento",
    paragraphs: [
      "Você pode deixar de usar a plataforma a qualquer momento. Contas com indícios de fraude, inadimplência prolongada ou uso indevido podem ser suspensas ou encerradas.",
      "Quando uma conta é excluída, os dados são removidos conforme a Política de Privacidade e as obrigações legais de guarda.",
    ],
  },
  {
    title: "8. Limitação de responsabilidade",
    paragraphs: [
      "O ServiFlow é uma ferramenta de gestão. Decisões comerciais, tributárias e financeiras tomadas com base nas informações do sistema são de responsabilidade da empresa usuária.",
      "Na forma permitida pela lei, o ServiFlow não responde por lucros cessantes, perda de oportunidade ou danos indiretos decorrentes do uso do serviço.",
    ],
  },
  {
    title: "9. Alterações e contato",
    paragraphs: [
      "Estes termos podem ser atualizados para refletir mudanças no produto ou na lei. A data de atualização fica indicada abaixo.",
      `Dúvidas sobre estes termos podem ser enviadas para ${CONTACT_EMAIL}.`,
    ],
  },
];

export default function TermosPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Termos de Uso</h1>
      <p className="mt-2 text-sm text-muted">Última atualização: {LEGAL_UPDATED_AT}</p>
      <div className="mt-8 space-y-8">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-lg font-semibold text-ink">{section.title}</h2>
            <div className="mt-2 space-y-2 text-sm leading-relaxed text-muted">
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </article>
  );
}
