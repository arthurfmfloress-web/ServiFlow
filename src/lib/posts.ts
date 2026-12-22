export type Post = {
  slug: string;
  title: string;
  description: string;
  date: string;
  dateLabel: string;
  readingMinutes: number;
  tag: string;
  paragraphs: string[];
};

export const POSTS: Post[] = [
  {
    slug: "precificar-servicos-manutencao",
    title: "Como precificar serviços de manutenção sem perder margem",
    description:
      "Um método simples para montar o preço de um atendimento: custos diretos, deslocamento, tempo e margem.",
    date: "2026-11-18",
    dateLabel: "18 de novembro de 2026",
    readingMinutes: 4,
    tag: "Gestão",
    paragraphs: [
      "Muitos prestadores de serviço fecham o preço olhando apenas o valor da peça e o tempo na casa do cliente. O resultado aparece no fim do mês: o faturamento é bom, mas o lucro é pequeno.",
      "Comece somando os custos diretos: material usado, gás, peças de reposição e consumo do veículo. Depois some o custo do seu tempo. Uma hora de trabalho precisa pagar o seu sustento, os impostos e o crescimento da empresa.",
      "Inclua o deslocamento de ida e volta. Muitos orçamentos esquecem esse item, que em cidades grandes pode representar uma hora do dia.",
      "Por último, defina a margem. Em serviços, margens entre 20% e 40% sobre o custo total costumam ser necessárias para cobrir imprevistos e garantir reinvestimento.",
      "No ServiFlow, registre o valor do serviço no orçamento e os custos no Financeiro. O relatório de lucro por período mostra a diferença real entre o que entrou e o que saiu.",
    ],
  },
  {
    slug: "orcamento-aprovado-proximos-passos",
    title: "Orçamento aprovado: os próximos passos para não perder dinheiro",
    description:
      "Depois do sim do cliente, organize serviço, agenda e conta a receber para não esquecer de cobrar.",
    date: "2026-12-02",
    dateLabel: "2 de dezembro de 2026",
    readingMinutes: 3,
    tag: "Processo",
    paragraphs: [
      "O cliente aprovou o orçamento. A partir daqui, o maior risco é a informação se perder entre o WhatsApp, o caderno e a memória.",
      "Primeiro passo: transformar a aprovação em um serviço com status e responsável. Assim toda a equipe sabe o que está em andamento.",
      "Segundo passo: agendar a visita com data, horário e endereço. Um bom sistema bloqueia conflitos de horário e mostra a agenda do dia.",
      "Terceiro passo: criar a conta a receber. A receita só deve entrar no faturamento quando o pagamento for confirmado, e não na aprovação.",
      "No ServiFlow, aprovar um orçamento já cria o serviço e a conta a receber pendente. Ao concluir o serviço, basta marcar o pagamento no Financeiro.",
    ],
  },
  {
    slug: "contratos-recorrentes-receita-mensal",
    title: "Contratos recorrentes: como garantir receita todo mês",
    description:
      "Manutenções periódicas geram previsibilidade. Veja como organizar contratos e cobranças sem planilha.",
    date: "2026-12-10",
    dateLabel: "10 de dezembro de 2026",
    readingMinutes: 4,
    tag: "Receita",
    paragraphs: [
      "Quem vende apenas serviços avulsos vive de meses bons e meses ruins. Contratos de manutenção mensal, limpeza periódica ou revisão trimestral mudam essa realidade: o caixa fica previsível.",
      "Comece pelos clientes atuais. Ofereça um plano com visitas programadas e desconto pequeno em relação ao avulso. A maioria aceita quando entende que evita paradas e emergências.",
      "Defina no contrato: o que está incluído, a frequência, o valor, a data da primeira cobrança e o que gera cobrança extra.",
      "No ServiFlow, cadastre o contrato em Contratos, com frequência e próxima cobrança. O botão Gerar cobrança cria a conta a receber no Financeiro e já calcula a próxima data.",
      "Acompanhe a receita recorrente mensal no topo da página. Ela mostra quanto entra por mês mesmo que nenhum serviço novo seja vendido.",
    ],
  },
  {
    slug: "nfse-para-prestadores-de-servico",
    title: "NFS-e para prestadores de serviço: guia rápido",
    description:
      "O que separar antes de emitir, por que emitir e como funciona a integração com a Focus NFe.",
    date: "2026-12-15",
    dateLabel: "15 de dezembro de 2026",
    readingMinutes: 4,
    tag: "Fiscal",
    paragraphs: [
      "A Nota Fiscal de Serviços Eletrônica (NFS-e) registra a prestação do serviço e é exigida por muitos clientes, principalmente empresas.",
      "Antes de começar, tenha em mãos: CNPJ ativo, inscrição municipal, código IBGE do município, código do serviço (da lista da prefeitura) e o regime de tributação. Confirme com o seu contador a alíquota e as obrigações do seu município.",
      "O ServiFlow emite NFS-e por meio de uma conta Focus NFe da sua empresa. Cole o token na página Notas fiscais, preencha os dados fiscais e use o ambiente de homologação para testes antes de emitir valendo.",
      "A nota precisa dos dados do tomador (cliente): nome, documento, e-mail e endereço. Mantenha o cadastro de clientes completo para evitar rejeições.",
      "Depois do envio, a prefeitura processa a nota. Use Atualizar status para ver o número, baixar o PDF e guardar o XML para contabilidade.",
    ],
  },
  {
    slug: "celular-no-atendimento-em-campo",
    title: "Como usar o celular para trabalhar melhor em campo",
    description:
      "O técnico na rua precisa de poucos toques: agenda, endereço, WhatsApp e status do serviço.",
    date: "2026-12-19",
    dateLabel: "19 de dezembro de 2026",
    readingMinutes: 3,
    tag: "Operação",
    paragraphs: [
      "Quem trabalha em campo não quer abrir planilha no celular. Quer saber o próximo cliente, o endereço e o histórico do equipamento.",
      "O ServiFlow pode ser instalado como aplicativo no celular (PWA): abra o site no Chrome ou Safari e escolha Adicionar à tela inicial ou Instalar aplicativo. Ele abre em tela cheia, com ícone próprio.",
      "No celular, a barra inferior leva direto a Dashboard, Orçamentos, Agenda e Serviços. O restante fica no botão Menu.",
      "Antes de sair, abra o agendamento do dia: endereço, cliente e botão de WhatsApp estão na mesma tela. Ao concluir, mude o status pelo próprio celular.",
      "Para levar a agenda para o Google Calendar ou Outlook, copie o link ICS em Configurações e faça a assinatura no seu calendário.",
    ],
  },
];

export function findPost(slug: string): Post | undefined {
  return POSTS.find((post) => post.slug === slug);
}
