export const SITE_NAME = "ServiFlow";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://servi-flow-tan.vercel.app")
).replace(/\/$/, "");

/** Public contact address shown on the site. Set NEXT_PUBLIC_CONTACT_EMAIL to change it. */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "contato@serviflow.com.br";

export const LEGAL_UPDATED_AT = "22 de dezembro de 2026";
