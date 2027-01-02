import { requireApp } from "@/lib/access";

export default async function MateriaisLayout({ children }: { children: React.ReactNode }) {
  await requireApp("materiais");
  return <>{children}</>;
}
