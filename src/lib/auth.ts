import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from "node:crypto";
import { one, rows } from "@/lib/db";
import type { PlanCode, Tenant, User } from "@/lib/types";

const SESSION_COOKIE = "sf_session";
const SESSION_DAYS = 30;

export type SessionUser = User & { tenant: Tenant | null };

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split("$");
  if (parts.length !== 3) return false;
  const [, salt, hash] = parts;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(derived, expected);
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export async function createSession(userId: string): Promise<void> {
  const token = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await rows(
    "insert into sessions (id, user_id, token_hash, expires_at) values ($1,$2,$3,$4)",
    [randomUUID(), userId, sha256(token), expires.toISOString()],
  );
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    await rows("delete from sessions where token_hash = $1", [sha256(token)]);
  }
  jar.delete(SESSION_COOKIE);
}

type SessionRow = User & {
  t_id: string | null;
  t_name: string | null;
  t_slug: string | null;
  t_plan: PlanCode | null;
  t_status: Tenant["subscription_status"] | null;
  t_trial: string | null;
  t_period: string | null;
  t_phone: string | null;
  t_email: string | null;
  t_address: string | null;
  t_logo: string | null;
  t_hours: string | null;
  t_info: string | null;
  t_suspended: string | null;
  t_created: string | null;
};

export const getSession = cache(async (): Promise<SessionUser | null> => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await one<SessionRow>(
    `select u.*, t.id as t_id, t.name as t_name, t.slug as t_slug, t.plan_code as t_plan,
            t.subscription_status as t_status, t.trial_ends_at as t_trial,
            t.current_period_end as t_period, t.phone as t_phone, t.email as t_email,
            t.address as t_address, t.logo_url as t_logo, t.business_hours as t_hours,
            t.business_info as t_info, t.suspended_at as t_suspended, t.created_at as t_created
       from sessions s
       join users u on u.id = s.user_id
       left join tenants t on t.id = u.tenant_id
      where s.token_hash = $1 and s.expires_at > now()`,
    [sha256(token)],
  );
  if (!row) return null;

  return {
    id: row.id,
    tenant_id: row.tenant_id,
    name: row.name,
    email: row.email,
    role: row.role,
    is_platform_admin: row.is_platform_admin,
    created_at: row.created_at,
    last_login_at: row.last_login_at,
    tenant: row.t_id
      ? {
          id: row.t_id,
          name: row.t_name ?? "",
          slug: row.t_slug ?? "",
          plan_code: (row.t_plan ?? "inicial") as PlanCode,
          subscription_status: row.t_status ?? "trialing",
          trial_ends_at: row.t_trial,
          current_period_end: row.t_period,
          phone: row.t_phone,
          email: row.t_email,
          address: row.t_address,
          logo_url: row.t_logo,
          business_hours: row.t_hours,
          business_info: row.t_info,
          suspended_at: row.t_suspended,
          created_at: row.t_created ?? "",
        }
      : null,
  };
});

export async function requireUser(): Promise<SessionUser> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

export type TenantContext = SessionUser & { tenant: Tenant };

export async function requireTenant(): Promise<TenantContext> {
  const session = await requireUser();
  if (!session.tenant) redirect("/admin");
  if (session.tenant.suspended_at) redirect("/suspensa");
  return session as TenantContext;
}

export async function requirePlatformAdmin(): Promise<SessionUser> {
  const session = await requireUser();
  if (!session.is_platform_admin) redirect("/app");
  return session;
}

const ROLE_RANK = { member: 1, admin: 2, owner: 3 } as const;

export function hasRole(user: User, roles: Array<keyof typeof ROLE_RANK>): boolean {
  return roles.includes(user.role);
}

export function requireRole(user: User, roles: Array<keyof typeof ROLE_RANK>): void {
  if (!roles.some((role) => ROLE_RANK[user.role] >= ROLE_RANK[role])) {
    throw new Error("Seu perfil não tem permissão para esta ação.");
  }
}

export async function createPasswordReset(userId: string): Promise<string> {
  const token = randomBytes(32).toString("hex");
  await rows(
    "insert into password_resets (id, user_id, token_hash, expires_at) values ($1,$2,$3,$4)",
    [randomUUID(), userId, sha256(token), new Date(Date.now() + 60 * 60 * 1000).toISOString()],
  );
  return token;
}

export async function consumePasswordReset(
  token: string,
  newPassword: string,
): Promise<boolean> {
  const reset = await one<{ id: string; user_id: string }>(
    `select id, user_id from password_resets
      where token_hash = $1 and used_at is null and expires_at > now()`,
    [sha256(token)],
  );
  if (!reset) return false;
  await rows("update users set password_hash = $1 where id = $2", [
    hashPassword(newPassword),
    reset.user_id,
  ]);
  await rows("update password_resets set used_at = now() where id = $1", [reset.id]);
  await rows("delete from sessions where user_id = $1", [reset.user_id]);
  return true;
}

export { hashPassword as _hashPassword };
