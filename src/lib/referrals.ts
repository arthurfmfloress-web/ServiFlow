import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { one, rows } from "@/lib/db";

/** Percent of the monthly subscription paid to the person who made the referral. */
export const REFERRAL_PERCENT = 15;

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const CODE_LENGTH = 8;

export function normalizeReferralCode(value: string): string {
  return value.trim().toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16);
}

function generateReferralCode(): string {
  const bytes = randomBytes(CODE_LENGTH);
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    code += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return code;
}

/** Returns the company referral code, creating one the first time it is needed. */
export async function ensureReferralCode(tenantId: string): Promise<string> {
  const current = await one<{ referral_code: string | null }>(
    "select referral_code from tenants where id = $1",
    [tenantId],
  );
  if (current?.referral_code) return current.referral_code;

  for (let attempt = 0; attempt < 6; attempt += 1) {
    const code = generateReferralCode();
    const taken = await one("select 1 from tenants where referral_code = $1", [code]);
    if (taken) continue;
    await rows(
      "update tenants set referral_code = $1 where id = $2 and referral_code is null",
      [code, tenantId],
    );
    const fresh = await one<{ referral_code: string | null }>(
      "select referral_code from tenants where id = $1",
      [tenantId],
    );
    if (fresh?.referral_code) return fresh.referral_code;
  }

  throw new Error("Não foi possível gerar o código de divulgação.");
}

export async function findReferrerByCode(
  rawCode: string,
): Promise<{ id: string; name: string } | null> {
  const code = normalizeReferralCode(rawCode);
  if (!code) return null;
  return one<{ id: string; name: string }>(
    "select id, name from tenants where upper(referral_code) = $1 and suspended_at is null",
    [code],
  );
}

/** Links a new company to the company that referred it. Returns true when linked. */
export async function attributeReferral(
  referredTenantId: string,
  rawCode: string,
): Promise<boolean> {
  const referrer = await findReferrerByCode(rawCode);
  if (!referrer || referrer.id === referredTenantId) return false;
  const updated = await one<{ id: string }>(
    `update tenants
        set referred_by_tenant_id = $1, referred_at = now()
      where id = $2 and referred_by_tenant_id is null
      returning id`,
    [referrer.id, referredTenantId],
  );
  return Boolean(updated);
}

export async function recordReferralClick(referrerTenantId: string, rawCode: string): Promise<void> {
  await rows(
    "insert into referral_clicks (id, tenant_id, code) values ($1,$2,$3)",
    [randomUUID(), referrerTenantId, normalizeReferralCode(rawCode)],
  );
}

/**
 * Registers a 15% commission for the company that referred `referredTenantId`.
 * `providerRef` is unique, so the same payment is never counted twice.
 */
export async function recordReferralCommission(input: {
  referredTenantId: string;
  planCode: string | null;
  baseCents: number;
  providerRef: string;
}): Promise<void> {
  const tenant = await one<{ referred_by_tenant_id: string | null }>(
    "select referred_by_tenant_id from tenants where id = $1",
    [input.referredTenantId],
  );
  const referrerId = tenant?.referred_by_tenant_id;
  if (!referrerId || referrerId === input.referredTenantId) return;

  const base = Math.max(0, Math.round(input.baseCents));
  const amount = Math.round((base * REFERRAL_PERCENT) / 100);
  if (amount <= 0) return;

  await rows(
    `insert into referral_commissions
       (id, tenant_id, referred_tenant_id, plan_code, base_cents, percent, amount_cents, provider_ref)
     values ($1,$2,$3,$4,$5,$6,$7,$8)
     on conflict (provider_ref) do nothing`,
    [
      randomUUID(),
      referrerId,
      input.referredTenantId,
      input.planCode,
      base,
      REFERRAL_PERCENT,
      amount,
      input.providerRef,
    ],
  );
}

/** Cancels a pending commission when the related payment is refunded. */
export async function cancelReferralCommission(providerRef: string): Promise<void> {
  await rows(
    "update referral_commissions set status = 'cancelado' where provider_ref = $1 and status = 'pendente'",
    [providerRef],
  );
}

export async function planPriceCents(planCode: string | null): Promise<number> {
  if (!planCode) return 0;
  const plan = await one<{ price_cents: number }>(
    "select price_cents from plans where code = $1",
    [planCode],
  );
  return Number(plan?.price_cents ?? 0);
}
