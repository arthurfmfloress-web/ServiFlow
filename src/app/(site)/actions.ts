"use server";

import { randomUUID } from "node:crypto";
import { rows } from "@/lib/db";
import { contactSchema, firstError, formObject, type FormState } from "@/lib/validation";

export async function contactAction(_state: FormState, formData: FormData): Promise<FormState> {
  // Honeypot field: people never see it, bots fill it.
  if (String(formData.get("website") ?? "").trim()) {
    return { success: "Mensagem recebida." };
  }
  const parsed = contactSchema.safeParse(formObject(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const data = parsed.data;

  await rows(
    "insert into contact_messages (id, name, email, company, message) values ($1,$2,$3,$4,$5)",
    [randomUUID(), data.name, data.email, data.company || null, data.message],
  );
  return { success: "Mensagem recebida. Vamos responder no e-mail informado." };
}
