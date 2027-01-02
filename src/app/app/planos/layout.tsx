import { requireApp } from "@/lib/access";

export default async function PlanosLayout({ children }: { children: React.ReactNode }) {
  await requireApp("planos");
  return <>{children}</>;
}
