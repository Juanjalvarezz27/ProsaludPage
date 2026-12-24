"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FlaskConical,
  MessageCircle,
  Microscope,
  Minus,
  Plus,
  Search,
  SlidersHorizontal,
  TestTube2,
  Trash2,
  X,
} from "lucide-react";
import {
  addQuoteProduct,
  buildWhatsAppQuoteUrl,
  clearQuote,
  getQuoteStats,
  removeQuoteProduct,
  updateQuoteQuantity,
  useQuoteStore,
} from "@/lib/quote-store";
import { setVialTarget } from "@/lib/vial-store";
import type { HeroCatalogStats, NeonQuoteProduct } from "@/lib/neon-stats";

const PAGE_SIZE = 36;

function getVisiblePageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  if (current > 3) pages.push("ellipsis");
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) pages.push(p);
  if (current < total - 2) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

type AreaId = NeonQuoteProduct["areaId"];

interface AreaGroupMeta {
  id: AreaId;
  label: string;
  description: string;
  color: string;
  icon: typeof FlaskConical;
}

const AREA_GROUPS: AreaGroupMeta[] = [
  {
    id: "reactivos",
    label: "Reactivos clínicos",
    description: "Química clínica, hematología y reactivos por marca.",
    color: "#35A7B4",
    icon: FlaskConical,
  },
  {
    id: "elisa",
    label: "Pruebas ELISA",
    description: "Método ELISA y paneles especiales de diagnóstico.",
    color: "#4EB5A3",
    icon: TestTube2,
  },
  {
    id: "rapidas",
    label: "Pruebas rápidas y vet",
    description: "Detección rápida clínica y línea veterinaria.",
    color: "#85AF3D",
    icon: Activity,
  },
  {
    id: "equipos",
    label: "Equipos e insumos",
    description: "Equipos, instrumental, pipetas, líquidos, agares y descartables.",
    color: "#2B8A9C",
    icon: Microscope,
  },
];

interface IndexedProduct {
  product: NeonQuoteProduct;
  searchable: string;
}

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

interface CatalogWorkspaceProps {
  stats: HeroCatalogStats;
}

