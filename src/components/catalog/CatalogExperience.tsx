"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams, type ReadonlyURLSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  Filter,
  MessageCircle,
  Minus,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  BRAND_BY_ID,
  BRANDS,
  CATALOG_PRODUCTS,
  GROUP_BY_ID,
  PRODUCT_GROUPS,
} from "@/data/catalog";
import {
  addQuoteProduct,
  buildWhatsAppQuoteUrl,
  getQuoteStats,
  updateQuoteQuantity,
  useQuoteStore,
} from "@/lib/quote-store";

const QUICK_TYPE_CONFIG: Record<
  string,
  { label: string; groupIds: string[]; keyword?: string }
> = {
  "pruebas-rapidas": {
    label: "Pruebas rápidas",
    groupIds: ["inmunologia", "uroanalisis"],
    keyword: "rápida",
  },
  "pruebas-elisa": {
    label: "Pruebas ELISA",
    groupIds: ["inmunologia", "biologia-molecular"],
  },
  reactivos: {
    label: "Reactivos de laboratorio",
    groupIds: ["quimica-clinica", "hematologia", "coagulacion", "microbiologia", "banco-sangre", "control-calidad"],
  },
  equipos: {
    label: "Equipos",
    groupIds: ["equipos-diagnostico"],
  },
  descartables: {
    label: "Descartables",
    groupIds: ["toma-muestra", "material-vidrio", "bioseguridad", "uroanalisis"],
  },
};

export function CatalogExperience() {
  const searchParams = useSearchParams();
  return <CatalogView key={searchParams.toString()} searchParams={searchParams} />;
}

