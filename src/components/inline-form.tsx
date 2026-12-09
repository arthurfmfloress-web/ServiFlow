"use client";

import { useFormStatus } from "react-dom";
import { Icon, cn } from "@/components/ui";

type Variant = "primary" | "secondary" | "outline" | "ghost" | "danger";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-brand text-white hover:bg-brand-dark",
  secondary: "bg-ink text-white hover:bg-ink-soft",
  outline: "border border-line bg-surface text-ink hover:bg-canvas",
  ghost: "text-muted hover:bg-canvas hover:text-ink",
  danger: "border border-danger/25 bg-danger-soft text-danger hover:bg-danger hover:text-white",
};

function Inner({
  label,
  icon,
  variant,
  size,
  className,
}: {
  label: string;
  icon?: string;
  variant: Variant;
  size: "sm" | "md";
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-xl font-medium transition disabled:opacity-60",
        size === "sm" ? "h-8 px-2.5 text-xs" : "h-10 px-3.5 text-sm",
        VARIANTS[variant],
        className,
      )}
    >
      {icon ? <Icon name={icon} className="h-3.5 w-3.5" /> : null}
      {pending ? "..." : label}
    </button>
  );
}

export function InlineForm({
  action,
  label,
  fields,
  icon,
  variant = "outline",
  size = "sm",
  confirm,
  className,
}: {
  action: (formData: FormData) => Promise<void>;
  label: string;
  fields?: Record<string, string>;
  icon?: string;
  variant?: Variant;
  size?: "sm" | "md";
  confirm?: string;
  className?: string;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
      className={className ? `inline-flex ${className}` : "inline-flex"}
    >
      {Object.entries(fields ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <Inner label={label} icon={icon} variant={variant} size={size} />
    </form>
  );
}
