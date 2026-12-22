import type { Metadata } from "next";
import { CONTACT_EMAIL, LEGAL_UPDATED_AT, SITE_NAME } from "@/lib/site";

export const metadata: Metadata = {
  title: "Política de Privacidade — ServiFlow",
  description: "Como o ServiFlow coleta, usa e protege dados pessoais, conforme a LGPD.",
};

const SECTIONS: Array<{ title: string; paragraphs: string[] }> = [
  {
    title: "1. Quem somos e qual lei seguimos",
    paragraphs: [
      `Esta Política de Privacidade explica como a plataforma ${SITE_NAME} trata dados pessoais. Seguimos a Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018, LGPD).`,
      "A empresa que usa o ServiFlow é a controladora dos dados dos seus clientes. O ServiFlow atua como operador desses dados, seguindo as instruções da empresa usuária.",
    ],
  },
  {
    title: "2. Dados que tratamos",
    paragraphs: [
      "Dados da conta: nome, e-mail, senha protegida com criptografia (hash), empresa e registros de acesso (data e hora do login).",
      "Dados operacionais cadastrados pela empresa: clientes (nome, telefone, WhatsApp, e-mail, documento, endereço), orçamentos, serviços, agendamentos, lançamentos financeiros, materiais e contratos.",
      "Dados de assinatura: plano contratado, situação e referência de pagamentos processados pelo Asaas. Não armazenamos número completo de cartão.",
      "Dados de navegação técnica: endereço IP e registros de erro, usados para segurança e diagnóstico.",
      "Mensagens enviadas pelo formulário de contato.",
    ],
  },
  {
    title: "3. Para que usamos os dados",
    paragraphs: [
      "Prestar o serviço: autenticar o acesso, exibir as telas, gerar PDFs, relatórios e notas fiscais.",
      "Segurança: registrar ações importantes, prevenir fraude e acessos indevidos.",
      "Cobrança: criar links de pagamento e confirmar a assinatura.",
      "Comunicação: responder solicitações de suporte e avisos sobre a conta.",
      "Cumprir obrigações legais e regulatórias.",
    ],
  },
  {
    title: "4. Base legal",
    paragraphs: [
      "Tratamos dados para executar o contrato de uso do serviço, cumprir obrigações legais, atender ao legítimo interesse de segurança e, quando necessário, com o consentimento do titular.",
    ],
  },
  {
    title: "5. Compartilhamento com terceiros",
    paragraphs: [
      "Usamos prestadores de serviço para operar a plataforma: Supabase (banco de dados), Vercel (hospedagem), Asaas (pagamentos), Focus NFe (emissão de notas, quando configurada) e Meta/WhatsApp (envio de mensagens, quando configurado).",
      "Cada prestador recebe apenas os dados necessários para a sua função. Não vendemos dados pessoais.",
    ],
  },
  {
    title: "6. Isolamento e segurança",
    paragraphs: [
      "Cada empresa enxerga apenas os próprios dados. O acesso é validado no servidor em todas as requisições e o banco aplica políticas de isolamento por empresa.",
      "As senhas são armazenadas com hash, as sessões usam cookies httpOnly e as integrações usam tokens guardados no servidor.",
      "Nenhum sistema é totalmente imune a incidentes. Se ocorrer um incidente relevante, comunicaremos os titulares e a ANPD na forma da lei.",
    ],
  },
  {
    title: "7. Por quanto tempo guardamos",
    paragraphs: [
      "Guardamos os dados enquanto a conta estiver ativa e, depois do encerramento, pelo prazo necessário para cumprir obrigações legais, fiscais e para exercer direitos em processo.",
      "Você pode solicitar a exclusão de dados que não precisem ser mantidos por lei.",
    ],
  },
  {
    title: "8. Direitos do titular",
    paragraphs: [
      "Nos termos da LGPD, o titular pode pedir: confirmação de tratamento, acesso, correção, anonimização, portabilidade, eliminação, informação sobre compartilhamento e revogação de consentimento.",
      `Para exercer seus direitos, envie um pedido para ${CONTACT_EMAIL}. Clientes de uma empresa usuária devem procurar primeiro essa empresa, que controla os dados.`,
    ],
  },
  {
    title: "9. Cookies",
    paragraphs: [
      "Usamos apenas cookies essenciais: o cookie de sessão (sf_session), que mantém o usuário conectado, e armazenamento local para preferências simples, como o tour inicial. Não usamos cookies de publicidade.",
    ],
  },
  {
    title: "10. Alterações",
    paragraphs: [
      "Esta política pode ser atualizada para refletir mudanças no produto ou na legislação. A data de atualização é exibida abaixo.",
      `Última atualização: ${LEGAL_UPDATED_AT}. Contato: ${CONTACT_EMAIL}.`,
    ],
  },
];

export default function PrivacidadePage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Política de Privacidade</h1>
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
