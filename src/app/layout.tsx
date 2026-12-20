import type { Metadata } from "next";
import { preload } from "react-dom";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { VialStageHost } from "@/components/vial/VialStageClient";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ProSalud | Insumos y Reactivos de Laboratorio Clínico",
  description:
    "Servicios integrales de laboratorio: más de 1.250 productos en 13 grupos clínicos y 19 marcas internacionales. Arma tu lista y cotiza por WhatsApp.",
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

        <main className="relative z-20 flex-1 pt-20 sm:pt-24">{children}</main>

        <footer className="relative z-20 border-t border-teal-950/10 bg-white/85 backdrop-blur-sm">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
            <p className="font-medium text-slate-700">
              ProSalud — Servicios Integrales de Laboratorio
            </p>
            <p>13 grupos clínicos · 19 marcas · Cotización directa por WhatsApp</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
