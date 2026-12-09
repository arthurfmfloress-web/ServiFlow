"use client";

import { useEffect } from "react";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const databaseIssue = /pglite|database|conex/i.test(error.message);

  return (
    <div className="grid min-h-[60vh] place-items-center px-4">
      <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 text-center shadow-soft">
        <h1 className="text-lg font-semibold text-ink">Algo deu errado</h1>
        <p className="mt-2 text-sm text-muted">
          A ação não foi concluída. Tente novamente. Se o problema continuar, fale com o suporte.
        </p>
        {databaseIssue ? (
          <p className="mt-3 rounded-xl bg-warning-soft px-3 py-2 text-left text-xs text-warning">
            O banco local não abriu. Pare o servidor e rode de novo. Não abra o banco com outro
            programa enquanto o servidor estiver ligado.
          </p>
        ) : null}
        {error.digest ? (
          <p className="mt-3 text-[0.7rem] text-muted">Código do erro: {error.digest}</p>
        ) : null}
        <div className="mt-5 flex justify-center gap-2">
          <button
            type="button"
            onClick={reset}
            className="rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-dark"
          >
            Tentar de novo
          </button>
          <a
            href="/app"
            className="rounded-xl border border-line px-4 py-2.5 text-sm text-ink hover:bg-canvas"
          >
            Ir para o painel
          </a>
        </div>
      </div>
    </div>
  );
}
