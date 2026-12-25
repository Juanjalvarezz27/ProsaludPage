import type { Metadata } from "next";
import { preload } from "react-dom";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { ConditionalFooter } from "@/components/layout/ConditionalFooter";
import { VialStageHost } from "@/components/vial/VialStageClient";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL ??
  process.env.URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : "http://localhost:3000");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  verification: {
    google: "gK4FXSiJXD-yPihIRwJ774Ju0a91mdNZKNL480BO6Oo",
  },
  title: "ProSalud Servicios Integrales | Todo para tu laboratorio clínico",
  description:
    "Reactivos, pruebas rápidas y ELISA, equipos, instrumental y material descartable en Valera, Trujillo. Arma tu lista y pide tu cotización por WhatsApp.",
  openGraph: {
    type: "website",
    locale: "es_VE",
    url: "/",
    siteName: "ProSalud Servicios Integrales",
    title: "ProSalud Servicios Integrales | Todo para tu laboratorio clínico",
    description:
      "Reactivos, pruebas rápidas y ELISA, equipos, instrumental y material descartable en Valera, Trujillo. Arma tu lista y cotiza por WhatsApp.",
    images: [
      {
        url: "/vial-fallback.png",
        alt: "ProSalud Servicios Integrales — Insumos y reactivos clínicos",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "ProSalud Servicios Integrales | Todo para tu laboratorio clínico",
    description:
      "Reactivos, pruebas rápidas y ELISA, equipos e insumos clínicos en Valera, Trujillo.",
    images: ["/vial-fallback.png"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  preload("/vial_prosalud_opt.glb", { as: "fetch", crossOrigin: "anonymous" });

  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F7FBFC] text-[#0F2429] selection:bg-[#35A7B4]/20 selection:text-[#0F2429]">
        {/* Fondo atmosférico clínico sutil */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_70%_50%_at_80%_10%,rgba(53,167,180,0.12),transparent_65%),radial-gradient(ellipse_60%_45%_at_15%_75%,rgba(133,175,61,0.09),transparent_65%)]"
        />

        {/* Escenario 3D del vial persistente en toda la navegación */}
        <VialStageHost />

        <SiteHeader />

        <main className="flex-1">{children}</main>

        <ConditionalFooter>
          <SiteFooter />
        </ConditionalFooter>
      </body>
    </html>
  );
}
