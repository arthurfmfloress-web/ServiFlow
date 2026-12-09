"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="pt-BR">
      <body style={{ margin: 0, background: "#f5f7fb", fontFamily: "system-ui, sans-serif" }}>
        <div
          style={{
            display: "grid",
            minHeight: "100vh",
            placeItems: "center",
            padding: 16,
            color: "#0b1b33",
          }}
        >
          <div
            style={{
              maxWidth: 420,
              background: "#fff",
              border: "1px solid #e3e8f1",
              borderRadius: 16,
              padding: 24,
              textAlign: "center",
            }}
          >
            <h1 style={{ fontSize: 18, margin: 0 }}>ServiFlow indisponível</h1>
            <p style={{ fontSize: 14, color: "#64748b", marginTop: 8 }}>
              Não foi possível carregar o sistema. Tente novamente em alguns instantes.
            </p>
            {error.digest ? (
              <p style={{ fontSize: 11, color: "#64748b", marginTop: 8 }}>
                Código do erro: {error.digest}
              </p>
            ) : null}
            <button
              type="button"
              onClick={reset}
              style={{
                marginTop: 16,
                background: "#2563eb",
                color: "#fff",
                border: 0,
                borderRadius: 12,
                padding: "10px 18px",
                fontSize: 14,
                cursor: "pointer",
              }}
            >
              Tentar de novo
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
