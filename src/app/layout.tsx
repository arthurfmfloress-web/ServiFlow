import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PwaRegister } from "@/components/pwa";
import { SITE_NAME, SITE_URL } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "ServiFlow — Gestão inteligente de serviços",
    template: "%s",
  },
  description:
    "Plataforma de gestão para empresas prestadoras de serviços: clientes, orçamentos, agenda, financeiro, estoque, contratos, NFS-e e relatórios em um só lugar.",
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: SITE_NAME,
    title: "ServiFlow — Gestão inteligente de serviços",
    description:
      "Organize clientes, orçamentos, agenda, serviços e finanças em um só fluxo. Teste de 14 dias.",
    url: SITE_URL,
  },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#2563eb",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className="antialiased">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