function CatalogView({ searchParams }: { searchParams: ReadonlyURLSearchParams }) {
  const initialQuery = searchParams.get("q") ?? "";
  const initialGroup = searchParams.get("grupo") ?? "all";
  const initialBrand = searchParams.get("marca") ?? "all";
  const initialQuickType = searchParams.get("tipo") ?? "all";

  const [query, setQuery] = useState(initialQuery);
  const [selectedQuickType, setSelectedQuickType] = useState<string>(
    QUICK_TYPE_CONFIG[initialQuickType] ? initialQuickType : "all"
  );
  const [selectedGroup, setSelectedGroup] = useState<string>(
    GROUP_BY_ID[initialGroup] ? initialGroup : "all"
  );
  const [selectedBrand, setSelectedBrand] = useState<string>(
    BRAND_BY_ID[initialBrand] ? initialBrand : "all"
  );

  const quote = useQuoteStore();
  const stats = getQuoteStats(quote);

  const quantityByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const item of quote.items) {
      map[item.productId] = item.quantity;
    }
    return map;
  }, [quote.items]);

  const filteredProducts = useMemo(() => {
    const term = query.trim().toLowerCase();
    const quickCfg =
      selectedQuickType !== "all" ? QUICK_TYPE_CONFIG[selectedQuickType] : null;

    return CATALOG_PRODUCTS.filter((product) => {
      if (quickCfg) {
        const inGroup = quickCfg.groupIds.includes(product.groupId);
        const matchesKeyword = quickCfg.keyword
          ? product.name.toLowerCase().includes(quickCfg.keyword)
          : false;
        if (!inGroup && !matchesKeyword) return false;
      }
      if (selectedGroup !== "all" && product.groupId !== selectedGroup) return false;
      if (selectedBrand !== "all" && product.brandId !== selectedBrand) return false;
      if (!term) return true;
      const group = GROUP_BY_ID[product.groupId];
      const brand = BRAND_BY_ID[product.brandId];
      return (
        product.name.toLowerCase().includes(term) ||
        product.sku.toLowerCase().includes(term) ||
        product.presentation.toLowerCase().includes(term) ||
        (group?.name.toLowerCase().includes(term) ?? false) ||
        (brand?.name.toLowerCase().includes(term) ?? false)
      );
    });
  }, [query, selectedGroup, selectedBrand, selectedQuickType]);

  const clearFilters = () => {
    setQuery("");
    setSelectedGroup("all");
    setSelectedBrand("all");
    setSelectedQuickType("all");
  };

  return (
    <div className="relative z-20 mx-auto max-w-7xl px-4 pb-28 pt-24 sm:px-6 sm:pt-28 lg:px-8 lg:pb-24">
      {/* Encabezado con espacio reservado a la derecha en móvil para el mini-vial */}
      <div className="pr-24 md:pr-0">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#35A7B4] hover:text-[#1A6B78]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Volver al inicio
        </Link>

        <h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0F2429] sm:text-4xl">
          Catálogo de insumos y reactivos
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
          Agrega productos a tu lista de cotización: el vial en la esquina refleja tu avance y toma
          el color del último grupo agregado. Con 12 o más unidades se completa.
        </p>
      </div>

      {/* Estado rápido del vial y acceso directo a WhatsApp */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-950/10 bg-white p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <span
            className="h-3.5 w-3.5 rounded-full transition-colors duration-300"
            style={{ backgroundColor: stats.liquidColor }}
          />
          <div className="text-xs sm:text-sm">
            <span className="font-bold text-[#0F2429] tabular-nums">
              {stats.totalUnits} {stats.totalUnits === 1 ? "unidad" : "unidades"}
            </span>{" "}
            <span className="text-slate-500">
              en tu lista ({Math.round(stats.liquidLevel * 100)}% del vial)
            </span>
            {stats.activeGroup && (
              <span className="ml-2 hidden text-xs font-semibold sm:inline" style={{ color: stats.activeGroup.color }}>
                · {stats.activeGroup.name}
              </span>
            )}
          </div>
        </div>

        <a
          href={buildWhatsAppQuoteUrl(quote)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 rounded-full bg-[#85AF3D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#739B32] sm:text-sm"
        >
          <MessageCircle className="h-4 w-4" />
          Enviar lista ({stats.totalUnits})
        </a>
      </div>

      {/* Barra de búsqueda y filtro de marca */}
      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_240px]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar por producto, SKU, grupo o marca..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#35A7B4] focus:outline-none focus:ring-2 focus:ring-[#35A7B4]/20"
          />
        </div>

        <div className="relative">
          <Filter className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            aria-label="Filtrar por marca"
            className="h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white pl-10 pr-8 text-sm font-medium text-slate-700 focus:border-[#35A7B4] focus:outline-none focus:ring-2 focus:ring-[#35A7B4]/20"
          >
            <option value="all">Todas las marcas ({BRANDS.length})</option>
            {BRANDS.map((brand) => (
              <option key={brand.id} value={brand.id}>
                {brand.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Chips de los 13 grupos con su color de líquido */}
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSelectedGroup("all")}
          className={`shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
            selectedGroup === "all"
              ? "border-[#0F2429] bg-[#0F2429] text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
          }`}
        >
          Todos los grupos ({PRODUCT_GROUPS.length})
        </button>

        {PRODUCT_GROUPS.map((group) => {
          const active = selectedGroup === group.id;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => setSelectedGroup(group.id)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition"
              style={
                active
                  ? { backgroundColor: group.color, borderColor: group.color, color: "#FFFFFF" }
                  : { backgroundColor: "#FFFFFF", borderColor: "#E2E8F0", color: "#334155" }
              }
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: active ? "#FFFFFF" : group.color }}
              />
              {group.shortName}
            </button>
          );
        })}
      </div>

      {/* Resultados */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <div className="flex flex-wrap items-center gap-2">
          <span>
            Mostrando <strong className="text-slate-800">{filteredProducts.length}</strong> productos
          </span>
          {selectedQuickType !== "all" && QUICK_TYPE_CONFIG[selectedQuickType] && (
            <button
              type="button"
              onClick={() => setSelectedQuickType("all")}
              className="inline-flex items-center gap-1 rounded-full bg-[#E6F5F7] px-2.5 py-0.5 font-semibold text-[#1A6B78]"
            >
              {QUICK_TYPE_CONFIG[selectedQuickType].label}
              <X className="h-3 w-3" />
            </button>
          )}
        </div>
        {(query ||
          selectedGroup !== "all" ||
          selectedBrand !== "all" ||
          selectedQuickType !== "all") && (
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1 font-semibold text-[#35A7B4] hover:text-[#1A6B78]"
          >
            <X className="h-3.5 w-3.5" />
            Limpiar filtros
          </button>
        )}
      </div>

      {filteredProducts.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <p className="text-base font-bold text-[#0F2429]">
            No encontramos productos con esos filtros
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Prueba otra palabra clave o restablece los filtros activos.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-full bg-[#35A7B4] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2A8D98]"
          >
            Ver todo el catálogo
          </button>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 md:pr-44 lg:pr-48">
          {filteredProducts.map((product) => {
            const group = GROUP_BY_ID[product.groupId];
            const brand = BRAND_BY_ID[product.brandId];
            const qty = quantityByProduct[product.id] ?? 0;

            return (
              <article
                key={product.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-teal-400/50 hover:shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: group?.accentBg ?? "#E6F5F7",
                        color: group?.color ?? "#35A7B4",
                      }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: group?.color ?? "#35A7B4" }}
                      />
                      {group?.shortName}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">{product.sku}</span>
                  </div>

                  <h2 className="mt-3 text-base font-bold leading-snug text-[#0F2429]">
                    {product.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {brand?.name} · {product.presentation}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <Check className="h-3.5 w-3.5" />
                    Disponible
                  </span>

                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => addQuoteProduct(product.id, product.groupId)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#35A7B4] px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2A8D98] active:scale-95"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Agregar
                    </button>
                  ) : (
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-[#E6F5F7]/70 p-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuoteQuantity(product.id, -1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white text-slate-700 shadow-2xs hover:bg-slate-50"
                        aria-label={`Quitar una unidad de ${product.name}`}
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-6 text-center text-xs font-bold tabular-nums text-[#0F2429]">
                        {qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuoteQuantity(product.id, 1)}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#35A7B4] text-white shadow-2xs hover:bg-[#2A8D98]"
                        aria-label={`Agregar otra unidad de ${product.name}`}
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
