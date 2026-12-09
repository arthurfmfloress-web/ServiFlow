import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ServiFlow — Gestão inteligente de serviços",
  description:
    "Plataforma de gestão para empresas prestadoras de serviços: clientes, orçamentos, agenda, financeiro e relatórios em um só lugar.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">{children}</body>
    </html>
  );
}
