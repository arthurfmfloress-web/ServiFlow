import { requireApp } from "@/lib/access";

export default async function DivulgacaoLayout({ children }: { children: React.ReactNode }) {
  await requireApp("divulgacao");
  return <>{children}</>;
}
