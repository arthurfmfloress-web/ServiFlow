import { requireApp } from "@/lib/access";

export default async function ContratosLayout({ children }: { children: React.ReactNode }) {
  await requireApp("contratos");
  return <>{children}</>;
}
