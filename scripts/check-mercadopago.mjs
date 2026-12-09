#!/usr/bin/env node
/**
 * Confere o Access Token do Mercado Pago antes de colocar em produção.
 *
 * Uso:
 *   MERCADOPAGO_ACCESS_TOKEN="APP_USR-..." node scripts/check-mercadopago.mjs
 *
 * Mostra a conta dona do token, o ambiente (teste ou produção) e se a conta
 * pode receber pagamentos.
 */

const token = (process.env.MERCADOPAGO_ACCESS_TOKEN ?? "").trim();

if (!token) {
  console.error("Defina MERCADOPAGO_ACCESS_TOKEN antes de rodar o script.");
  console.error('Exemplo: MERCADOPAGO_ACCESS_TOKEN="APP_USR-..." node scripts/check-mercadopago.mjs');
  process.exit(1);
}

const environment = token.startsWith("TEST-")
  ? "teste (não move dinheiro real)"
  : token.startsWith("APP_USR-")
    ? "produção"
    : "desconhecido";

console.log(`Formato do token: ${environment}`);

const response = await fetch("https://api.mercadopago.com/users/me", {
  headers: { Authorization: `Bearer ${token}` },
});

const text = await response.text();

if (!response.ok) {
  console.error(`O Mercado Pago recusou o token (HTTP ${response.status}).`);
  console.error(text.slice(0, 400));
  console.error("\nConfira se copiou o Access Token inteiro e do ambiente certo (Teste ou Produção).");
  process.exit(1);
}

const me = JSON.parse(text);
console.log("Token válido.");
console.log(`Conta: ${me.nickname ?? "-"} (id ${me.id ?? "-"})`);
console.log(`E-mail: ${me.email ?? "-"}`);
console.log(`País: ${me.site_id ?? "-"}`);
console.log(`Tipo de conta: ${me.tags?.includes("business") ? "empresa" : "pessoa física"}`);
console.log(`Status: ${me.status?.site_status ?? "-"}`);

if (environment.startsWith("teste")) {
  console.log("\nEste token é de teste. Para cobrar de verdade, ative o ambiente de produção e use o token APP_USR.");
}
