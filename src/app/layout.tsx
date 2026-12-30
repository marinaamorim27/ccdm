import type { Metadata } from "next";
import { fontVariables } from "./fontes";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "CCDM — Centro Cultural e Desportivo de Macieira",
    template: "%s · CCDM",
  },
  description:
    "Centro Cultural e Desportivo de Macieira, associação de Macieira da Maia dedicada ao desporto, à cultura e à comunidade.",
  openGraph: {
    siteName: "Centro Cultural e Desportivo de Macieira",
    locale: "pt_PT",
    type: "website",
    images: [{ url: "/apple-icon.png" }],
  },
  twitter: { card: "summary", images: ["/apple-icon.png"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT" className={`h-full antialiased ${fontVariables}`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
