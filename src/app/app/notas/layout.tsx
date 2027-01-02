import { requireApp } from "@/lib/access";

export default async function NotasLayout({ children }: { children: React.ReactNode }) {
  await requireApp("notas");
  return <>{children}</>;
}
