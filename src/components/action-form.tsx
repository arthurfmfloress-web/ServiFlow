"use client";

import { useActionState } from "react";
import type { FormState } from "@/lib/validation";
import { Alert } from "@/components/ui";

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

export function ActionForm({
  action,
  children,
  className,
}: {
  action: Action;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction] = useActionState(action, null);

  return (
    <form action={formAction} className={className} noValidate>
      {state?.error ? (
        <div className="mb-4">
          <Alert tone="danger">{state.error}</Alert>
        </div>
      ) : null}
      {state?.success ? (
        <div className="mb-4">
          <Alert tone="success">{state.success}</Alert>
        </div>
      ) : null}
      {children}
    </form>
  );
}
