import "server-only";

/**
 * Focus NFe client for NFS-e emission.
 *
 * Each company uses its own Focus NFe account token, saved in Configurações.
 * Focus NFe authenticates with HTTP Basic: token as user, empty password.
 * Docs: https://focusnfe.com.br/doc/ (NFS-e v2).
 */

export type FocusStatus = "processando" | "autorizada" | "erro_autorizacao" | "cancelada" | "desconhecido";

export type FocusResponse = {
  ok: boolean;
  status: FocusStatus;
  message?: string;
  number?: string;
  pdfUrl?: string;
  xmlUrl?: string;
  httpStatus: number;
};

function baseUrl(env: string): string {
  return env === "producao" ? "https://api.focusnfe.com.br" : "https://homologacao.focusnfe.com.br";
}

function authHeader(token: string): string {
  return `Basic ${Buffer.from(`${token}:`).toString("base64")}`;
}

function onlyDigits(value: string | null | undefined): string {
  return (value ?? "").replace(/\D/g, "");
}

function parseBody(body: Record<string, unknown>, httpStatus: number, httpOk: boolean): FocusResponse {
  const rawStatus = String(body.status ?? "").toLowerCase();
  const status: FocusStatus =
    rawStatus === "autorizada" || rawStatus === "processando" || rawStatus === "erro_autorizacao" || rawStatus === "cancelada"
      ? rawStatus
      : httpOk
        ? "processando"
        : "desconhecido";
  const errors = body.erros as Array<{ mensagem?: string; codigo?: string }> | undefined;
  const message =
    typeof body.mensagem === "string"
      ? body.mensagem
      : Array.isArray(errors) && errors.length > 0
        ? errors.map((item) => item.mensagem ?? item.codigo ?? "").filter(Boolean).join("; ")
        : undefined;
  const caminhoXml = typeof body.caminho_xml_nota_fiscal === "string" ? body.caminho_xml_nota_fiscal : undefined;
  return {
    ok: httpOk && status !== "erro_autorizacao" && status !== "desconhecido",
    status,
    message,
    number: body.numero != null ? String(body.numero) : undefined,
    pdfUrl: typeof body.url === "string" ? body.url : typeof body.url_danfse === "string" ? body.url_danfse : undefined,
    xmlUrl: typeof body.caminho_xml_nota_fiscal === "string" ? caminhoXml : undefined,
    httpStatus,
  };
}

export type EmitNfseInput = {
  token: string;
  env: string;
  reference: string;
  amountCents: number;
  description: string;
  serviceCode: string;
  municipalityCode: string;
  company: {
    name: string;
    cnpj: string | null;
    municipalRegistration: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
  };
  client: {
    name: string;
    document: string | null;
    email: string | null;
    phone: string | null;
    address: string | null;
  };
};

export async function emitNfse(input: EmitNfseInput): Promise<FocusResponse> {
  const payload = {
    data_emissao: new Date().toISOString(),
    prestador: {
      cnpj: onlyDigits(input.company.cnpj),
      inscricao_municipal: input.company.municipalRegistration || undefined,
      codigo_municipio: onlyDigits(input.municipalityCode),
    },
    tomador: {
      cnpj: onlyDigits(input.client.document) || undefined,
      razao_social: input.client.name,
      email: input.client.email || undefined,
      telefone: onlyDigits(input.client.phone) || undefined,
      endereco: input.client.address || undefined,
    },
    servico: [
      {
        codigo: input.serviceCode,
        discriminacao: input.description,
        valor_servicos: Number((input.amountCents / 100).toFixed(2)),
        codigo_municipio: onlyDigits(input.municipalityCode),
      },
    ],
  };

  let response: Response;
  try {
    response = await fetch(`${baseUrl(input.env)}/v2/nfse?ref=${encodeURIComponent(input.reference)}`, {
      method: "POST",
      headers: {
        Authorization: authHeader(input.token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });
  } catch (error) {
    console.error("[focus] falha de rede ao emitir NFS-e", error);
    return { ok: false, status: "desconhecido", message: "Não foi possível falar com a Focus NFe.", httpStatus: 0 };
  }

  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return parseBody(body, response.status, response.ok);
}

export async function consultNfse(token: string, env: string, reference: string): Promise<FocusResponse> {
  let response: Response;
  try {
    response = await fetch(`${baseUrl(env)}/v2/nfse/${encodeURIComponent(reference)}`, {
      headers: { Authorization: authHeader(token) },
      cache: "no-store",
    });
  } catch (error) {
    console.error("[focus] falha de rede ao consultar NFS-e", error);
    return { ok: false, status: "desconhecido", message: "Não foi possível falar com a Focus NFe.", httpStatus: 0 };
  }
  const body = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  return parseBody(body, response.status, response.ok);
}
