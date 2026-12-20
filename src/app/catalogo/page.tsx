import { Suspense } from "react";
import type { Metadata } from "next";
import { CatalogExperience } from "@/components/catalog/CatalogExperience";

export const metadata: Metadata = {
  title: "Catálogo | ProSalud",
  description:
    "Explora los 13 grupos clínicos y 19 marcas de ProSalud. Agrega productos a tu lista de cotización y envíala por WhatsApp.",
};

function CatalogFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-12 pt-24 sm:px-6 sm:pt-28 lg:px-8">
      <div className="h-8 w-64 animate-pulse rounded-lg bg-slate-200" />
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-44 animate-pulse rounded-2xl bg-white/80" />
        ))}
      </div>
    </div>
  );
}

export default function CatalogoPage() {
  return (
    <Suspense fallback={<CatalogFallback />}>
      <CatalogExperience />
    </Suspense>
  );
}
