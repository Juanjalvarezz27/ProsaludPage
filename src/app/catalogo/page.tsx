import { Suspense } from "react";
import type { Metadata } from "next";
import { getHeroCatalogStats } from "@/lib/neon-stats";
import { CatalogWorkspace } from "@/components/catalog/CatalogWorkspace";

export const metadata: Metadata = {
  title: "Catálogo completo | ProSalud Servicios Integrales",
  description:
    "Explora reactivos, pruebas ELISA, pruebas rápidas, equipos e insumos por marca o línea clínica y envía tu cotización por WhatsApp.",
};

export default async function CatalogoPage() {
  const stats = await getHeroCatalogStats();

  return (
    <Suspense
      fallback={
        <div className="relative z-20 flex min-h-screen items-center justify-center bg-[#F3F8F8] text-sm font-semibold text-[#163840]">
          Cargando catálogo...
        </div>
      }
    >
      <CatalogWorkspace stats={stats} />
    </Suspense>
  );
}
