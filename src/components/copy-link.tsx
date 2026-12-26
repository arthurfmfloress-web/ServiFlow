"use client";

import { useState } from "react";
import { Icon } from "@/components/ui";

export function CopyLink({ link, label = "Copiar link" }: { link: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // Older browsers without the Clipboard API.
      const input = document.createElement("input");
      input.value = link;
      input.setAttribute("readonly", "");
      input.style.position = "fixed";
      input.style.opacity = "0";
      document.body.appendChild(input);
      input.select();
      document.execCommand("copy");
      document.body.removeChild(input);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-4 text-sm font-semibold text-ink transition hover:bg-white/90 active:translate-y-px"
      aria-live="polite"
    >
      <Icon name={copied ? "check" : "copy"} className="h-4 w-4" />
      {copied ? "Link copiado" : label}
    </button>
  );
}
