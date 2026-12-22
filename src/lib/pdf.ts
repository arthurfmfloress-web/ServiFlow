import "server-only";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { brl, dateBR } from "@/lib/format";
import { QUOTE_STATUS_LABEL, type Client, type Quote, type Tenant } from "@/lib/types";

const ink = rgb(0.043, 0.106, 0.2);
const brand = rgb(0.145, 0.388, 0.922);
const muted = rgb(0.392, 0.455, 0.541);
const line = rgb(0.89, 0.91, 0.945);

export async function buildQuotePdf(input: {
  tenant: Tenant;
  client: Client;
  quote: Quote;
  ownerName: string;
}): Promise<Uint8Array> {
  const { tenant, client, quote, ownerName } = input;
  const doc = await PDFDocument.create();
  doc.setTitle(`Orçamento ${quote.number}`);
  doc.setAuthor(tenant.name);

  const page = doc.addPage([595, 842]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const margin = 48;
  const width = 595 - margin * 2;

  page.drawRectangle({ x: 0, y: 762, width: 595, height: 80, color: ink });
  page.drawText("ServiFlow", {
    x: margin,
    y: 806,
    size: 20,
    font: bold,
    color: rgb(1, 1, 1),
  });

  // Company logo uploaded in Configurações (stored as a data URL).
  try {
    const logo = tenant.logo_url ?? "";
    const match = /^data:image\/(png|jpeg|jpg);base64,(.+)$/.exec(logo);
    if (match) {
      const bytes = Buffer.from(match[2], "base64");
      const image = match[1] === "png" ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
      page.drawImage(image, { x: 595 - margin - 48, y: 786, width: 44, height: 44 });
      page.drawRectangle({
        x: 595 - margin - 48,
        y: 786,
        width: 44,
        height: 44,
        color: rgb(1, 1, 1),
        opacity: 0.92,
      });
      page.drawImage(image, { x: 595 - margin - 47, y: 787, width: 42, height: 42 });
    }
  } catch (error) {
    console.error("[pdf] não foi possível desenhar o logotipo", error);
  }
  page.drawText(tenant.name.slice(0, 60), {
    x: margin,
    y: 786,
    size: 11,
    font,
    color: rgb(0.78, 0.84, 0.94),
  });
  const companyLines = [tenant.phone, tenant.email, tenant.address].filter(Boolean) as string[];
  companyLines.forEach((text, index) => {
    page.drawText(text.slice(0, 70), {
      x: margin,
      y: 772 - index * 11,
      size: 8,
      font,
      color: rgb(0.65, 0.73, 0.86),
    });
  });
  page.drawText(`Orçamento ${quote.number}`, {
    x: 340,
    y: 820,
    size: 13,
    font: bold,
    color: rgb(1, 1, 1),
  });

  let y = 720;
  page.drawText("CLIENTE", { x: margin, y, size: 8, font: bold, color: muted });
  y -= 16;
  page.drawText(client.name.slice(0, 60), { x: margin, y, size: 12, font: bold, color: ink });
  y -= 14;
  const clientLines = [client.phone, client.email, client.address, client.document].filter(Boolean) as string[];
  clientLines.forEach((text) => {
    page.drawText(text.slice(0, 80), { x: margin, y, size: 9, font, color: muted });
    y -= 12;
  });

  page.drawText(`Emitido em ${dateBR(quote.created_at)}`, {
    x: 330,
    y: 704,
    size: 9,
    font,
    color: muted,
  });
  if (quote.valid_until) {
    page.drawText(`Válido até ${dateBR(quote.valid_until)}`, {
      x: 330,
      y: 690,
      size: 9,
      font,
      color: muted,
    });
  }
  page.drawText(`Status: ${QUOTE_STATUS_LABEL[quote.status]}`, {
    x: 330,
    y: 676,
    size: 9,
    font,
    color: brand,
  });

  y -= 18;
  page.drawLine({ start: { x: margin, y }, end: { x: 595 - margin, y }, thickness: 1, color: line });
  y -= 28;

  page.drawText("SERVIÇO", { x: margin, y, size: 8, font: bold, color: muted });
  y -= 15;
  page.drawText(quote.service_name.slice(0, 75), { x: margin, y, size: 11, font: bold, color: ink });
  y -= 18;

  if (quote.description) {
    const words = quote.description.split(/\s+/);
    let current = "";
    const lines: string[] = [];
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (font.widthOfTextAtSize(test, 9) > width - 8) {
        lines.push(current);
        current = word;
      } else {
        current = test;
      }
    }
    if (current) lines.push(current);
    lines.slice(0, 18).forEach((text) => {
      page.drawText(text, { x: margin, y, size: 9, font, color: muted });
      y -= 12;
    });
    y -= 8;
  }

  y -= 6;
  page.drawRectangle({ x: margin, y: y - 78, width, height: 78, color: rgb(0.965, 0.973, 0.99) });
  let rowY = y - 20;
  const lines2: Array<[string, string, boolean]> = [
    ["Valor do serviço", brl(quote.amount_cents), false],
    ["Desconto", `- ${brl(quote.discount_cents)}`, false],
    ["Valor final", brl(quote.total_cents), true],
  ];
  lines2.forEach(([label, value, strong]) => {
    page.drawText(label, {
      x: margin + 12,
      y: rowY,
      size: strong ? 11 : 10,
      font: strong ? bold : font,
      color: strong ? ink : muted,
    });
    const size = strong ? 12 : 10;
    page.drawText(value, {
      x: 595 - margin - (strong ? bold : font).widthOfTextAtSize(value, size) - 12,
      y: rowY,
      size,
      font: strong ? bold : font,
      color: strong ? brand : ink,
    });
    rowY -= strong ? 22 : 18;
  });

  const footerY = 92;
  page.drawLine({
    start: { x: margin, y: footerY + 34 },
    end: { x: 595 - margin, y: footerY + 34 },
    thickness: 1,
    color: line,
  });
  page.drawText(`Responsável: ${ownerName.slice(0, 60)}`, {
    x: margin,
    y: footerY + 16,
    size: 9,
    font,
    color: muted,
  });
  if (tenant.business_hours) {
    page.drawText(`Atendimento: ${tenant.business_hours.slice(0, 70)}`, {
      x: margin,
      y: footerY + 4,
      size: 9,
      font,
      color: muted,
    });
  }
  page.drawText("Documento gerado pelo ServiFlow", {
    x: margin,
    y: footerY - 16,
    size: 8,
    font,
    color: rgb(0.65, 0.7, 0.78),
  });

  return doc.save();
}
