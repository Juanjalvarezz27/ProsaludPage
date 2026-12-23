"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpDown,
  ClipboardList,
  Filter,
  FlaskConical,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  addQuoteProduct,
  buildWhatsAppQuoteUrl,
  clearQuote,
  getQuoteStats,
  updateQuoteQuantity,
  useQuoteStore,
} from "@/lib/quote-store";
import { setVialTarget } from "@/lib/vial-store";
import type { HeroCatalogStats, NeonQuoteProduct } from "@/lib/neon-stats";

const INITIAL_BATCH = 50;
const BATCH_STEP = 50;

const AREA_OPTIONS: Array<{
  id: NeonQuoteProduct["areaId"];
  label: string;
  color: string;
}> = [
  { id: "reactivos", label: "Reactivos clínicos", color: "#35A7B4" },
  { id: "elisa", label: "Pruebas ELISA", color: "#4EB5A3" },
  { id: "rapidas", label: "Pruebas rápidas y vet", color: "#85AF3D" },
  { id: "equipos", label: "Equipos e insumos", color: "#2B8A9C" },
];

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

interface CatalogWorkspaceProps {
  stats: HeroCatalogStats;
}

// Espacio de trabajo completo de catálogo B2B con sidebar de categorías, lista rápida y cotizador
export function CatalogWorkspace({ stats }: CatalogWorkspaceProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialCategory = searchParams.get("categoria") ?? "all";
  const initialAreaParam = searchParams.get("area");
  const initialArea: "all" | NeonQuoteProduct["areaId"] =
    initialAreaParam === "reactivos" ||
    initialAreaParam === "elisa" ||
    initialAreaParam === "rapidas" ||
    initialAreaParam === "equipos"
      ? initialAreaParam
      : "all";

  const quote = useQuoteStore();
  const quoteStats = getQuoteStats(quote);

  const [query, setQuery] = useState(initialQuery);
  const [selectedArea, setSelectedArea] = useState<"all" | NeonQuoteProduct["areaId"]>(
    initialArea
  );
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [categorySearch, setCategorySearch] = useState("");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);
  const [requesterName, setRequesterName] = useState("");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  // Ocultar el escenario 3D persistente mientras se navega en el catálogo dedicado
  useEffect(() => {
    setVialTarget({ visible: false });
    return () => {
      setVialTarget({ visible: true });
    };
  }, []);

  const quantityByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of quote.items) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [quote.items]);

  const areaCounts = useMemo(() => {
    const counts: Record<NeonQuoteProduct["areaId"], number> = {
      reactivos: 0,
      elisa: 0,
      rapidas: 0,
      equipos: 0,
    };
    for (const p of stats.quoteProducts) {
      counts[p.areaId] += 1;
    }
    return counts;
  }, [stats.quoteProducts]);

  const allCategories = useMemo(() => {
    const map = new Map<string, { name: string; count: number; color: string }>();
    for (const p of stats.quoteProducts) {
      if (selectedArea !== "all" && p.areaId !== selectedArea) continue;
      const existing = map.get(p.categoryName);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.categoryName, { name: p.categoryName, count: 1, color: p.color });
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, "es")
    );
  }, [stats.quoteProducts, selectedArea]);

  const visibleCategories = useMemo(() => {
    const term = normalizeText(categorySearch.trim());
    if (!term) return allCategories;
    return allCategories.filter((cat) => normalizeText(cat.name).includes(term));
  }, [allCategories, categorySearch]);

  const filteredProducts = useMemo(() => {
    const term = normalizeText(query.trim());
    const list = stats.quoteProducts.filter((p) => {
      if (selectedArea !== "all" && p.areaId !== selectedArea) return false;
      if (selectedCategory !== "all" && p.categoryName !== selectedCategory) return false;
      if (!term) return true;
      return (
        normalizeText(p.name).includes(term) ||
        normalizeText(p.categoryName).includes(term)
      );
    });
    if (sortOrder === "desc") {
      return [...list].reverse();
    }
    return list;
  }, [stats.quoteProducts, query, selectedArea, selectedCategory, sortOrder]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );

  const hasActiveFilters =
    query.trim().length > 0 || selectedArea !== "all" || selectedCategory !== "all";

  const activeHeading =
    selectedCategory !== "all"
      ? selectedCategory
      : selectedArea !== "all"
        ? (AREA_OPTIONS.find((a) => a.id === selectedArea)?.label ?? "Catálogo")
        : "Todos los productos";

  const whatsappUrl = buildWhatsAppQuoteUrl(quote, requesterName);

  const resetAllFilters = () => {
    setQuery("");
    setSelectedArea("all");
    setSelectedCategory("all");
    setVisibleCount(INITIAL_BATCH);
  };

  const renderSidebarContent = () => (
    <div className="space-y-4">
      {/* Buscador interno de categorías */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#0d7c8c]"
          aria-hidden="true"
        />
        <input
          type="text"
          value={categorySearch}
          onChange={(e) => setCategorySearch(e.target.value)}
          placeholder="Filtrar marca o línea..."
          aria-label="Filtrar marca o línea"
          className="h-9 w-full rounded-xl border border-[#082229]/12 bg-[#F6FAFA] pl-8.5 pr-7 text-xs font-medium text-[#082229] placeholder:text-[#163840]/45 outline-none transition focus:border-[#0d7c8c] focus:bg-white"
        />
        {categorySearch && (
          <button
            type="button"
            onClick={() => setCategorySearch("")}
            aria-label="Limpiar filtro de categoría"
            className="absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer text-[#163840]/50 hover:text-[#082229]"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Acceso rápido a todo el inventario */}
      <button
        type="button"
        onClick={() => {
          setSelectedArea("all");
          setSelectedCategory("all");
          setVisibleCount(INITIAL_BATCH);
          setMobileFiltersOpen(false);
        }}
        className={`flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold transition ${
          selectedArea === "all" && selectedCategory === "all"
            ? "bg-[#082229] text-white shadow-2xs"
            : "bg-[#F4F9F9] text-[#082229] hover:bg-[#E7F4F5]"
        }`}
      >
        <span>Todos los productos</span>
        <span
          className={`tabular-nums ${
            selectedArea === "all" && selectedCategory === "all"
              ? "text-cyan-200"
              : "text-[#163840]/60"
          }`}
        >
          {stats.totalProducts}
        </span>
      </button>

      {/* Filtro por línea clínica */}
      <div>
        <p className="px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#163840]/55">
          Líneas clínicas
        </p>
        <div className="mt-1.5 space-y-1">
          {AREA_OPTIONS.map((area) => {
            const active = selectedArea === area.id && selectedCategory === "all";
            return (
              <button
                key={area.id}
                type="button"
                onClick={() => {
                  setSelectedArea(area.id);
                  setSelectedCategory("all");
                  setVisibleCount(INITIAL_BATCH);
                  setMobileFiltersOpen(false);
                }}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition ${
                  active
                    ? "bg-[#E6F4F5] font-bold text-[#082229]"
                    : "text-[#163840]/80 hover:bg-[#F3F8F9] hover:text-[#082229]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: area.color }}
                  />
                  <span className="truncate">{area.label}</span>
                </span>
                <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[#163840]/55">
                  {areaCounts[area.id]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Categorías y marcas reales de Neon */}
      <div>
        <p className="px-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#163840]/55">
          Marcas y categorías ({visibleCategories.length})
        </p>
        <div className="prosalud-scroll mt-1.5 max-h-[380px] space-y-0.5 overflow-y-auto pr-1">
          {visibleCategories.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-[#163840]/55">
              Sin coincidencias
            </p>
          ) : (
            visibleCategories.map((cat) => {
              const active = selectedCategory === cat.name;
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(active ? "all" : cat.name);
                    setVisibleCount(INITIAL_BATCH);
                    setMobileFiltersOpen(false);
                  }}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                    active
                      ? "bg-[#E6F4F5] font-bold text-[#082229]"
                      : "font-medium text-[#163840]/80 hover:bg-[#F3F8F9] hover:text-[#082229]"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold tabular-nums text-[#163840]/50">
                    {cat.count}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative z-20 min-h-screen bg-[#F3F8F8]">
      {/* Cabecera oscura petróleo compacta */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#06161C] via-[#0A252E] to-[#0E3642] pb-8 pt-24 text-white sm:pt-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-20 top-0 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#85AF3D]/15 blur-3xl"
        />

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <Link
            href="/#cotizador"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-200/85 transition hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Volver al inicio
          </Link>

          <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Catálogo{" "}
                <span className="bg-gradient-to-r from-[#38bdf8] via-[#4ade80] to-[#a3e635] bg-clip-text text-transparent">
                  completo
                </span>
              </h1>
              <p className="mt-1.5 text-sm text-teal-100/75">
                {stats.totalProducts} productos activos en {allCategories.length} marcas y líneas
                clínicas · Selecciona tus ítems y envía tu cotización por WhatsApp.
              </p>
            </div>

            {/* Buscador global protagonista */}
            <div className="flex w-full items-center gap-2.5 lg:max-w-xl">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-cyan-300"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setVisibleCount(INITIAL_BATCH);
                  }}
                  placeholder="Buscar reactivo, prueba ELISA, marca, equipo..."
                  aria-label="Buscar en catálogo completo"
                  className="h-12 w-full rounded-2xl border border-white/15 bg-white/[0.08] pl-11 pr-10 text-sm text-white placeholder:text-teal-100/50 backdrop-blur-md outline-none transition focus:border-cyan-300/60 focus:bg-white/[0.12]"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setVisibleCount(INITIAL_BATCH);
                    }}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-3 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-teal-100/70 hover:bg-white/15 hover:text-white"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="inline-flex h-12 shrink-0 cursor-pointer items-center gap-2 rounded-2xl border border-white/15 bg-white/[0.08] px-4 text-xs font-bold text-white transition hover:bg-white/15 lg:hidden"
              >
                <Filter className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                Filtros
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Workspace de 3 columnas a pantalla completa */}
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        {/* Panel móvil de filtros */}
        {mobileFiltersOpen && (
          <div className="mb-5 rounded-3xl border border-[#082229]/10 bg-white p-4 shadow-sm lg:hidden">
            {renderSidebarContent()}
          </div>
        )}

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* Columna 1: Sidebar fijo de categorías y marcas */}
          <aside className="hidden lg:sticky lg:top-24 lg:block lg:w-[270px] xl:w-[285px] lg:shrink-0">
            <div className="rounded-3xl border border-[#082229]/10 bg-white p-4 shadow-[0_10px_28px_rgba(8,34,41,0.05)]">
              {renderSidebarContent()}
            </div>
          </aside>

          {/* Columna 2: Lista/Tabla rápida de productos */}
          <div className="min-w-0 flex-1">
            {/* Barra de contexto y orden */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold tracking-tight text-[#082229]">
                  {activeHeading}
                </h2>
                <span className="rounded-full bg-[#082229]/[0.07] px-2.5 py-0.5 text-xs font-bold tabular-nums text-[#163840]">
                  {filteredProducts.length}
                </span>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[#E6F4F5] px-2.5 py-0.5 text-xs font-semibold text-[#0d7c8c] transition hover:bg-[#082229] hover:text-white"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    Limpiar
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
                className="inline-flex h-8.5 cursor-pointer items-center gap-1.5 rounded-full border border-[#082229]/12 bg-white px-3 text-xs font-semibold text-[#082229] transition hover:border-[#0d7c8c]/45"
              >
                <ArrowUpDown className="h-3.5 w-3.5 text-[#0d7c8c]" aria-hidden="true" />
                <span>{sortOrder === "asc" ? "A → Z" : "Z → A"}</span>
              </button>
            </div>

            {/* Tabla densa estilo hoja de pedido clínica */}
            <div className="overflow-hidden rounded-3xl border border-[#082229]/10 bg-white shadow-[0_12px_32px_rgba(8,34,41,0.05)]">
              {visibleProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                  <Search className="h-8 w-8 text-[#0d7c8c]/50" aria-hidden="true" />
                  <p className="mt-3 text-base font-bold text-[#082229]">
                    No encontramos productos con esos filtros
                  </p>
                  <p className="mt-1 max-w-sm text-sm text-[#163840]/70">
                    Prueba otro término o limpia los filtros activos para explorar todo el catálogo.
                  </p>
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="mt-4 cursor-pointer rounded-full bg-[#082229] px-5 py-2 text-xs font-bold text-white transition hover:bg-[#0d7c8c]"
                  >
                    Ver todos los productos
                  </button>
                </div>
              ) : (
                <>
                  <div className="hidden border-b border-[#082229]/8 bg-[#F8FBFB] px-5 py-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#163840]/55 sm:grid sm:grid-cols-[1fr_170px_130px] sm:items-center sm:gap-4">
                    <span>Producto</span>
                    <span>Marca / Línea</span>
                    <span className="text-right">Cotización</span>
                  </div>

                  <ul className="divide-y divide-[#082229]/[0.07]">
                    {visibleProducts.map((product) => {
                      const qty = quantityByProduct.get(product.id) ?? 0;
                      return (
                        <li
                          key={product.id}
                          className={`flex flex-col gap-2.5 px-4 py-3 transition sm:grid sm:grid-cols-[1fr_170px_130px] sm:items-center sm:gap-4 sm:px-5 ${
                            qty > 0 ? "bg-[#F0F9FA]" : "hover:bg-[#FAFDFD]"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-semibold leading-snug text-[#082229]">
                              {product.name}
                            </p>
                          </div>

                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedCategory(product.categoryName);
                                setVisibleCount(INITIAL_BATCH);
                              }}
                              className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-[#082229]/[0.05] px-2.5 py-1 text-xs font-medium text-[#163840]/80 transition hover:bg-[#E6F4F5] hover:text-[#082229]"
                            >
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 shrink-0 rounded-full"
                                style={{ backgroundColor: product.color }}
                              />
                              <span className="truncate">{product.categoryName}</span>
                            </button>
                          </div>

                          <div className="flex justify-end">
                            {qty === 0 ? (
                              <button
                                type="button"
                                onClick={() =>
                                  addQuoteProduct(product.id, product.areaId, {
                                    name: product.name,
                                    categoryLabel: product.categoryName,
                                    color: product.color,
                                  })
                                }
                                className="inline-flex h-8.5 cursor-pointer items-center gap-1 rounded-full border border-[#082229]/12 bg-[#F5FAFA] px-3.5 text-xs font-bold text-[#082229] transition hover:border-[#082229] hover:bg-[#082229] hover:text-white"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                Agregar
                              </button>
                            ) : (
                              <div className="inline-flex items-center gap-1 rounded-full border border-[#0d7c8c]/35 bg-white p-0.5 shadow-2xs">
                                <button
                                  type="button"
                                  onClick={() => updateQuoteQuantity(product.id, -1)}
                                  aria-label={`Restar ${product.name}`}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#F4FAFA] text-[#082229] transition hover:bg-red-50 hover:text-red-600"
                                >
                                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                                <span className="min-w-6 text-center text-[13px] font-extrabold tabular-nums text-[#082229]">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    addQuoteProduct(product.id, product.areaId, {
                                      name: product.name,
                                      categoryLabel: product.categoryName,
                                      color: product.color,
                                    })
                                  }
                                  aria-label={`Sumar ${product.name}`}
                                  className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#082229] text-white transition hover:bg-[#0d7c8c]"
                                >
                                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                </button>
                              </div>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Carga progresiva para listados largos */}
                  {filteredProducts.length > visibleProducts.length && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#082229]/8 bg-[#F8FBFB] px-5 py-3.5">
                      <span className="text-xs font-medium text-[#163840]/70 tabular-nums">
                        Mostrando {visibleProducts.length} de {filteredProducts.length} productos
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setVisibleCount((c) => c + BATCH_STEP)}
                          className="cursor-pointer rounded-full bg-[#082229] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#0d7c8c]"
                        >
                          Cargar {Math.min(BATCH_STEP, filteredProducts.length - visibleProducts.length)}{" "}
                          más
                        </button>
                        <button
                          type="button"
                          onClick={() => setVisibleCount(filteredProducts.length)}
                          className="cursor-pointer rounded-full border border-[#082229]/15 bg-white px-4 py-2 text-xs font-semibold text-[#082229] transition hover:border-[#0d7c8c]"
                        >
                          Ver todos ({filteredProducts.length})
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Columna 3: Ticket sticky. Solo aparece cuando hay productos agregados. */}
          {quote.items.length > 0 && (
          <aside className="lg:sticky lg:top-24 lg:w-[335px] xl:w-[360px] lg:shrink-0">
            <div className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#071D24] via-[#0B2B34] to-[#0E3642] p-5 text-white shadow-[0_22px_48px_rgba(8,34,41,0.2)]">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10 text-[#a3e635]">
                    <ClipboardList className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-base font-extrabold leading-tight tracking-tight text-white">
                      Tu cotización
                    </h2>
                    <p className="mt-0.5 text-xs text-teal-200/75">
                      {quoteStats.totalUnits === 0
                        ? "Selecciona ítems de la tabla"
                        : `${quoteStats.uniqueProducts} ítems · ${quoteStats.totalUnits} unidades`}
                    </p>
                  </div>
                </div>

                {quote.items.length > 0 && (
                  <button
                    type="button"
                    onClick={clearQuote}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-1 text-xs font-semibold text-teal-100/80 transition hover:border-red-400/40 hover:text-red-300"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Vaciar
                  </button>
                )}
              </div>

              <div className="prosalud-scroll-dark mt-4 max-h-[340px] min-h-[200px] space-y-2 overflow-y-auto pr-1">
                {quote.items.length === 0 ? (
                  <div className="flex min-h-[200px] flex-col items-center justify-center rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-6 text-center">
                    <FlaskConical
                      className="h-7 w-7 text-cyan-300/70"
                      aria-hidden="true"
                    />
                    <p className="mt-3 text-sm font-bold text-white">Lista vacía</p>
                    <p className="mt-1 text-xs leading-relaxed text-teal-100/65">
                      Haz clic en &ldquo;+ Agregar&rdquo; junto a cualquier producto para armar tu
                      pedido.
                    </p>
                  </div>
                ) : (
                  quote.items.map((item) => {
                    const fallback = stats.quoteProducts.find((p) => p.id === item.productId);
                    const label = item.name ?? fallback?.name ?? item.productId;
                    const cat = item.categoryLabel ?? fallback?.categoryName;
                    return (
                      <div
                        key={item.productId}
                        className="flex items-center justify-between gap-2.5 rounded-2xl border border-white/10 bg-white/[0.06] px-3.5 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-white">{label}</p>
                          {cat && (
                            <p className="mt-0.5 truncate text-[11.5px] text-teal-200/65">{cat}</p>
                          )}
                        </div>
                        <div className="inline-flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQuoteQuantity(item.productId, -1)}
                            aria-label={`Quitar uno de ${label}`}
                            className="inline-flex h-6.5 w-6.5 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                          >
                            <Minus className="h-3 w-3" aria-hidden="true" />
                          </button>
                          <span className="min-w-5 text-center text-xs font-bold tabular-nums text-cyan-200">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuoteQuantity(item.productId, 1)}
                            aria-label={`Agregar uno de ${label}`}
                            className="inline-flex h-6.5 w-6.5 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
                          >
                            <Plus className="h-3 w-3" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="mt-4 space-y-3 border-t border-white/10 pt-4">
                <input
                  type="text"
                  value={requesterName}
                  onChange={(e) => setRequesterName(e.target.value)}
                  placeholder="Tu nombre o laboratorio (opcional)"
                  aria-label="Tu nombre o laboratorio"
                  className="h-11 w-full rounded-xl border border-white/12 bg-white/[0.06] px-3.5 text-sm text-white placeholder:text-teal-200/45 outline-none transition focus:border-cyan-300/60 focus:bg-white/10"
                />

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#85AF3D] px-5 text-sm font-bold text-white shadow-[0_10px_26px_rgba(133,175,61,0.34)] transition hover:bg-[#769E32] active:scale-[0.99]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {quoteStats.totalUnits > 0
                      ? `Enviar lista (${quoteStats.totalUnits} u.) por WhatsApp`
                      : "Cotizar por WhatsApp"}
                  </span>
                </a>
              </div>
            </div>
          </aside>
          )}
        </div>
      </div>
    </div>
  );
}
