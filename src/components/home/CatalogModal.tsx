"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Check,
  ClipboardList,
  MessageCircle,
  Minus,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { CategorySelect } from "@/components/ui/CategorySelect";
import type { NeonQuoteProduct } from "@/lib/neon-stats";
import {
  addQuoteProduct,
  buildWhatsAppQuoteUrl,
  clearQuote,
  getQuoteStats,
  updateQuoteQuantity,
  useQuoteStore,
} from "@/lib/quote-store";

interface CatalogModalProps {
  open: boolean;
  onClose: () => void;
  products: NeonQuoteProduct[];
  requesterName: string;
  onRequesterNameChange: (value: string) => void;
}

const AREA_TABS: Array<{ id: "all" | NeonQuoteProduct["areaId"]; label: string }> = [
  { id: "all", label: "Todos" },
  { id: "reactivos", label: "Reactivos" },
  { id: "elisa", label: "ELISA" },
  { id: "rapidas", label: "Pruebas rápidas" },
  { id: "equipos", label: "Equipos e insumos" },
];

const PAGE_SIZE = 48;

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function CatalogModal({
  open,
  onClose,
  products,
  requesterName,
  onRequesterNameChange,
}: CatalogModalProps) {
  const quote = useQuoteStore();
  const stats = getQuoteStats(quote);

  const [query, setQuery] = useState("");
  const [area, setArea] = useState<"all" | NeonQuoteProduct["areaId"]>("all");
  const [category, setCategory] = useState("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [activeTab, setActiveTab] = useState<"catalog" | "quote">("catalog");

  // Cerrar con Escape y bloquear el scroll del documento mientras el modal está abierto
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of products) {
      if (area !== "all" && p.areaId !== area) continue;
      counts.set(p.categoryName, (counts.get(p.categoryName) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"));
  }, [products, area]);

  const quantityByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of quote.items) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [quote.items]);

  const filtered = useMemo(() => {
    const term = normalizeText(query.trim());
    return products.filter((p) => {
      if (area !== "all" && p.areaId !== area) return false;
      if (category !== "all" && p.categoryName !== category) return false;
      if (!term) return true;
      return (
        normalizeText(p.name).includes(term) ||
        normalizeText(p.categoryName).includes(term)
      );
    });
  }, [products, area, category, query]);

  const displayed = useMemo(
    () => filtered.slice(0, visibleCount),
    [filtered, visibleCount]
  );

  if (!open) return null;

  const whatsappUrl = buildWhatsAppQuoteUrl(quote, requesterName);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Catálogo completo y cotizador ProSalud"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      {/* Fondo oscurecido con desenfoque */}
      <button
        type="button"
        aria-label="Cerrar catálogo"
        onClick={onClose}
        className="fixed inset-0 bg-[#041116]/75 backdrop-blur-md"
      />

      {/* Contenedor principal del modal */}
      <div className="relative z-10 flex h-[90svh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#F4F9F9] shadow-[0_32px_90px_rgba(0,0,0,0.48)]">
        {/* Cabecera oscura petróleo */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#071D24] via-[#0B2B34] to-[#0E3642] px-5 py-4 text-white sm:px-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300/85">
              Catálogo en vivo · ProSalud
            </p>
            <h2 className="mt-0.5 text-lg font-extrabold tracking-tight text-white sm:text-xl">
              Explora y arma tu cotización
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Selector de vista dentro del modal: Catálogo vs Mi lista */}
            <div className="inline-flex rounded-full border border-white/15 bg-white/[0.08] p-1">
              <button
                type="button"
                onClick={() => setActiveTab("catalog")}
                className={`cursor-pointer rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  activeTab === "catalog"
                    ? "bg-white text-[#082229] shadow-2xs"
                    : "text-teal-100/80 hover:text-white"
                }`}
              >
                Catálogo
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("quote")}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold transition ${
                  activeTab === "quote"
                    ? "bg-[#85AF3D] text-white shadow-2xs"
                    : "text-teal-100/80 hover:text-white"
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Mi lista</span>
                <span className="rounded-full bg-black/20 px-1.5 py-0.2 text-[10.5px] font-bold tabular-nums">
                  {stats.totalUnits}
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {activeTab === "catalog" ? (
          <>
            {/* Barra de búsqueda y filtros */}
            <div className="border-b border-[#082229]/10 bg-white/90 px-5 py-4 backdrop-blur-sm sm:px-6">
              <div className="grid grid-cols-1 gap-3 md:grid-cols-[1fr_275px]">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0d7c8c]"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setVisibleCount(PAGE_SIZE);
                    }}
                    placeholder="Buscar por nombre de producto, reactivo, prueba o marca..."
                    className="h-12 w-full rounded-2xl border border-[#082229]/12 bg-[#F7FBFC] pl-11 pr-10 text-sm text-[#082229] placeholder:text-[#163840]/45 outline-none transition focus:border-[#0d7c8c] focus:bg-white focus:ring-2 focus:ring-[#35A7B4]/20"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        setVisibleCount(PAGE_SIZE);
                      }}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#163840]/50 hover:bg-[#082229]/8 hover:text-[#082229]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <CategorySelect
                  value={category}
                  onChange={(next) => {
                    setCategory(next);
                    setVisibleCount(PAGE_SIZE);
                  }}
                  options={categories}
                  placeholder="Todas las marcas y líneas"
                />
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {AREA_TABS.map((tab) => {
                    const active = area === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => {
                          setArea(tab.id);
                          setCategory("all");
                          setVisibleCount(PAGE_SIZE);
                        }}
                        className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold transition ${
                          active
                            ? "bg-[#082229] text-white"
                            : "border border-[#082229]/10 bg-white text-[#163840]/75 hover:border-[#0d7c8c]/40 hover:text-[#082229]"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <span className="text-xs font-medium text-[#163840]/65">
                  {filtered.length} resultados
                </span>
              </div>
            </div>

            {/* Grilla de productos reales */}
            <div className="prosalud-scroll flex-1 overflow-y-auto px-5 py-5 sm:px-6">
              {displayed.length === 0 ? (
                <div className="flex h-64 flex-col items-center justify-center rounded-3xl border border-dashed border-[#082229]/15 bg-white/70 p-8 text-center">
                  <p className="text-base font-bold text-[#082229]">
                    No encontramos productos con ese filtro
                  </p>
                  <p className="mt-1 text-xs text-[#163840]/70">
                    Limpia la búsqueda o consúltanos directo por WhatsApp.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      setArea("all");
                      setCategory("all");
                      setVisibleCount(PAGE_SIZE);
                    }}
                    className="mt-4 cursor-pointer rounded-full bg-[#082229] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0d7c8c]"
                  >
                    Restablecer filtros
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {displayed.map((product) => {
                      const qty = quantityByProduct.get(product.id) ?? 0;
                      return (
                        <div
                          key={product.id}
                          className={`flex flex-col justify-between rounded-2xl border p-4 transition ${
                            qty > 0
                              ? "border-[#0d7c8c]/45 bg-white shadow-[0_8px_22px_rgba(8,34,41,0.08)]"
                              : "border-[#082229]/8 bg-white/85 hover:border-[#0d7c8c]/35 hover:bg-white"
                          }`}
                        >
                          <div>
                            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#082229]/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-[#163840]/80">
                              <span
                                aria-hidden="true"
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: product.color }}
                              />
                              {product.categoryName}
                            </span>
                            <p className="mt-2.5 text-sm font-bold leading-snug text-[#082229]">
                              {product.name}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#082229]/6 pt-3">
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
                                className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#082229]/12 bg-[#F7FBFC] text-xs font-bold text-[#082229] transition hover:border-[#082229] hover:bg-[#082229] hover:text-white"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                Agregar a mi lista
                              </button>
                            ) : (
                              <>
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0d7c8c]">
                                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                  En tu lista
                                </span>
                                <div className="inline-flex items-center gap-1 rounded-full border border-[#0d7c8c]/30 bg-[#EDF6F7] p-0.5">
                                  <button
                                    type="button"
                                    onClick={() => updateQuoteQuantity(product.id, -1)}
                                    aria-label={`Restar ${product.name}`}
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white text-[#082229] shadow-2xs hover:bg-red-50 hover:text-red-600"
                                  >
                                    <Minus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                  <span className="min-w-6 text-center text-xs font-extrabold tabular-nums text-[#082229]">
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
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#082229] text-white hover:bg-[#0d7c8c]"
                                  >
                                    <Plus className="h-3 w-3" aria-hidden="true" />
                                  </button>
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {filtered.length > displayed.length && (
                    <div className="mt-6 flex justify-center">
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                        className="cursor-pointer rounded-full border border-[#082229]/15 bg-white px-5 py-2.5 text-xs font-bold text-[#082229] shadow-2xs transition hover:border-[#0d7c8c] hover:bg-[#082229] hover:text-white"
                      >
                        Cargar más productos ({filtered.length - displayed.length} restantes)
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        ) : (
          /* Vista de resumen de Mi lista dentro del mismo modal */
          <div className="prosalud-scroll flex-1 overflow-y-auto px-5 py-5 sm:px-6">
            {quote.items.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <p className="text-base font-bold text-[#082229]">Tu lista está vacía</p>
                <p className="mt-1 max-w-sm text-xs text-[#163840]/70">
                  Vuelve a la pestaña Catálogo y agrega los productos que necesitas cotizar.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab("catalog")}
                  className="mt-4 cursor-pointer rounded-full bg-[#082229] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#0d7c8c]"
                >
                  Ver catálogo
                </button>
              </div>
            ) : (
              <div className="mx-auto max-w-2xl space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#0b4f5c]">
                    {stats.uniqueProducts} ítems · {stats.totalUnits} unidades
                  </p>
                  <button
                    type="button"
                    onClick={clearQuote}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Vaciar lista
                  </button>
                </div>

                {quote.items.map((item) => (
                  <div
                    key={item.productId}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-[#082229]/10 bg-white p-4 shadow-2xs"
                  >
                    <div className="min-w-0">
                      {item.categoryLabel && (
                        <p className="text-[11px] font-semibold text-[#0d7c8c]">
                          {item.categoryLabel}
                        </p>
                      )}
                      <p className="truncate text-sm font-bold text-[#082229]">
                        {item.name ?? item.productId}
                      </p>
                    </div>
                    <div className="inline-flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQuoteQuantity(item.productId, -1)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[#082229]/12 bg-white text-[#082229] hover:bg-red-50 hover:text-red-600"
                      >
                        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <span className="min-w-6 text-center text-sm font-extrabold tabular-nums text-[#082229]">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuoteQuantity(item.productId, 1)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#082229] text-white hover:bg-[#0d7c8c]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}

                <div className="pt-2">
                  <input
                    type="text"
                    value={requesterName}
                    onChange={(e) => onRequesterNameChange(e.target.value)}
                    placeholder="Tu nombre o laboratorio (opcional)"
                    className="h-11 w-full rounded-2xl border border-[#082229]/12 bg-white px-4 text-sm text-[#082229] placeholder:text-[#163840]/45 outline-none focus:border-[#0d7c8c]"
                  />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Pie fijo del modal con resumen y botón directo a WhatsApp */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#082229]/10 bg-white px-5 py-3.5 sm:px-6">
          <div className="text-xs text-[#163840]/75">
            {stats.totalUnits > 0 ? (
              <span>
                <strong className="font-bold text-[#082229]">{stats.uniqueProducts} productos</strong>{" "}
                ({stats.totalUnits} unidades) en tu lista
              </span>
            ) : (
              <span>Selecciona productos para armar tu cotización</span>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {activeTab === "catalog" && stats.totalUnits > 0 && (
              <button
                type="button"
                onClick={() => setActiveTab("quote")}
                className="cursor-pointer rounded-full border border-[#082229]/15 bg-[#F4F9F9] px-4 py-2 text-xs font-bold text-[#082229] transition hover:bg-[#E4F1F2]"
              >
                Revisar lista
              </button>
            )}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#85AF3D] px-5 text-xs font-bold text-white shadow-[0_8px_22px_rgba(133,175,61,0.3)] transition hover:bg-[#759E31] sm:text-sm"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>
                {stats.totalUnits > 0
                  ? `Enviar (${stats.totalUnits} u.) por WhatsApp`
                  : "Cotizar por WhatsApp"}
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