// Catálogo B2B guiado: 4 áreas colapsables, entrada sin saturación y virtualización
export function CatalogWorkspace({ stats }: CatalogWorkspaceProps) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialCategory = searchParams.get("categoria") ?? "all";
  const initialAreaParam = searchParams.get("area");
  const initialArea: "all" | AreaId =
    initialAreaParam === "reactivos" ||
    initialAreaParam === "elisa" ||
    initialAreaParam === "rapidas" ||
    initialAreaParam === "equipos"
      ? initialAreaParam
      : "all";

  const quote = useQuoteStore();
  const quoteStats = getQuoteStats(quote);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const listViewportRef = useRef<HTMLDivElement | null>(null);

  const [query, setQuery] = useState(initialQuery);
  const [selectedArea, setSelectedArea] = useState<"all" | AreaId>(initialArea);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [expandedAreas, setExpandedAreas] = useState<Record<AreaId, boolean>>({
    reactivos: initialArea === "reactivos",
    elisa: initialArea === "elisa",
    rapidas: initialArea === "rapidas",
    equipos: initialArea === "equipos",
  });

  const [requesterName, setRequesterName] = useState("");
  const [mobileCategoriesOpen, setMobileCategoriesOpen] = useState(false);
  const [mobileQuoteOpen, setMobileQuoteOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  // Pausar el escenario 3D persistente mientras el usuario está en /catalogo
  useEffect(() => {
    setVialTarget({ visible: false });
    return () => {
      setVialTarget({ visible: true });
    };
  }, []);

  // Atajos de teclado: "/" enfoca el buscador y Escape cierra paneles móviles
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setMobileCategoriesOpen(false);
        setMobileQuoteOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const quantityByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of quote.items) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [quote.items]);

  // Índice pre-normalizado para filtrado instantáneo multi-palabra sin acentos ni mayúsculas
  const indexedProducts = useMemo<IndexedProduct[]>(
    () =>
      stats.quoteProducts.map((product) => ({
        product,
        searchable: normalizeText(`${product.name} ${product.categoryName}`),
      })),
    [stats.quoteProducts]
  );

  // Agrupar las 29 categorías reales de Neon dentro de las 4 áreas clínicas
  const areaTree = useMemo(() => {
    return AREA_GROUPS.map((group) => {
      const catMap = new Map<string, { name: string; count: number; color: string }>();
      let total = 0;
      for (const p of stats.quoteProducts) {
        if (p.areaId !== group.id) continue;
        total += 1;
        const existing = catMap.get(p.categoryName);
        if (existing) {
          existing.count += 1;
        } else {
          catMap.set(p.categoryName, { name: p.categoryName, count: 1, color: p.color });
        }
      }
      const subcategories = Array.from(catMap.values()).sort(
        (a, b) => b.count - a.count || a.name.localeCompare(b.name, "es")
      );
      return { ...group, total, subcategories };
    });
  }, [stats.quoteProducts]);

  // ¿El usuario aún no ha buscado ni seleccionado categoría/área?
  const isIdleView =
    query.trim().length === 0 &&
    selectedArea === "all" &&
    selectedCategory === "all";

  // Búsqueda multi-palabra en cualquier orden ("urico biome")
  const filteredProducts = useMemo(() => {
    if (isIdleView) return [];
    const tokens = normalizeText(query.trim())
      .split(/\s+/)
      .filter(Boolean);

    const results: NeonQuoteProduct[] = [];
    for (const entry of indexedProducts) {
      if (selectedArea !== "all" && entry.product.areaId !== selectedArea) continue;
      if (selectedCategory !== "all" && entry.product.categoryName !== selectedCategory) {
        continue;
      }
      if (tokens.length > 0 && !tokens.every((token) => entry.searchable.includes(token))) {
        continue;
      }
      results.push(entry.product);
    }
    return results;
  }, [indexedProducts, isIdleView, query, selectedArea, selectedCategory]);

  // Cálculo de paginación limpia (12 productos por página = 4 filas × 3 columnas)
  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  const visiblePageNumbers = useMemo(
    () => getVisiblePageNumbers(safePage, totalPages),
    [safePage, totalPages]
  );

  const pageRangeStart =
    filteredProducts.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const pageRangeEnd = Math.min(safePage * PAGE_SIZE, filteredProducts.length);

  const resetListScroll = () => {
    setCurrentPage(1);
    if (listViewportRef.current) {
      listViewportRef.current.scrollTop = 0;
    }
  };

  const goToPage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setCurrentPage(clamped);
    listViewportRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const goToGuidedHome = () => {
    setQuery("");
    setSelectedArea("all");
    setSelectedCategory("all");
    setMobileCategoriesOpen(false);
    resetListScroll();
  };

  const handleSelectArea = (areaId: AreaId) => {
    setSelectedArea(areaId);
    setSelectedCategory("all");
    setExpandedAreas((prev) => ({ ...prev, [areaId]: true }));
    setMobileCategoriesOpen(false);
    resetListScroll();
  };

  const handleSelectSubcategory = (areaId: AreaId, categoryName: string) => {
    setSelectedArea(areaId);
    setSelectedCategory(categoryName);
    setExpandedAreas((prev) => ({ ...prev, [areaId]: true }));
    setMobileCategoriesOpen(false);
    resetListScroll();
  };

  const toggleAreaAccordion = (areaId: AreaId) => {
    setExpandedAreas((prev) => ({ ...prev, [areaId]: !prev[areaId] }));
  };

  const handleAddCustomProduct = () => {
    const clean = query.trim();
    if (!clean) return;
    const customId = `custom:${normalizeText(clean).replace(/\s+/g, "-")}`;
    addQuoteProduct(customId, "consulta", {
      name: clean,
      categoryLabel: "Producto a consultar",
      color: "#0d7c8c",
    });
    setQuery("");
    resetListScroll();
    searchInputRef.current?.focus();
  };

  const activeAreaGroup =
    selectedArea !== "all" ? areaTree.find((g) => g.id === selectedArea) ?? null : null;

  const activeContextLabel =
    selectedCategory !== "all"
      ? selectedCategory
      : activeAreaGroup
        ? activeAreaGroup.label
        : `Resultados para “${query.trim()}”`;

  const whatsappUrl = buildWhatsAppQuoteUrl(quote, requesterName);

  const renderAreaAccordionList = () => (
    <div className="divide-y divide-[#082229]/[0.06]">
      {areaTree.map((group) => {
        const isExpanded = expandedAreas[group.id];
        const isAreaActive = selectedArea === group.id;
        const Icon = group.icon;

        return (
          <div key={group.id} className="py-1.5 first:pt-0 last:pb-0">
            <div
              className={`flex items-center gap-1 rounded-2xl p-1 transition-colors ${
                isAreaActive
                  ? "bg-[#082229]/[0.055]"
                  : "hover:bg-[#082229]/[0.03]"
              }`}
            >
              <button
                type="button"
                onClick={() => handleSelectArea(group.id)}
                className="group flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-xl px-1.5 py-1.5 text-left"
              >
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ${
                    isAreaActive
                      ? "bg-gradient-to-br from-[#2EAAB8] to-[#85AF3D] text-white shadow-[0_6px_14px_rgba(46,170,184,0.28)]"
                      : "bg-[#F2F6F7] text-[#163840]/75 group-hover:bg-white group-hover:text-[#082229]"
                  }`}
                >
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                  <p
                    className={`truncate text-[13.5px] leading-tight ${
                      isAreaActive
                        ? "font-extrabold text-[#082229]"
                        : "font-semibold text-[#163840]"
                    }`}
                  >
                    {group.label}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] font-medium text-[#163840]/55 tabular-nums">
                    {group.subcategories.length}{" "}
                    {group.subcategories.length === 1 ? "línea" : "líneas"} · {group.total}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => toggleAreaAccordion(group.id)}
                aria-expanded={isExpanded}
                aria-label={`${isExpanded ? "Contraer" : "Expandir"} ${group.label}`}
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#163840]/45 transition hover:bg-[#082229]/[0.06] hover:text-[#082229]"
              >
                <ChevronRight
                  className={`h-4 w-4 transition-transform duration-200 ${
                    isExpanded ? "rotate-90 text-[#082229]" : ""
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>

            <div
              className={`grid transition-[grid-template-rows,opacity] duration-200 ease-out ${
                isExpanded ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div className="space-y-0.5 px-1.5 pb-2 pt-1.5">
                  {group.subcategories.map((sub) => {
                    const subActive = selectedCategory === sub.name;
                    return (
                      <button
                        key={sub.name}
                        type="button"
                        onClick={() => handleSelectSubcategory(group.id, sub.name)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-1.5 text-left text-[12.5px] transition ${
                          subActive
                            ? "bg-[#082229] font-semibold text-white shadow-[0_4px_12px_rgba(8,34,41,0.18)]"
                            : "font-medium text-[#163840]/85 hover:bg-[#082229]/[0.05] hover:text-[#082229]"
                        }`}
                      >
                        <span className="truncate">{sub.name}</span>
                        <span
                          className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                            subActive ? "text-[#a3e635]" : "text-[#163840]/45"
                          }`}
                        >
                          {sub.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const renderQuotePanelContent = (isMobileSheet = false) => (
    <div className="relative flex h-full flex-col overflow-hidden">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/45 to-transparent"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 h-44 w-44 rounded-full bg-cyan-400/10 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-16 -left-16 h-44 w-44 rounded-full bg-[#85AF3D]/10 blur-3xl"
      />

      {/* Encabezado limpio coherente con Líneas clínicas */}
      <div className="relative flex shrink-0 items-center justify-between gap-2 border-b border-white/[0.08] px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-lg font-extrabold leading-tight tracking-tight text-white">
            Mi{" "}
            <span className="bg-gradient-to-r from-[#38bdf8] via-[#4ade80] to-[#a3e635] bg-clip-text text-transparent">
              cotización
            </span>
          </h2>
          <p className="mt-0.5 text-xs font-medium text-teal-100/60 tabular-nums">
            {quoteStats.totalUnits === 0
              ? "Sin productos seleccionados"
              : `${quoteStats.uniqueProducts} ${
                  quoteStats.uniqueProducts === 1 ? "producto" : "productos"
                } · ${quoteStats.totalUnits} ${
                  quoteStats.totalUnits === 1 ? "unidad" : "unidades"
                }`}
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              clearQuote();
              setRequesterName("");
            }}
            disabled={quote.items.length === 0 && requesterName.trim().length === 0}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl border border-white/12 bg-white/[0.06] px-2.5 text-xs font-semibold text-teal-100/80 transition hover:border-red-400/45 hover:bg-red-500/15 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-white/12 disabled:hover:bg-white/[0.06] disabled:hover:text-teal-100/80"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Vaciar
          </button>
          {isMobileSheet && (
            <button
              type="button"
              onClick={() => setMobileQuoteOpen(false)}
              aria-label="Cerrar cotización"
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/10 text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Lista compacta tipo ticket de pedido (1 fila por producto, sin cajas vacías) */}
      <div className="prosalud-scroll-dark relative flex-1 overflow-y-auto px-3 py-2">
        {quote.items.length === 0 ? (
          <div className="flex h-full min-h-[180px] flex-col items-center justify-center px-5 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/[0.07] text-cyan-300">
              <FlaskConical className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-bold text-white">Arma tu pedido</p>
            <p className="mt-1 max-w-[230px] text-xs leading-relaxed text-teal-100/60">
              Agrega reactivos o insumos desde el catálogo y envíalos en un mensaje listo por
              WhatsApp.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-white/[0.07]">
            {quote.items.map((item) => {
              const fallback = stats.quoteProducts.find((p) => p.id === item.productId);
              const label = item.name ?? fallback?.name ?? item.productId;
              const cat = item.categoryLabel ?? fallback?.categoryName;
              const dotColor = item.color ?? fallback?.color ?? "#38bdf8";
              return (
                <li
                  key={item.productId}
                  className="group flex items-center justify-between gap-2.5 rounded-xl px-2 py-2.5 transition hover:bg-white/[0.04]"
                >
                  <div className="min-w-0 flex-1">
                    <p
                      title={label}
                      className="truncate text-[13px] font-semibold leading-snug text-white"
                    >
                      {label}
                    </p>
                    {cat && (
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-teal-200/55">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span className="truncate">{cat}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <div className="inline-flex h-7 items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.07] px-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuoteQuantity(item.productId, -1)}
                        aria-label={`Restar uno de ${label}`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-teal-100/80 transition hover:bg-white/15 hover:text-white"
                      >
                        <Minus className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <span className="min-w-5 text-center text-xs font-bold tabular-nums text-white">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuoteQuantity(item.productId, 1)}
                        aria-label={`Sumar uno de ${label}`}
                        className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#a3e635] transition hover:bg-white/15"
                      >
                        <Plus className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => removeQuoteProduct(item.productId)}
                      aria-label={`Quitar ${label}`}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-white/35 transition hover:bg-red-500/15 hover:text-red-300"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Pie fijo: resumen + nombre opcional + Enviar por WhatsApp */}
      <div className="relative shrink-0 space-y-2.5 border-t border-white/[0.08] bg-[#05141B]/65 p-4">
        {quoteStats.totalUnits > 0 && (
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-teal-100/65">Total seleccionado</span>
            <span className="font-extrabold tabular-nums text-[#a3e635]">
              {quoteStats.totalUnits} {quoteStats.totalUnits === 1 ? "unidad" : "unidades"}
            </span>
          </div>
        )}

        <input
          id={isMobileSheet ? "quote-requester-mobile" : "quote-requester-desktop"}
          name="requesterName"
          type="text"
          value={requesterName}
          onChange={(e) => setRequesterName(e.target.value)}
          placeholder="Tu nombre o laboratorio (opcional)"
          aria-label="Tu nombre o laboratorio"
          className="h-10 w-full rounded-xl border border-white/12 bg-white/[0.06] px-3.5 text-xs text-white placeholder:text-teal-100/45 outline-none transition focus:border-cyan-300/60 focus:bg-white/10"
        />
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#85AF3D] to-[#6E9B2D] px-4 text-sm font-bold text-white shadow-[0_10px_24px_rgba(133,175,61,0.34)] transition hover:brightness-105 active:scale-[0.99]"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span>
            {quoteStats.totalUnits > 0
              ? `Enviar por WhatsApp (${quoteStats.totalUnits})`
              : "Enviar por WhatsApp"}
          </span>
        </a>
      </div>
    </div>
  );

  return (
    <div className="relative z-20 flex h-[100dvh] flex-col overflow-hidden bg-gradient-to-br from-[#D4E7E8] via-[#D2E6DC] to-[#D4E6C6] pt-[74px] sm:pt-[84px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_86%_12%,rgba(26,107,120,0.22),transparent_68%),radial-gradient(ellipse_58%_52%_at_12%_86%,rgba(133,175,61,0.26),transparent_66%)]"
      />

      {/* Contenedor flotante centrado con 3 paneles redondeados */}
      <div className="relative mx-auto flex min-h-0 w-full max-w-[1480px] flex-1 gap-3.5 px-3 pb-2 pt-1 sm:px-5 lg:pb-4">
        {/* ZONA 1 (ESCRITORIO): 4 áreas colapsables con diseño editorial */}
        <aside
          aria-label="Áreas y categorías del catálogo"
          className="hidden shrink-0 flex-col overflow-hidden rounded-3xl border border-white/90 bg-white/82 shadow-[0_16px_38px_rgba(8,34,41,0.08)] backdrop-blur-xl lg:flex lg:w-[272px] xl:w-[288px]"
        >
          <div className="shrink-0 border-b border-[#082229]/8 px-5 py-4">
            <h2 className="text-lg font-extrabold leading-tight tracking-tight text-[#082229]">
              Líneas{" "}
              <span className="bg-gradient-to-r from-[#0284c7] via-[#0d9488] to-[#65a30d] bg-clip-text text-transparent">
                clínicas
              </span>
            </h2>
            <p className="mt-0.5 text-xs font-medium text-[#163840]/60">
              Filtra por área o marca
            </p>
          </div>

          <nav className="prosalud-scroll flex-1 overflow-y-auto p-3">
            {renderAreaAccordionList()}
          </nav>
        </aside>

        {/* ZONA 2 (CENTRO): Buscador fijo + Entrada guiada / Filas virtualizadas */}
        <section
          aria-label="Buscador y productos"
          className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-3xl border border-white/95 bg-white/90 shadow-[0_18px_44px_rgba(8,34,41,0.09)] backdrop-blur-xl"
        >
          {/* Barra superior fija */}
          <div className="shrink-0 border-b border-[#082229]/8 bg-white/85 px-3 py-2.5 sm:px-4">
            <div className="flex items-center gap-2">
              {/* Buscador multi-palabra a ancho completo en móvil */}
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#0d7c8c]"
                  aria-hidden="true"
                />
                <input
                  id="catalog-search"
                  name="q"
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    resetListScroll();
                  }}
                  placeholder="Buscar producto o marca..."
                  aria-label="Buscar productos por nombre o marca"
                  className="h-11 w-full rounded-2xl border border-[#082229]/12 bg-[#F4FAFA] pl-10 pr-9 text-sm font-medium text-[#082229] placeholder:text-[#163840]/50 outline-none transition focus:border-[#0d7c8c] focus:bg-white focus:ring-2 focus:ring-[#35A7B4]/20 lg:h-10 [&::-webkit-search-cancel-button]:hidden"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      resetListScroll();
                      searchInputRef.current?.focus();
                    }}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#163840]/60 transition hover:bg-[#082229]/10 hover:text-[#082229]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Barra móvil de filtro activo + desplegable animado de áreas (solo al navegar resultados) */}
            {!isIdleView && (
              <div className="mt-2.5 flex items-center justify-between gap-2 lg:hidden">
                <button
                  type="button"
                  onClick={() => setMobileCategoriesOpen((prev) => !prev)}
                  aria-expanded={mobileCategoriesOpen}
                  className={`inline-flex h-9 min-w-0 max-w-[65%] cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-xs font-bold transition ${
                    mobileCategoriesOpen || selectedArea !== "all" || selectedCategory !== "all"
                      ? "border-[#0d7c8c]/50 bg-[#E8F6F7] text-[#082229]"
                      : "border-[#082229]/12 bg-white text-[#082229]"
                  }`}
                >
                  <SlidersHorizontal
                    className="h-3.5 w-3.5 shrink-0 text-[#0d7c8c]"
                    aria-hidden="true"
                  />
                  <span className="truncate">
                    {selectedCategory !== "all"
                      ? selectedCategory
                      : activeAreaGroup
                        ? activeAreaGroup.label
                        : "Áreas"}
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform duration-200 ${
                      mobileCategoriesOpen ? "rotate-180" : ""
                    }`}
                    aria-hidden="true"
                  />
                </button>

                <div className="flex shrink-0 items-center gap-1.5">
                  <span className="text-[11px] font-semibold tabular-nums text-[#163840]/55">
                    {filteredProducts.length} prod.
                  </span>
                  <button
                    type="button"
                    onClick={goToGuidedHome}
                    className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-xl bg-[#082229]/[0.06] px-2.5 text-[11.5px] font-bold text-[#082229] transition hover:bg-[#082229]/12"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                    Limpiar
                  </button>
                </div>
              </div>
            )}

            {/* Panel desplegable animado de 4 áreas en móvil */}
            <div
              aria-hidden={!mobileCategoriesOpen}
              inert={!mobileCategoriesOpen}
              className={`grid origin-top transition-[grid-template-rows,opacity,margin] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none lg:hidden ${
                mobileCategoriesOpen
                  ? "mt-2.5 grid-rows-[1fr] opacity-100"
                  : "mt-0 grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div className="prosalud-scroll max-h-[50vh] overflow-y-auto rounded-2xl border border-[#082229]/10 bg-[#F4FAFA] p-2">
                  {renderAreaAccordionList()}
                </div>
              </div>
            </div>
          </div>

          {/* CONTENIDO CENTRAL: Cabecera de contexto en escritorio (>=1024px) */}
          {!isIdleView && (
            <div className="hidden shrink-0 border-b border-[#082229]/8 bg-white/70 px-4 py-2.5 sm:px-5 lg:block">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-baseline gap-2">
                  <h2 className="truncate text-sm font-extrabold tracking-tight text-[#082229]">
                    {activeContextLabel}
                  </h2>
                  <span className="shrink-0 text-xs font-semibold tabular-nums text-[#163840]/50">
                    {filteredProducts.length}{" "}
                    {filteredProducts.length === 1 ? "producto" : "productos"}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={goToGuidedHome}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#163840]/65 transition hover:bg-[#082229]/[0.06] hover:text-[#082229]"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Limpiar
                </button>
              </div>
            </div>
          )}

          <div ref={listViewportRef} className="prosalud-scroll flex-1 overflow-y-auto">
            {isIdleView ? (
              <>
                {/* MÓVIL (<1024px): Explorador interactivo de las 4 áreas clínicas sin pantalla vacía */}
                <div className="p-3.5 sm:p-4 lg:hidden">
                  <div className="mb-3.5">
                    <h2 className="text-lg font-extrabold leading-tight tracking-tight text-[#082229]">
                      Líneas{" "}
                      <span className="bg-gradient-to-r from-[#0284c7] via-[#0d9488] to-[#65a30d] bg-clip-text text-transparent">
                        clínicas
                      </span>
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-[#163840]/65">
                      Elige un área para desplegar sus marcas o busca directo arriba.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {areaTree.map((group) => {
                      const isExpanded = expandedAreas[group.id];
                      const Icon = group.icon;
                      return (
                        <div
                          key={group.id}
                          className={`overflow-hidden rounded-2xl border transition-colors ${
                            isExpanded
                              ? "border-[#0d7c8c]/35 bg-[#F3FAFA] shadow-[0_6px_18px_rgba(13,124,140,0.08)]"
                              : "border-[#082229]/[0.09] bg-white shadow-[0_2px_10px_rgba(8,34,41,0.03)]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleAreaAccordion(group.id)}
                            aria-expanded={isExpanded}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 px-3.5 py-3 text-left"
                          >
                            <span className="flex min-w-0 items-center gap-3">
                              <span
                                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-[0_6px_14px_rgba(8,34,41,0.14)]"
                                style={{
                                  background: `linear-gradient(135deg, ${group.color}, #0d7c8c)`,
                                }}
                              >
                                <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                              </span>
                              <span className="min-w-0">
                                <span className="block truncate text-sm font-extrabold leading-tight text-[#082229]">
                                  {group.label}
                                </span>
                                <span className="mt-0.5 block truncate text-[11.5px] font-medium text-[#163840]/60 tabular-nums">
                                  {group.subcategories.length}{" "}
                                  {group.subcategories.length === 1 ? "línea" : "líneas"} ·{" "}
                                  {group.total} productos
                                </span>
                              </span>
                            </span>

                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-all duration-200 ${
                                isExpanded
                                  ? "border-[#0d7c8c]/30 bg-white text-[#0d7c8c]"
                                  : "border-[#082229]/10 bg-[#F6FAFA] text-[#163840]/55"
                              }`}
                            >
                              <ChevronDown
                                className={`h-4 w-4 transition-transform duration-200 ${
                                  isExpanded ? "rotate-180" : ""
                                }`}
                                aria-hidden="true"
                              />
                            </span>
                          </button>

                          <div
                            aria-hidden={!isExpanded}
                            inert={!isExpanded}
                            className={`grid transition-[grid-template-rows,opacity] duration-250 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                              isExpanded
                                ? "grid-rows-[1fr] opacity-100"
                                : "grid-rows-[0fr] opacity-0"
                            }`}
                          >
                            <div className="overflow-hidden">
                              <div className="border-t border-[#082229]/[0.07] px-3 pb-3 pt-2.5">
                                <button
                                  type="button"
                                  onClick={() => handleSelectArea(group.id)}
                                  className="mb-2 flex w-full cursor-pointer items-center justify-between rounded-xl bg-[#082229] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#0d7c8c]"
                                >
                                  <span>Ver todo en {group.label}</span>
                                  <span className="tabular-nums text-[#a3e635]">{group.total}</span>
                                </button>

                                <div className="space-y-1.5">
                                  {group.subcategories.map((sub) => (
                                    <button
                                      key={sub.name}
                                      type="button"
                                      onClick={() => handleSelectSubcategory(group.id, sub.name)}
                                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#082229]/[0.08] bg-white px-3 py-2.5 text-left text-[13px] font-semibold text-[#082229] transition hover:border-[#0d7c8c]/45 hover:bg-[#F7FCFC]"
                                    >
                                      <span className="truncate">{sub.name}</span>
                                      <span className="shrink-0 text-xs font-bold tabular-nums text-[#0d7c8c]">
                                        {sub.count}
                                      </span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* ESCRITORIO (>=1024px): Estado inicial limpio junto al panel izquierdo */}
                <div className="hidden h-full flex-col items-center justify-center px-6 py-12 text-center lg:flex">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F4F5] text-[#0d7c8c]">
                    <Search className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <p className="mt-3.5 text-base font-extrabold tracking-tight text-[#082229]">
                    Busca un producto o elige una categoría
                  </p>
                  <p className="mt-1.5 max-w-md text-xs leading-relaxed text-[#163840]/70">
                    Escribe arriba por nombre o marca (ej. urico biome) o selecciona un área clínica
                    a la izquierda.
                  </p>
                </div>
              </>
            ) : filteredProducts.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
                <p className="text-base font-bold text-[#082229]">
                  No encontramos coincidencias
                  {query.trim() ? ` para “${query.trim()}”` : ""}
                </p>
                <p className="mt-1 max-w-md text-xs text-[#163840]/70">
                  {query.trim()
                    ? "Puedes agregarlo directamente a tu lista como producto a consultar y te confirmamos disponibilidad por WhatsApp."
                    : "Prueba seleccionando otra área o categoría."}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  {query.trim().length > 0 && (
                    <button
                      type="button"
                      onClick={handleAddCustomProduct}
                      className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-[#082229] px-5 text-xs font-bold text-white shadow-sm transition hover:bg-[#0d7c8c]"
                    >
                      <Plus className="h-4 w-4 text-[#a3e635]" aria-hidden="true" />
                      Agregar &ldquo;{query.trim()}&rdquo; como producto a consultar
                    </button>
                  )}
                  {(selectedArea !== "all" || selectedCategory !== "all") && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedArea("all");
                        setSelectedCategory("all");
                        resetListScroll();
                      }}
                      className="h-10 cursor-pointer rounded-full border border-[#082229]/15 bg-white px-4 text-xs font-bold text-[#082229] transition hover:border-[#0d7c8c]"
                    >
                      Buscar en todo el catálogo
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="divide-y divide-[#082229]/[0.07] lg:grid lg:grid-cols-3 lg:gap-3 lg:divide-y-0 lg:p-4">
                {paginatedProducts.map((product, idx) => {
                  const isMiddleCol = idx % 3 === 1;
                  const isEvenMobile = idx % 2 === 1;
                  const hideCategoryOnMobile = selectedCategory !== "all";
                  const qty = quantityByProduct.get(product.id) ?? 0;
                  const added = qty > 0;
                  return (
                    <article
                      key={product.id}
                      className={`relative flex flex-row items-center justify-between gap-3 px-3.5 py-2.5 transition-colors duration-200 lg:min-h-[138px] lg:flex-col lg:items-stretch lg:justify-between lg:gap-0 lg:rounded-2xl lg:border lg:p-3.5 lg:transition-all ${
                        added
                          ? "bg-[#E2F4F6] before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r-full before:bg-[#0d7c8c] lg:border-[#0d7c8c] lg:bg-[#DFF2F5] lg:shadow-[0_8px_22px_rgba(13,124,140,0.14)] lg:ring-1 lg:ring-[#0d7c8c]/25 lg:before:hidden"
                          : isMiddleCol
                            ? `${isEvenMobile ? "bg-[#F8FCFC]/75" : "bg-white"} lg:border-[#35A7B4]/22 lg:bg-gradient-to-br lg:from-[#ECF7FA] lg:via-[#F2FAFC] lg:to-[#F7FCFD] lg:shadow-[0_2px_10px_rgba(13,124,140,0.04)] lg:hover:border-[#0d7c8c]/45 lg:hover:shadow-[0_10px_24px_rgba(8,34,41,0.08)]`
                            : `${isEvenMobile ? "bg-[#F8FCFC]/75" : "bg-white"} lg:border-[#082229]/[0.09] lg:bg-white lg:shadow-[0_2px_10px_rgba(8,34,41,0.03)] lg:hover:border-[#0d7c8c]/40 lg:hover:shadow-[0_10px_24px_rgba(8,34,41,0.08)]`
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 flex-col-reverse lg:flex-none lg:flex-col">
                        <div
                          className={`items-center justify-between gap-2 lg:mt-0 lg:flex ${
                            hideCategoryOnMobile ? "hidden" : "mt-0.5 flex"
                          }`}
                        >
                          <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-[#163840]/65">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{ backgroundColor: product.color }}
                            />
                            <span className="truncate">{product.categoryName}</span>
                          </span>

                          {added && (
                            <span className="hidden shrink-0 rounded-full bg-[#082229] px-2 py-0.5 text-[10px] font-bold tabular-nums text-[#a3e635] lg:inline-block">
                              {qty} u.
                            </span>
                          )}
                        </div>

                        <h3
                          title={product.name}
                          className="line-clamp-2 text-[13.5px] font-semibold leading-snug text-[#082229] lg:mt-2 lg:font-bold"
                        >
                          {product.name}
                        </h3>
                      </div>

                      <div className="shrink-0 lg:pt-2">
                        {!added ? (
                          <button
                            type="button"
                            onClick={() =>
                              addQuoteProduct(product.id, product.areaId, {
                                name: product.name,
                                categoryLabel: product.categoryName,
                                color: product.color,
                              })
                            }
                            aria-label={`Agregar ${product.name}`}
                            className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center gap-1 rounded-full bg-[#E6F5F7] text-xs font-bold text-[#0b5e6b] transition hover:bg-[#082229] hover:text-white active:scale-95 lg:h-8.5 lg:w-full lg:rounded-xl lg:border lg:border-[#082229]/12 lg:text-[#082229] lg:hover:border-[#082229] ${
                              isMiddleCol ? "lg:bg-white/90" : "lg:bg-[#F6FAFA]"
                            }`}
                          >
                            <Plus className="h-4 w-4 lg:h-3.5 lg:w-3.5" aria-hidden="true" />
                            <span className="hidden lg:inline">Agregar</span>
                          </button>
                        ) : (
                          <div className="inline-flex h-9 items-center justify-between gap-1 rounded-full bg-[#082229] px-1 text-white shadow-xs lg:h-8.5 lg:w-full lg:gap-0 lg:rounded-xl lg:border lg:border-[#0d7c8c]/35 lg:bg-white lg:text-[#082229] lg:shadow-2xs">
                            <button
                              type="button"
                              onClick={() => updateQuoteQuantity(product.id, -1)}
                              aria-label={`Restar ${product.name}`}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/12 text-white transition hover:bg-red-500/25 hover:text-red-200 lg:h-6.5 lg:w-6.5 lg:rounded-lg lg:bg-[#F4FAFA] lg:text-[#082229] lg:hover:bg-red-50 lg:hover:text-red-600"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <span className="min-w-5 text-center text-xs font-extrabold tabular-nums text-white lg:min-w-4 lg:text-[#082229]">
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
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#85AF3D] text-white transition hover:brightness-110 lg:h-6.5 lg:w-6.5 lg:rounded-lg lg:bg-[#082229] lg:hover:bg-[#0d7c8c]"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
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

          {/* Barra fija de paginación al pie del panel central */}
          {!isIdleView && totalPages > 1 && (
            <div className="shrink-0 border-t border-[#082229]/8 bg-white/90 px-3.5 py-2 sm:px-5 sm:py-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold tabular-nums text-[#163840]/65">
                  <span className="hidden sm:inline">Mostrando </span>
                  {pageRangeStart}–{pageRangeEnd} de {filteredProducts.length}
                </span>

                <nav aria-label="Paginación del catálogo" className="inline-flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => goToPage(safePage - 1)}
                    disabled={safePage <= 1}
                    aria-label="Página anterior"
                    className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center gap-1 rounded-full border border-[#082229]/12 bg-white text-xs font-semibold text-[#082229] transition hover:border-[#0d7c8c]/50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-auto sm:rounded-xl sm:px-2.5"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden sm:inline">Anterior</span>
                  </button>

                  {visiblePageNumbers.map((token, idx) =>
                    token === "ellipsis" ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1 text-xs font-semibold text-[#163840]/45 sm:px-1.5"
                      >
                        …
                      </span>
                    ) : (
                      <button
                        key={token}
                        type="button"
                        onClick={() => goToPage(token)}
                        aria-current={token === safePage ? "page" : undefined}
                        className={`inline-flex h-8.5 min-w-8.5 cursor-pointer items-center justify-center rounded-full px-2 text-xs font-bold tabular-nums transition sm:h-8 sm:min-w-8 sm:rounded-xl ${
                          token === safePage
                            ? "bg-[#082229] text-white shadow-2xs"
                            : "text-[#163840]/80 hover:bg-[#082229]/[0.06] hover:text-[#082229]"
                        }`}
                      >
                        {token}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    onClick={() => goToPage(safePage + 1)}
                    disabled={safePage >= totalPages}
                    aria-label="Página siguiente"
                    className="inline-flex h-8.5 w-8.5 cursor-pointer items-center justify-center gap-1 rounded-full border border-[#082229]/12 bg-white text-xs font-semibold text-[#082229] transition hover:border-[#0d7c8c]/50 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-auto sm:rounded-xl sm:px-2.5"
                  >
                    <span className="hidden sm:inline">Siguiente</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </nav>
              </div>
            </div>
          )}
        </section>

        {/* ZONA 3 (ESCRITORIO): Tarjeta flotante oscura "Mi cotización" */}
        <aside
          aria-label="Mi cotización"
          className="hidden shrink-0 flex-col overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-br from-[#061820] via-[#0A2732] to-[#0E3642] text-white shadow-[0_22px_50px_rgba(6,22,28,0.24)] lg:flex lg:w-[325px] xl:w-[350px]"
        >
          {renderQuotePanelContent(false)}
        </aside>
      </div>

      {/* MÓVIL: Barra inferior flotante en flujo flex (nunca tapa paginación ni el último producto) */}
      <div className="relative z-30 shrink-0 px-3 pb-[calc(0.625rem+env(safe-area-inset-bottom))] pt-1 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileQuoteOpen(true)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-white/12 bg-gradient-to-r from-[#061820] via-[#0A2732] to-[#0E3642] px-3.5 py-2.5 text-white shadow-[0_12px_28px_rgba(4,17,22,0.3)] transition active:scale-[0.99]"
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 text-[#a3e635]">
              <ClipboardList className="h-4.5 w-4.5" aria-hidden="true" />
              {quoteStats.totalUnits > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-[#85AF3D] px-1 text-[10px] font-extrabold tabular-nums text-white shadow-xs">
                  {quoteStats.totalUnits}
                </span>
              )}
            </span>
            <span className="min-w-0 text-left">
              <span className="block truncate text-[13.5px] font-extrabold leading-tight">
                Mi cotización
                {quoteStats.uniqueProducts > 0 ? ` (${quoteStats.uniqueProducts})` : ""}
              </span>
              <span className="block truncate text-[11px] text-teal-200/75 tabular-nums">
                {quoteStats.totalUnits === 0
                  ? "Agrega productos para cotizar"
                  : `${quoteStats.totalUnits} ${
                      quoteStats.totalUnits === 1 ? "unidad" : "unidades"
                    } · Enviar por WhatsApp`}
              </span>
            </span>
          </span>
          <span
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              quoteStats.totalUnits > 0
                ? "bg-[#85AF3D] text-white shadow-[0_6px_16px_rgba(133,175,61,0.32)]"
                : "border border-white/15 bg-white/10 text-white"
            }`}
          >
            Ver pedido
          </span>
        </button>
      </div>

      {/* MÓVIL: Panel deslizable animado de Mi cotización */}
      <div
        role="dialog"
        aria-modal={mobileQuoteOpen}
        aria-hidden={!mobileQuoteOpen}
        inert={!mobileQuoteOpen}
        aria-label="Mi cotización"
        className={`fixed inset-0 z-50 flex items-end transition-opacity duration-300 ease-out motion-reduce:transition-none lg:hidden ${
          mobileQuoteOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      >
        <button
          type="button"
          aria-label="Cerrar cotización"
          onClick={() => setMobileQuoteOpen(false)}
          className="fixed inset-0 bg-[#041116]/65 backdrop-blur-xs"
        />
        <div
          className={`relative z-10 flex h-[84dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/15 bg-gradient-to-br from-[#061820] via-[#0A2732] to-[#0E3642] text-white shadow-2xl transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
            mobileQuoteOpen ? "translate-y-0" : "translate-y-full"
          }`}
        >
          <span
            aria-hidden="true"
            className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-white/20"
          />
          <div className="min-h-0 flex-1">{renderQuotePanelContent(true)}</div>
        </div>
      </div>
    </div>
  );
}
