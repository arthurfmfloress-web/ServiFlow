#!/usr/bin/env node
/**
 * Confere a chave de API do Asaas antes de colocar em produção.
 *
 * Uso:
 *   ASAAS_API_KEY="$aact_..." node scripts/check-asaas.mjs
 *   ASAAS_API_KEY="$aact_..." ASAAS_API_URL="https://api-sandbox.asaas.com/v3" node scripts/check-asaas.mjs
 *
 * Mostra o saldo e a conta. A chave de produção começa com "$aact_".
 */

const key = (process.env.ASAAS_API_KEY ?? "").trim();
const base = (process.env.ASAAS_API_URL ?? "https://api.asaas.com/v3").trim().replace(/\/+$/, "");

if (!key) {
  console.error("Defina ASAAS_API_KEY antes de rodar o script.");
  console.error('Exemplo: ASAAS_API_KEY="$aact_..." node scripts/check-asaas.mjs');
  process.exit(1);
}

console.log(`URL da API: ${base}`);
if (base.includes("sandbox")) {
  console.log("Ambiente: sandbox (não move dinheiro real)");
} else {
  console.log("Ambiente: produção");
}

const response = await fetch(`${base}/finance/balance`, {
  headers: { access_token: key, "User-Agent": "ServiFlow" },
});

const text = await response.text();

if (!response.ok) {
  console.error(`O Asaas recusou a chave (HTTP ${response.status}).`);
  console.error(text.slice(0, 400));
  console.error("\nConfira se copiou a chave inteira e do ambiente certo (sandbox ou produção).");
  process.exit(1);
}

let data = {};
try {
  data = JSON.parse(text);
} catch {
  // Resposta sem JSON: a chave funcionou mesmo assim.
}

console.log("Chave válida.");
if (typeof data.balance === "number") {
  console.log(`Saldo: R$ ${data.balance.toFixed(2)}`);
}
