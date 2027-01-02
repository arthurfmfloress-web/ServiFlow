import { requireApp } from "@/lib/access";

export default async function ConfiguracoesLayout({ children }: { children: React.ReactNode }) {
  await requireApp("configuracoes");
  return <>{children}</>;
}
