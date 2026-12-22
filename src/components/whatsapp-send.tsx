"use client";

import { useState } from "react";
import { Icon } from "@/components/ui";

/** Sends the prepared message through the official WhatsApp Business Cloud API. */
export function WhatsAppSend({
  phone,
  message,
  apiEnabled,
}: {
  phone: string | null;
  message: string;
  apiEnabled: boolean;
}) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  if (!apiEnabled) return null;

  async function send() {
    setState("sending");
    setError("");
    try {
      const response = await fetch("/api/whatsapp/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, message }),
      });
      const body = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!response.ok || !body.ok) {
        setError(body.error ?? "Não foi possível enviar a mensagem.");
        setState("error");
        return;
      }
      setState("sent");
    } catch {
      setError("Não foi possível falar com o servidor.");
      setState("error");
    }
  }

  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={send}
        disabled={state === "sending" || state === "sent" || !phone}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand px-3 text-sm font-medium text-white transition hover:bg-brand-dark disabled:opacity-60"
      >
        <Icon name="whatsapp" className="h-4 w-4" />
        {state === "sending" ? "Enviando..." : state === "sent" ? "Mensagem enviada" : "Enviar pelo WhatsApp Business"}
      </button>
      {state === "sent" ? (
        <p className="mt-1.5 text-xs text-success">A API do WhatsApp aceitou a mensagem.</p>
      ) : null}
      {state === "error" ? <p className="mt-1.5 text-xs text-danger">{error}</p> : null}
      <p className="mt-1.5 text-[0.7rem] text-muted">
        Envio oficial pela API do WhatsApp. O cliente precisa ter iniciado a conversa nas últimas 24 horas.
        Fora desse prazo, use o link wa.me.
      </p>
    </div>
  );
}
