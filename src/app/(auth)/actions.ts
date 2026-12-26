"use server";

import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { rows, one } from "@/lib/db";
import { attributeReferral } from "@/lib/referrals";
import {
  createPasswordReset,
  createSession,
  verifyPassword,
  hashPassword,
} from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import {
  firstError,
  formObject,
  loginSchema,
  registerSchema,
  type FormState,
} from "@/lib/validation";

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 40);
}

export async function registerAction(_state: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(formObject(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { company, name, email, password } = parsed.data;

  const existing = await one<{ id: string }>("select id from users where lower(email) = $1", [email]);
  if (existing) return { error: "Este e-mail já está cadastrado. Faça login para continuar." };

  const tenantId = randomUUID();
  const userId = randomUUID();
  const baseSlug = slugify(company) || "empresa";
  const slugTaken = await one("select 1 from tenants where slug = $1", [baseSlug]);
  const slug = slugTaken ? `${baseSlug}-${Date.now().toString(36).slice(-4)}` : baseSlug;

  await rows(
    `insert into tenants (id, name, slug, plan_code, subscription_status, trial_ends_at)
     values ($1,$2,$3,'inicial','trialing', now() + interval '14 days')`,
    [tenantId, company, slug],
  );
  await rows(
    `insert into users (id, tenant_id, name, email, password_hash, role, terms_accepted_at)
     values ($1,$2,$3,$4,$5,'owner', now())`,
    [userId, tenantId, name, email, hashPassword(password)],
  );
  // Referral attribution: hidden field from /cadastro?ref=CODE or the cookie set by /r/CODE.
  const jar = await cookies();
  const refCode = String(formData.get("ref") ?? "").trim() || jar.get("sf_ref")?.value || "";
  let referredBy = false;
  if (refCode) {
    referredBy = await attributeReferral(tenantId, refCode).catch(() => false);
    jar.delete("sf_ref");
  }

  await logActivity({
    tenantId,
    userId,
    action: "criou",
    entity: "empresa",
    entityId: tenantId,
    detail: referredBy
      ? `Empresa ${company} criada com período de teste de 14 dias (indicada por divulgação).`
      : `Empresa ${company} criada com período de teste de 14 dias.`,
  });
  await createSession(userId);
  redirect("/app");
}

export async function loginAction(_state: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(formObject(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const { email, password } = parsed.data;

  const user = await one<{ id: string; password_hash: string; is_platform_admin: boolean }>(
    "select id, password_hash, is_platform_admin from users where lower(email) = $1",
    [email],
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    return { error: "E-mail ou senha incorretos." };
  }

  await rows("update users set last_login_at = now() where id = $1", [user.id]);
  await createSession(user.id);
  redirect(user.is_platform_admin ? "/admin" : "/app");
}

export async function logoutAction(): Promise<void> {
  const { destroySession } = await import("@/lib/auth");
  await destroySession();
  redirect("/login");
}

export async function requestResetAction(
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!email.includes("@")) return { error: "Informe um e-mail válido." };

  const user = await one<{ id: string }>("select id from users where lower(email) = $1", [email]);
  const neutral =
    "Se este e-mail estiver cadastrado, geramos um link de redefinição válido por 1 hora.";

  if (!user) return { success: neutral };

  const token = await createPasswordReset(user.id);
  const link = `/redefinir-senha/${token}`;

  // There is no e-mail provider yet, so the link is written to the server log.
  // On Vercel the link appears in the function logs (Deployments > Logs).
  console.info(`[ServiFlow] Link de redefinição para ${email}: ${link}`);

  if (process.env.NODE_ENV !== "production") {
    return { success: `${neutral} Modo local: link ${link}` };
  }
  return { success: neutral };
}

export async function resetPasswordAction(
  token: string,
  _state: FormState,
  formData: FormData,
): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");
  if (password.length < 8) return { error: "A senha precisa ter ao menos 8 caracteres." };
  if (password !== confirm) return { error: "As senhas não conferem." };

  const { consumePasswordReset } = await import("@/lib/auth");
  const ok = await consumePasswordReset(token, password);
  if (!ok) return { error: "Este link é inválido ou expirou. Solicite um novo." };
  redirect("/login?redefinida=1");
}
