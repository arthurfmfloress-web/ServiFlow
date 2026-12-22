import type { Metadata } from "next";
import Link from "next/link";
import { Badge, ButtonLink, Card, Icon } from "@/components/ui";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sobre o ServiFlow — Gestão para empresas de serviços",
  description:
    "Conheça o ServiFlow: um sistema brasileiro para prestadores de serviços organizarem clientes, orçamentos, agenda, finanças, estoque e NFS-e.",
};

const PRINCIPLES = [
  {
    icon: "shield",
    title: "Os seus dados são seus",
    text: "Cada empresa tem um espaço isolado no banco. Ninguém de outra empresa vê os seus clientes, valores ou agendamentos.",
  },
  {
    icon: "check",
    title: "Nada de números de exemplo",
    text: "Os indicadores, relatórios e gráficos usam somente o que a sua empresa registrou. Sem dados inventados.",
  },
  {
    icon: "finance",
    title: "Receita só quando o dinheiro entra",
    text: "Orçamento aprovado não é faturamento. O ServiFlow só conta a receita quando o pagamento é confirmado.",
  },
  {
    icon: "whatsapp",
    title: "Feito para o dia a dia em campo",
    text: "Funciona no celular, pode ser instalado como aplicativo e sincroniza a agenda com Google Calendar e Outlook.",
  },
];

export default function SobrePage() {
  return (
    <>
      <section className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
        <Badge tone="brand">Sobre o ServiFlow</Badge>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Gestão simples para quem vive de prestar serviços
        </h1>
        <p className="mt-4 max-w-2xl text-[1.05rem] leading-relaxed text-muted">
          O ServiFlow nasceu de uma cena comum no Brasil: empresas de ar-condicionado, elétrica,
          hidráulica, limpeza e manutenção com clientes no WhatsApp, orçamentos em cadernos e
          planilhas espalhadas. O resultado é retrabalho, cobrança esquecida e falta de visão do
          próprio negócio.
        </p>
        <p className="mt-4 max-w-2xl leading-relaxed text-muted">
          Reunimos o ciclo completo do atendimento em um só lugar: cadastro de clientes,
          orçamentos em PDF, agenda sem conflitos, serviços com histórico, financeiro,
          relatórios, estoque de materiais, contratos recorrentes e emissão de NFS-e.
        </p>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {PRINCIPLES.map((item) => (
            <Card key={item.title} className="p-5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-soft text-brand">
                <Icon name={item.icon} />
              </span>
              <h2 className="mt-3 text-[0.95rem] font-semibold text-ink">{item.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">{item.text}</p>
            </Card>
          ))}
        </div>

        <Card className="mt-10 p-6">
          <h2 className="text-lg font-semibold text-ink">Transparência</h2>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-muted">
            <li>• O teste de 14 dias não pede cartão de crédito.</li>
            <li>• A assinatura é mensal e pode ser cancelada quando o cliente quiser.</li>
            <li>• O pagamento é processado pelo Asaas. O ServiFlow não guarda dados de cartão.</li>
            <li>• A NFS-e é emitida pela conta Focus NFe da própria empresa, com os dados fiscais dela.</li>
            <li>
              • Dúvidas e solicitações:{" "}
              <a href={`mailto:${CONTACT_EMAIL}`} className="text-brand hover:underline">
                {CONTACT_EMAIL}
              </a>{" "}
              ou{" "}
              <Link href="/contato" className="text-brand hover:underline">
                formulário de contato
              </Link>
              .
            </li>
          </ul>
        </Card>

        <div className="mt-10 flex flex-wrap gap-3">
          <ButtonLink href="/cadastro">Começar teste de 14 dias</ButtonLink>
          <ButtonLink href="/planos" variant="outline">
            Ver planos e preços
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
