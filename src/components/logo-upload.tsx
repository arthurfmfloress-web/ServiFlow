"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui";

const MAX_OUTPUT = 420;

function resizeToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Não foi possível ler a imagem."));
    reader.onload = () => {
      const image = new Image();
      image.onerror = () => reject(new Error("O arquivo não é uma imagem válida."));
      image.onload = () => {
        const scale = Math.min(1, MAX_OUTPUT / Math.max(image.width, image.height));
        const width = Math.max(1, Math.round(image.width * scale));
        const height = Math.max(1, Math.round(image.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext("2d");
        if (!context) {
          reject(new Error("Seu navegador não permitiu processar a imagem."));
          return;
        }
        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, width, height);
        context.drawImage(image, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      image.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/** Logo upload: resizes the image in the browser and submits it as a data URL. */
export function LogoUpload({
  initial,
  disabled,
}: {
  initial?: string | null;
  disabled?: boolean;
}) {
  const [value, setValue] = useState(initial ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const preview = value && value.startsWith("data:") ? value : value && value.startsWith("http") ? value : "";

  async function onPick(file: File | null) {
    setError(null);
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Escolha um arquivo de imagem (PNG, JPG ou WebP).");
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      setError("A imagem passa de 8 MB. Escolha uma imagem menor.");
      return;
    }
    setBusy(true);
    try {
      const dataUrl = await resizeToDataUrl(file);
      if (dataUrl.length > 850000) {
        setError("A imagem ficou muito grande depois de otimizar. Tente outra imagem.");
        return;
      }
      setValue(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Não foi possível carregar a imagem.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <input type="hidden" name="logo_url" value={value} />
      <div className="flex flex-wrap items-center gap-4">
        <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-canvas">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Logotipo da empresa" className="h-full w-full object-contain" />
          ) : (
            <Icon name="building" className="h-7 w-7 text-muted" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              disabled={disabled || busy}
              onChange={(event) => {
                void onPick(event.target.files?.[0] ?? null);
                event.target.value = "";
              }}
            />
            <button
              type="button"
              disabled={disabled || busy}
              onClick={() => inputRef.current?.click()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-surface px-3 text-sm text-ink transition hover:bg-canvas disabled:opacity-60"
            >
              <Icon name="download" className="h-4 w-4 rotate-180" />
              {busy ? "Otimizando..." : value ? "Trocar imagem" : "Enviar imagem"}
            </button>
            {value ? (
              <button
                type="button"
                disabled={disabled || busy}
                onClick={() => setValue("")}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm text-muted transition hover:bg-canvas hover:text-danger disabled:opacity-60"
              >
                Remover
              </button>
            ) : null}
          </div>
          <p className="mt-1.5 text-xs text-muted">
            PNG, JPG ou WebP. A imagem é reduzida para até {MAX_OUTPUT}px e aparece no painel e nos PDFs.
          </p>
          {error ? <p className="mt-1 text-xs text-danger">{error}</p> : null}
        </div>
      </div>
    </div>
  );
}
