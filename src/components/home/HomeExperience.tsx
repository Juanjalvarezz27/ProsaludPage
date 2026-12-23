"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Activity,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Dna,
  Droplets,
  FlaskConical,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Microscope,
  Minus,
  Package,
  Phone,
  Plus,
  Search,
  Stethoscope,
  TestTube2,
  X,
} from "lucide-react";
import { BRAND_COLORS } from "@/data/catalog";
import { setVialTarget } from "@/lib/vial-store";
import {
  addQuoteProduct,
  buildWhatsAppQuoteUrl,
  getQuoteStats,
  updateQuoteQuantity,
  useQuoteStore,
} from "@/lib/quote-store";
import type { HeroCatalogStats, NeonQuoteProduct } from "@/lib/neon-stats";

const HERO_WHATSAPP_URL = `https://wa.me/584122230842?text=${encodeURIComponent(
  "Hola ProSalud, quisiera información sobre sus productos."
)}`;
const INSTAGRAM_URL = "https://www.instagram.com/prosalud.vzla/";
const GOOGLE_MAPS_URL = "https://maps.app.goo.gl/bSvUoRPk3cmMiqcM9";

interface FaqItem {
  question: string;
  shortPrompt: string;
  answer: string;
  icon: typeof ClipboardList;
}

const FAQS: FaqItem[] = [
  {
    question: "¿Cómo solicito una cotización?",
    shortPrompt: "¿Cómo pido una cotización?",
    answer:
      "Busca los productos en el catálogo, agrégalos a tu lista y envíala directamente por WhatsApp. También puedes escribirnos al 0412-2230842.",
    icon: ClipboardList,
  },
  {
    question: "¿Qué líneas de productos manejan?",
    shortPrompt: "¿Qué líneas de producto manejan?",
    answer:
      "Reactivos para laboratorios clínicos, pruebas rápidas y ELISA, equipos, instrumental, pipetas, material descartable, insumos médicos y artículos odontológicos.",
    icon: FlaskConical,
  },
  {
    question: "¿Dónde están ubicados y cuál es el horario?",
    shortPrompt: "¿Dónde están y qué horario tienen?",
    answer:
      "Estamos en Valera, estado Trujillo, con atención directa de 8:00 a.m. a 6:00 p.m. Puedes abrir nuestra ubicación exacta en Google Maps.",
    icon: MapPin,
  },
  {
    question: "¿Y si necesito un producto que no veo en la lista?",
    shortPrompt: "¿Y si busco otro producto?",
    answer:
      "Escríbenos por WhatsApp al 0412-2230842 con el nombre o referencia que buscas y te confirmamos disponibilidad.",
    icon: Search,
  },
];

const EXPRESS_RESULTS_LIMIT = 8;
const DIRECTORY_PREVIEW_LIMIT = 12;
const GALLERY_SLIDES = [
  { src: "/gallery/normalized/01-replacement.jpg", label: "Fibrinógeno", tag: "Coagulación", query: "Fibrinogeno" },
  { src: "/gallery/normalized/02-replacement.jpg", label: "Coagulación", tag: "Hematología", query: "Coagulacion" },
  { src: "/gallery/normalized/03-replacement.jpg", label: "Transaminasas", tag: "Química clínica", query: "Transaminasa" },
  { src: "/gallery/normalized/04-replacement.jpg", label: "Citomegalovirus", tag: "Pruebas ELISA", query: "Citomegalovirus" },
  { src: "/gallery/normalized/05-tiras.jpg", label: "Tiras reactivas", tag: "Uroanálisis", query: "Tiras" },
  { src: "/gallery/normalized/06-replacement.jpg", label: "CKNAC", tag: "Química clínica", query: "CKNAC" },
  { src: "/gallery/normalized/07-replacement.jpg", label: "LH", tag: "Pruebas ELISA", query: "LH" },
  { src: "/gallery/normalized/08-replacement.jpg", label: "CRP Latex", tag: "Serología", query: "CRP" },
  { src: "/gallery/normalized/09-replacement.jpg", label: "Triglicéridos", tag: "Química clínica", query: "Trigliceridos" },
  { src: "/gallery/normalized/10-replacement.jpg", label: "TGP / TGO", tag: "Química clínica", query: "TGP" },
  { src: "/gallery/normalized/11-replacement.jpg", label: "LH", tag: "Pruebas ELISA", query: "LH" },
  { src: "/gallery/normalized/12-replacement.jpg", label: "Urea", tag: "Química clínica", query: "Urea" },
  { src: "/gallery/normalized/13-replacement.jpg", label: "Cloruro de Calcio", tag: "Coagulación", query: "Cloruro" },
] as const;
interface FeaturedArea {
  id: string;
  title: string;
  subtitle: string;
  countLabel: string;
  color: string;
  accentText: string;
  icon: typeof FlaskConical;
}

const QUOTE_AREA_FILTERS: Array<{
  id: "all" | NeonQuoteProduct["areaId"];
  label: string;
}> = [
  { id: "all", label: "Todos" },
  { id: "reactivos", label: "Reactivos" },
  { id: "elisa", label: "ELISA" },
  { id: "rapidas", label: "Pruebas rápidas" },
  { id: "equipos", label: "Equipos e insumos" },
];

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function getCategoryIcon(categoryName: string) {
  const name = normalizeSearch(categoryName);
  if (name.includes("elisa") || name.includes("prueba")) return "test";
  if (name.includes("hemato") || name.includes("coagul") || name.includes("banco")) return "dna";
  if (name.includes("liquid") || name.includes("tira") || name.includes("uro")) return "droplets";
  if (name.includes("equipo") || name.includes("instrument")) return "microscope";
  if (name.includes("pipeta") || name.includes("vidrio")) return "flask";
  if (name.includes("agar") || name.includes("micro")) return "package";
  if (name.includes("vet") || name.includes("veter")) return "stethoscope";
  return "activity";
}

function CategoryGlyph({ name, color }: { name: string; color: string }) {
  const icon = getCategoryIcon(name);
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/80 shadow-[0_6px_16px_rgba(8,34,41,0.10)]"
      style={{ backgroundColor: `${color}18`, color }}
    >
      {icon === "test" && <TestTube2 className="h-5 w-5" strokeWidth={2} />}
      {icon === "dna" && <Dna className="h-5 w-5" strokeWidth={2} />}
      {icon === "droplets" && <Droplets className="h-5 w-5" strokeWidth={2} />}
      {icon === "microscope" && <Microscope className="h-5 w-5" strokeWidth={2} />}
      {icon === "flask" && <FlaskConical className="h-5 w-5" strokeWidth={2} />}
      {icon === "package" && <Package className="h-5 w-5" strokeWidth={2} />}
      {icon === "stethoscope" && <Stethoscope className="h-5 w-5" strokeWidth={2} />}
      {icon === "activity" && <Activity className="h-5 w-5" strokeWidth={2} />}
    </span>
  );
}

function FeaturedProducts() {
  const railRef = useRef<HTMLDivElement>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const scrollCards = (direction: number) => {
    const rail = railRef.current;
    if (!rail) return;

    const cards = Array.from(rail.querySelectorAll("a"));
    if (cards.length === 0) return;

    const railLeft = rail.scrollLeft;
    const railViewportCenter = railLeft + rail.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    cards.forEach((card, index) => {
      const element = card as HTMLElement;
      const cardCenter = element.offsetLeft + element.offsetWidth / 2;
      const distance = Math.abs(cardCenter - railViewportCenter);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    const nextIndex =
      direction > 0
        ? Math.min(cards.length - 1, closestIndex + 1)
        : Math.max(0, closestIndex - 1);
    const nextCard = cards[nextIndex] as HTMLElement;
    rail.scrollTo({
      left: nextIndex === cards.length - 1
        ? rail.scrollWidth - rail.clientWidth
        : nextCard.offsetLeft - rail.offsetLeft,
      behavior: "smooth",
    });
  };

  useEffect(() => {
    if (isPaused) return;

    const timer = window.setInterval(() => {
      const rail = railRef.current;
      if (!rail) return;

      const maxScroll = rail.scrollWidth - rail.clientWidth;
      if (rail.scrollLeft >= maxScroll - 8) {
        rail.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        scrollCards(1);
      }
    }, 4200);

    return () => window.clearInterval(timer);
  }, [isPaused]);

  const updateActiveIndex = () => {
    const rail = railRef.current;
    if (!rail) return;
    const cards = Array.from(rail.querySelectorAll("a"));
    if (cards.length === 0) return;

    const railCenter = rail.scrollLeft + rail.clientWidth / 2;
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    cards.forEach((card, index) => {
      const element = card as HTMLElement;
      const cardCenter = element.offsetLeft + element.offsetWidth / 2;
      const distance = Math.abs(cardCenter - railCenter);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    setActiveIndex(closestIndex);
  };

  const goToIndex = (index: number) => {
    const rail = railRef.current;
    if (!rail) return;
    const cards = Array.from(rail.querySelectorAll("a"));
    const target = cards[index] as HTMLElement | undefined;
    if (!target) return;

    rail.scrollTo({
      left: index === cards.length - 1
        ? rail.scrollWidth - rail.clientWidth
        : target.offsetLeft - rail.offsetLeft,
      behavior: "smooth",
    });
    setActiveIndex(index);
  };

  return (
    <div aria-label="Productos destacados" className="mt-12 border-t border-white/10 pt-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="relative pl-5">
          <span
            aria-hidden="true"
            className="absolute bottom-1 left-0 top-1 w-[3px] rounded-full bg-gradient-to-b from-cyan-400 to-[#a3e635]"
          />
          <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-300/85">
            Selección ProSalud
          </p>
          <h3 className="mt-1.5 text-[28px] font-extrabold leading-none tracking-[-0.03em] text-white sm:text-[32px]">
            Productos{" "}
            <span className="bg-gradient-to-r from-[#38bdf8] via-[#4ade80] to-[#a3e635] bg-clip-text text-transparent">
              destacados
            </span>
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollCards(-1)}
            aria-label="Producto anterior"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white backdrop-blur-md transition hover:border-[#a3e635]/60 hover:bg-white/15 active:scale-95"
          >
            <ChevronLeft className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollCards(1)}
            aria-label="Siguiente producto"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/[0.08] text-white backdrop-blur-md transition hover:border-[#a3e635]/60 hover:bg-white/15 active:scale-95"
          >
            <ChevronRight className="h-4.5 w-4.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={railRef}
        onScroll={updateActiveIndex}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        onTouchStart={() => setIsPaused(true)}
        onTouchEnd={() => setIsPaused(false)}
        className="-mx-4 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-4 pb-3 pt-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:px-0 md:gap-4"
      >
        {GALLERY_SLIDES.map((slide) => (
          <Link
            key={slide.src}
            href={`/catalogo?q=${encodeURIComponent(slide.query)}`}
            className="group relative aspect-[4/5] w-[80vw] shrink-0 snap-start overflow-hidden rounded-[26px] border border-white/15 bg-[#06161C] shadow-[0_18px_40px_rgba(0,0,0,0.34)] transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-cyan-300/55 hover:shadow-[0_26px_54px_rgba(0,0,0,0.48)] sm:w-[calc((100%-1rem)/2)] md:w-[calc((100%-2rem)/3)] lg:w-[calc((100%-3rem)/4)]"
          >
            <Image
              src={slide.src}
              alt={slide.label}
              fill
              sizes="(max-width: 640px) 80vw, (max-width: 1024px) 32vw, 24vw"
              className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.05]"
            />

            {/* Destello especular superior */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/70 to-transparent"
            />

            {/* Scrim petróleo inferior que oculta el pie gris de la foto y da contraste editorial */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#05161C] via-[#061C23]/82 to-transparent transition-opacity duration-300 group-hover:from-[#041116]"
            />

            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-5">
              <div className="min-w-0">
                <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-cyan-300/90">
                  {slide.tag}
                </p>
                <p className="mt-0.5 line-clamp-2 text-base font-extrabold leading-tight tracking-tight text-white sm:text-[17px]">
                  {slide.label}
                </p>
              </div>

              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/25 bg-white/12 text-white backdrop-blur-md transition-all duration-300 group-hover:border-[#a3e635] group-hover:bg-[#85AF3D] group-hover:shadow-[0_0_20px_rgba(133,175,61,0.45)]"
              >
                <ArrowUpRight className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-4 flex items-center justify-center gap-1.5" aria-label="Seleccionar producto destacado">
        {GALLERY_SLIDES.map((slide, index) => (
          <button
            key={slide.src}
            type="button"
            onClick={() => goToIndex(index)}
            aria-label={`Mostrar ${slide.label}`}
            aria-current={index === activeIndex ? "true" : undefined}
            className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
              index === activeIndex
                ? "w-8 bg-[#a3e635]"
                : "w-1.5 bg-white/25 hover:w-3 hover:bg-cyan-300/60"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

// Redondea hacia abajo a cifras limpias tipo +300, +150, +750 sin inflar datos reales
function formatPlusCount(value: number): string {
  if (value >= 150) return `+${Math.floor(value / 50) * 50}`;
  if (value >= 100) return `+${Math.floor(value / 20) * 20}`;
  if (value >= 20) return `+${Math.floor(value / 10) * 10}`;
  return `+${Math.max(5, Math.floor(value / 5) * 5)}`;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function smoothstep(t: number): number {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = Number.parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function lerpHexColor(from: string, to: string, t: number): string {
  const [r1, g1, b1] = parseHexRgb(from);
  const [r2, g2, b2] = parseHexRgb(to);
  const r = Math.round(lerp(r1, r2, t));
  const g = Math.round(lerp(g1, g2, t));
  const b = Math.round(lerp(b1, b2, t));
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

interface VialPoseKeyframe {
  y: number;
  screenX: number;
  screenY: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinSpeed: number;
  agitate: number;
  showcase: number;
  heroPose: number;
  liquidLevel: number;
  liquidColor: string;
  glow: number;
  waveStrength: number;
}

interface HomeExperienceProps {
  heroStats: HeroCatalogStats;
}

export function HomeExperience({ heroStats }: HomeExperienceProps) {
  const quote = useQuoteStore();

  const rootRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const aboutRef = useRef<HTMLElement | null>(null);
  const aboutContentRef = useRef<HTMLDivElement | null>(null);
  const groupsRef = useRef<HTMLElement | null>(null);
  const groupsBentoRef = useRef<HTMLDivElement | null>(null);
  const quoteSectionRef = useRef<HTMLElement | null>(null);
  const contactRef = useRef<HTMLElement | null>(null);
  const contactVialSlotRef = useRef<HTMLDivElement | null>(null);

  const hoveredAreaRef = useRef<string | null>(null);

  // Agrupar los 13 tipos reales de Neon en 4 grandes áreas con cifras +N limpias
  const featuredAreas = useMemo<FeaturedArea[]>(() => {
    const countById = new Map(heroStats.productTypes.map((t) => [t.id, t.count]));
    const sumIds = (ids: string[]) => ids.reduce((acc, id) => acc + (countById.get(id) ?? 0), 0);

    const reagentsCount = sumIds(["reactivos-por-marca", "reactivo-hematologia"]);
    const elisaCount = sumIds(["prueba-metodo-elisa", "prueba-especiales-elisa"]);
    const rapidCount = sumIds(["pruebas-rapidas", "pruebas-veterinarias"]);
    const equipCount = sumIds([
      "liquidos",
      "instrumental-de-laboratorio",
      "equipos",
      "descartable",
      "pipetas",
      "agares",
      "tiras-de-orina",
    ]);

    return [
      {
        id: "reactivos",
        title: "Reactivos clínicos",
        subtitle: "Química clínica, hematología y reactivos por marca.",
        countLabel: formatPlusCount(reagentsCount),
        color: "#35A7B4",
        accentText: "text-cyan-300",
        icon: FlaskConical,
      },
      {
        id: "elisa",
        title: "Pruebas ELISA",
        subtitle: "Método ELISA y paneles especiales de diagnóstico.",
        countLabel: formatPlusCount(elisaCount),
        color: "#4EB5A3",
        accentText: "text-emerald-300",
        icon: TestTube2,
      },
      {
        id: "rapidas",
        title: "Pruebas rápidas y vet",
        subtitle: "Detección rápida clínica y pruebas veterinarias.",
        countLabel: formatPlusCount(rapidCount),
        color: "#85AF3D",
        accentText: "text-[#a3e635]",
        icon: Activity,
      },
      {
        id: "equipos",
        title: "Equipos e instrumental",
        subtitle: "Equipos, pipetas, líquidos, agares, tiras y descartables.",
        countLabel: formatPlusCount(equipCount),
        color: "#2B8A9C",
        accentText: "text-sky-300",
        icon: Microscope,
      },
    ];
  }, [heroStats.productTypes]);

  const featuredAreasRef = useRef<FeaturedArea[]>(featuredAreas);

  const [activeAreaId, setActiveAreaId] = useState<string>("reactivos");
  const [activeFaqIndex, setActiveFaqIndex] = useState<number>(0);
  const [quoteQuery, setQuoteQuery] = useState<string>("");
  const [quoteArea, setQuoteArea] = useState<"all" | NeonQuoteProduct["areaId"]>("all");
  const quoteStats = getQuoteStats(quote);
  const quoteStatsRef = useRef(quoteStats);
  useEffect(() => {
    quoteStatsRef.current = quoteStats;
  }, [quoteStats]);

  const directoryCategories = useMemo(() => {
    const map = new Map<string, { name: string; count: number; color: string }>();
    for (const p of heroStats.quoteProducts) {
      if (quoteArea !== "all" && p.areaId !== quoteArea) continue;
      const existing = map.get(p.categoryName);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(p.categoryName, { name: p.categoryName, count: 1, color: p.color });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"))
      .slice(0, DIRECTORY_PREVIEW_LIMIT);
  }, [heroStats.quoteProducts, quoteArea]);

  const quantityByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const item of quote.items) {
      map.set(item.productId, item.quantity);
    }
    return map;
  }, [quote.items]);

  const expressSearchResults = useMemo(() => {
    const term = normalizeSearch(quoteQuery.trim());
    if (!term) return [];
    return heroStats.quoteProducts.filter((p) => {
      if (quoteArea !== "all" && p.areaId !== quoteArea) return false;
      return (
        normalizeSearch(p.name).includes(term) ||
        normalizeSearch(p.categoryName).includes(term)
      );
    });
  }, [heroStats.quoteProducts, quoteArea, quoteQuery]);

  const areaCounts = useMemo(() => {
    const counts: Record<"all" | NeonQuoteProduct["areaId"], number> = {
      all: heroStats.quoteProducts.length,
      reactivos: 0,
      elisa: 0,
      rapidas: 0,
      equipos: 0,
    };
    for (const p of heroStats.quoteProducts) {
      counts[p.areaId] += 1;
    }
    return counts;
  }, [heroStats.quoteProducts]);

  useEffect(() => {
    featuredAreasRef.current = featuredAreas;
  }, [featuredAreas]);

  const activeArea =
    featuredAreas.find((a) => a.id === activeAreaId) ?? featuredAreas[0];

  const [brandsRowA, brandsRowB] = useMemo(() => {
    const mid = Math.ceil(heroStats.brands.length / 2);
    return [heroStats.brands.slice(0, mid), heroStats.brands.slice(mid)];
  }, [heroStats.brands]);

  // Timeline continuo de scroll con métricas cacheadas (cero reflows ni re-renders durante el scroll)
  useEffect(() => {
    let rafId: number | null = null;

    interface ScrollMetrics {
      vh: number;
      isDesktop: boolean;
      yHero: number;
      yAbout: number;
      yGroups: number;
      yDiveIn: number;
      yBehindQuote: number;
      yEmergeStart: number;
      yContact: number;
      contactSlotX: number;
      contactSlotDocY: number;
    }

    const metrics: ScrollMetrics = {
      vh: 900,
      isDesktop: true,
      yHero: 0,
      yAbout: 900,
      yGroups: 1800,
      yDiveIn: 2400,
      yBehindQuote: 2700,
      yEmergeStart: 3000,
      yContact: 3600,
      contactSlotX: -0.05,
      contactSlotDocY: 4050,
    };

    const measure = () => {
      const sy = window.scrollY;
      const vh = window.innerHeight || 1;
      const vw = window.innerWidth || 1;
      const isDesktop = vw >= 1024;

      const docRect = (el: HTMLElement | null, fallbackTop: number, fallbackH: number) => {
        if (!el) return { top: fallbackTop, height: fallbackH, bottom: fallbackTop + fallbackH };
        const r = el.getBoundingClientRect();
        const top = r.top + sy;
        return { top, height: r.height, bottom: top + r.height };
      };

      const about = docRect(aboutRef.current, vh, vh * 0.9);
      const aboutContent = docRect(aboutContentRef.current, about.top + 48, vh * 0.65);
      const groups = docRect(groupsRef.current, about.bottom, vh * 0.95);
      const groupsBento = docRect(groupsBentoRef.current, groups.top + 80, vh * 0.6);
      const quoteBox = docRect(quoteSectionRef.current, groups.bottom, vh * 0.9);
      const contact = docRect(contactRef.current, quoteBox.bottom, vh * 0.9);

      const yHero = 0;
      const yAbout = Math.max(
        yHero + 120,
        aboutContent.top + aboutContent.height * 0.5 - vh * 0.5
      );
      const yGroups = Math.max(yAbout + 120, groupsBento.top + groupsBento.height * 0.5 - vh * 0.5);
      const yDiveIn = Math.max(yGroups + 140, quoteBox.top - vh * 0.42);
      const yEmergeStart = Math.max(yDiveIn + 140, quoteBox.bottom - vh * 0.84);
      const yBehindQuote = (yDiveIn + yEmergeStart) * 0.5;
      const yContact = Math.max(yEmergeStart + 140, contact.top + contact.height * 0.5 - vh * 0.5);

      let contactSlotX = -0.05;
      let contactSlotDocY = contact.top + contact.height * 0.5;
      const slotEl = contactVialSlotRef.current;
      if (isDesktop && slotEl) {
        const sr = slotEl.getBoundingClientRect();
        if (sr.width > 0 && sr.height > 0) {
          contactSlotX = ((sr.left + sr.width / 2) / vw) * 2 - 1;
          contactSlotDocY = sr.top + sy + sr.height / 2;
        }
      }

      metrics.vh = vh;
      metrics.isDesktop = isDesktop;
      metrics.yHero = yHero;
      metrics.yAbout = yAbout;
      metrics.yGroups = yGroups;
      metrics.yDiveIn = yDiveIn;
      metrics.yBehindQuote = yBehindQuote;
      metrics.yEmergeStart = yEmergeStart;
      metrics.yContact = yContact;
      metrics.contactSlotX = contactSlotX;
      metrics.contactSlotDocY = contactSlotDocY;
    };

    const evaluate = () => {
      const sy = Math.max(0, window.scrollY);
      const {
        vh,
        isDesktop,
        yHero,
        yAbout,
        yGroups,
        yDiveIn,
        yBehindQuote,
        yEmergeStart,
        yContact,
        contactSlotX,
        contactSlotDocY,
      } = metrics;

      const areasList = featuredAreasRef.current;
      const hovered = hoveredAreaRef.current
        ? areasList.find((a) => a.id === hoveredAreaRef.current)
        : null;
      const groupColor = hovered?.color ?? areasList[0]?.color ?? BRAND_COLORS.teal;

      const qs = quoteStatsRef.current;
      const contactLevel = qs.totalUnits > 0 ? lerp(0.45, 1.0, qs.liquidLevel) : 0.96;
      const contactColor = qs.totalUnits > 0 ? qs.liquidColor : BRAND_COLORS.teal;

      // Posición Y en pantalla del hueco de #contacto calculada sin reflow
      const liveContactSlotY = Math.max(
        -0.78,
        Math.min(0.78, -(((contactSlotDocY - sy) / vh) * 2 - 1))
      );

      const keyframes: VialPoseKeyframe[] = isDesktop
        ? [
            {
              y: yHero,
              screenX: 0,
              screenY: 0.02,
              scale: 1.16,
              rotX: 0.05,
              rotY: 0,
              rotZ: -0.02,
              spinSpeed: 0,
              agitate: 0,
              showcase: 0,
              heroPose: 1,
              liquidLevel: 0.92,
              liquidColor: BRAND_COLORS.teal,
              glow: 0.16,
              waveStrength: 0.78,
            },
            {
              y: yAbout,
              screenX: 0.54,
              screenY: 0.0,
              scale: 0.9,
              rotX: 0.06,
              rotY: 0.35,
              rotZ: -0.02,
              spinSpeed: 0.34,
              agitate: 0,
              showcase: 1,
              heroPose: 0,
              liquidLevel: 0.94,
              liquidColor: "#073A46",
              glow: 0.04,
              waveStrength: 0.74,
            },
            {
              y: yGroups,
              screenX: -0.68,
              screenY: 0.04,
              scale: 0.72,
              rotX: 0.08,
              rotY: 0.75,
              rotZ: 0,
              spinSpeed: 0.58,
              agitate: 1,
              showcase: 0,
              heroPose: 0,
              liquidLevel: 0.92,
              liquidColor: groupColor,
              glow: 0.24,
              waveStrength: 0.95,
            },
            {
              y: yDiveIn,
              screenX: -0.34,
              screenY: -0.56,
              scale: 0.54,
              rotX: 0.26,
              rotY: 0.45,
              rotZ: -0.14,
              spinSpeed: 0.12,
              agitate: 0,
              showcase: 0,
              heroPose: 0,
              liquidLevel: 0.92,
              liquidColor: groupColor,
              glow: 0.06,
              waveStrength: 0.85,
            },
            {
              y: yBehindQuote,
              screenX: contactSlotX,
              screenY: 0.0,
              scale: 0.5,
              rotX: 0,
              rotY: 0.15,
              rotZ: 0,
              spinSpeed: 0,
              agitate: 0,
              showcase: 0,
              heroPose: 0.5,
              liquidLevel: contactLevel,
              liquidColor: contactColor,
              glow: 0.06,
              waveStrength: 0.85,
            },
            {
              y: yEmergeStart,
              screenX: contactSlotX,
              screenY: 0.34,
              scale: 0.52,
              rotX: -0.14,
              rotY: 0,
              rotZ: 0.06,
              spinSpeed: 0,
              agitate: 0,
              showcase: 0,
              heroPose: 1,
              liquidLevel: contactLevel,
              liquidColor: contactColor,
              glow: 0.08,
              waveStrength: 0.85,
            },
            {
              y: yContact,
              screenX: contactSlotX,
              screenY: liveContactSlotY,
              scale: 0.68,
              rotX: 0.05,
              rotY: 0,
              rotZ: 0,
              spinSpeed: 0,
              agitate: 0,
              showcase: 0,
              heroPose: 1,
              liquidLevel: contactLevel,
              liquidColor: contactColor,
              glow: 0.24,
              waveStrength: 0.66,
            },
          ]
        : [
            {
              y: yHero,
              screenX: 0,
              screenY: 0.18,
              scale: 0.82,
              rotX: 0.05,
              rotY: 0,
              rotZ: -0.02,
              spinSpeed: 0,
              agitate: 0,
              showcase: 0,
              heroPose: 1,
              liquidLevel: 0.92,
              liquidColor: BRAND_COLORS.teal,
              glow: 0.16,
              waveStrength: 0.78,
            },
            {
              y: yAbout,
              screenX: 0.62,
              screenY: 0.42,
              scale: 0.38,
              rotX: 0.06,
              rotY: 0.35,
              rotZ: -0.02,
              spinSpeed: 0.34,
              agitate: 0,
              showcase: 1,
              heroPose: 0,
              liquidLevel: 0.94,
              liquidColor: "#073A46",
              glow: 0.04,
              waveStrength: 0.74,
            },
            {
              y: yGroups,
              screenX: 0.66,
              screenY: 0.52,
              scale: 0.36,
              rotX: 0.08,
              rotY: 0.7,
              rotZ: 0,
              spinSpeed: 0.5,
              agitate: 1,
              showcase: 0,
              heroPose: 0,
              liquidLevel: 0.92,
              liquidColor: groupColor,
              glow: 0.2,
              waveStrength: 0.9,
            },
            {
              y: yContact,
              screenX: 0.7,
              screenY: 0.54,
              scale: 0.32,
              rotX: 0.05,
              rotY: 0,
              rotZ: 0,
              spinSpeed: 0,
              agitate: 0,
              showcase: 0,
              heroPose: 1,
              liquidLevel: contactLevel,
              liquidColor: contactColor,
              glow: 0.2,
              waveStrength: 0.66,
            },
          ];

      let a = keyframes[0];
      let b = keyframes[0];
      let t = 0;

      if (sy <= keyframes[0].y) {
        a = keyframes[0];
        b = keyframes[0];
        t = 0;
      } else if (sy >= keyframes[keyframes.length - 1].y) {
        a = keyframes[keyframes.length - 1];
        b = keyframes[keyframes.length - 1];
        t = 1;
      } else {
        for (let i = 0; i < keyframes.length - 1; i++) {
          const cur = keyframes[i];
          const next = keyframes[i + 1];
          if (sy >= cur.y && sy <= next.y) {
            a = cur;
            b = next;
            t = smoothstep((sy - cur.y) / Math.max(1, next.y - cur.y));
            break;
          }
        }
      }

      setVialTarget({
        mode: "home",
        visible: true,
        screenX: lerp(a.screenX, b.screenX, t),
        screenY: lerp(a.screenY, b.screenY, t),
        scale: lerp(a.scale, b.scale, t),
        rotX: lerp(a.rotX, b.rotX, t),
        rotY: lerp(a.rotY, b.rotY, t),
        rotZ: lerp(a.rotZ, b.rotZ, t),
        spinSpeed: lerp(a.spinSpeed, b.spinSpeed, t),
        explode: 0,
        agitate: lerp(a.agitate, b.agitate, t),
        showcase: lerp(a.showcase, b.showcase, t),
        heroPose: lerp(a.heroPose, b.heroPose, t),
        capOpen: 0,
        liquidLevel: lerp(a.liquidLevel, b.liquidLevel, t),
        liquidColor: lerpHexColor(a.liquidColor, b.liquidColor, t),
        glow: lerp(a.glow, b.glow, t),
        waveStrength: lerp(a.waveStrength, b.waveStrength, t),
      });
    };

    const handleResize = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        measure();
        evaluate();
      });
    };

    measure();
    evaluate();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" && rootRef.current
        ? new ResizeObserver(handleResize)
        : null;
    if (resizeObserver && rootRef.current) {
      resizeObserver.observe(rootRef.current);
    }

    // Lectura síncrona sin reflows para que VialEngine reciba el scrollY exacto en el mismo frame
    window.addEventListener("scroll", evaluate, { passive: true });
    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", evaluate);
      window.removeEventListener("resize", handleResize);
    };
  }, []);

  const handleAreaFocus = (areaId: string | null) => {
    hoveredAreaRef.current = areaId;
    if (areaId) {
      const selected = featuredAreas.find((a) => a.id === areaId);
      if (selected) {
        setActiveAreaId(selected.id);
        setVialTarget({ liquidColor: selected.color });
      }
    }
  };

  const whatsappUrl = buildWhatsAppQuoteUrl(quote);

  return (
    <div ref={rootRef}>
      {/* 1. INICIO — Hero panorámico con el vial 3D protagonista en el centro */}
      <section id="inicio" ref={heroRef} className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-[#06161C] via-[#0B2730] to-[#103B47]"
        >
          <div className="pointer-events-none absolute left-[45%] top-[24%] h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/20 blur-3xl lg:left-[47%] lg:top-[42%] lg:h-[360px] lg:w-[360px]" />
          <div className="pointer-events-none absolute left-[55%] top-[34%] h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime-400/15 blur-3xl lg:left-[54%] lg:top-[56%] lg:h-[330px] lg:w-[330px]" />
          <div className="pointer-events-none absolute left-1/2 top-[43%] h-10 w-44 -translate-x-1/2 rounded-full bg-black/55 blur-2xl lg:top-[73%] lg:h-12 lg:w-64" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#35A7B4]/40 to-transparent" />
        </div>

        <div className="relative z-20 mx-auto flex min-h-svh w-full max-w-7xl flex-col justify-center px-6 pb-16 pt-28 sm:px-8 lg:px-10 lg:py-24">
          <div className="grid items-center gap-8 pt-[215px] text-center sm:pt-[240px] lg:grid-cols-[1.3fr_0.85fr_1.15fr] lg:gap-8 lg:pt-0 lg:text-left">
            <div className="flex flex-col items-center translate-y-0 lg:items-start lg:-translate-y-3">
              <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-200/80">
                <span
                  className="h-px w-7 bg-gradient-to-r from-cyan-400 to-lime-400"
                  aria-hidden="true"
                />
                Desde Valera, Trujillo
              </p>

              <h1 className="mt-4 text-4xl font-extrabold leading-[1.04] tracking-[-0.025em] text-white sm:text-5xl lg:text-[2.85rem] xl:text-[3.3rem]">
                <span className="block whitespace-nowrap">Tu laboratorio,</span>
                <span className="block whitespace-nowrap bg-gradient-to-r from-[#38bdf8] via-[#4ade80] to-[#a3e635] bg-clip-text text-transparent">
                  bien abastecido.
                </span>
              </h1>

              <ul className="mt-9 flex flex-col items-center gap-2.5 text-sm font-medium text-white/80 lg:items-start">
                <li className="inline-flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                  <span>Insumos clínicos</span>
                </li>
                <li className="inline-flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-lime-400" aria-hidden="true" />
                  <span>Cotización rápida</span>
                </li>
                <li className="inline-flex items-center gap-2.5">
                  <Check className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                  <span>Asesoría directa</span>
                </li>
              </ul>
            </div>

            <div aria-hidden="true" className="hidden lg:block" />

            <div className="flex flex-col items-center translate-y-0 lg:items-start lg:translate-y-4">
              <p className="max-w-[360px] text-base leading-[1.6] text-white/80 sm:text-[1.1rem]">
                Reactivos, pruebas, equipos y material descartable de{" "}
                <span className="font-semibold text-[#38bdf8]">respaldo clínico</span>, listos para
                equipar tu laboratorio.
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-3 lg:justify-start xl:flex-nowrap">
                <Link
                  href="/catalogo"
                  className="group inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-white px-5 text-sm font-bold text-[#06161C] shadow-[0_8px_24px_rgba(0,0,0,0.28)] transition hover:bg-cyan-50 active:scale-[0.98]"
                >
                  Ver catálogo
                  <ArrowRight className="h-4 w-4 text-[#1A6B78] transition-transform duration-200 group-hover:translate-x-0.5" />
                </Link>

                <a
                  href={HERO_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl bg-[#85AF3D] px-5 text-sm font-semibold text-white shadow-[0_8px_22px_rgba(0,0,0,0.25)] transition hover:bg-[#759E31] active:scale-[0.98]"
                >
                  <MessageCircle className="h-4 w-4 text-white" />
                  Cotizar
                </a>
              </div>

              <ul className="mt-8 flex flex-col items-center gap-2.5 text-sm font-medium text-white/80 lg:items-start">
                <li className="inline-flex items-center gap-2.5">
                  <Clock className="h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                  <span>8:00 a.m. – 6:00 p.m.</span>
                </li>
                <li>
                  <a
                    href={HERO_WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 text-white/90 transition hover:text-[#A3D64E]"
                  >
                    <Phone className="h-4 w-4 shrink-0 text-lime-400" aria-hidden="true" />
                    <span>0412-2230842</span>
                  </a>
                </li>
                <li>
                  <a
                    href={INSTAGRAM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2.5 text-white/80 transition hover:text-cyan-300"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4 shrink-0 text-cyan-300"
                      aria-hidden="true"
                    >
                      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                    </svg>
                    <span>@prosalud.vzla</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-10 flex justify-center lg:absolute lg:inset-x-0 lg:bottom-7 lg:mt-0">
            <a
              href="#quienes-somos"
              className="group inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.18em] text-teal-200/60 transition hover:text-white"
            >
              <span>Desliza</span>
              <ArrowDown className="h-3.5 w-3.5 text-[#62D5E2] transition-transform duration-300 group-hover:translate-y-0.5 motion-safe:animate-bounce" />
            </a>
          </div>
        </div>
      </section>

      {/* 2. QUIÉNES SOMOS + CIFRAS REALES INTEGRADAS */}
      <section id="quienes-somos" ref={aboutRef} className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-[#D4E7E8] via-[#D2E6DC] to-[#D4E6C6]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_58%_54%_at_84%_18%,rgba(26,107,120,0.26),transparent_68%),radial-gradient(ellipse_62%_56%_at_14%_82%,rgba(133,175,61,0.34),transparent_66%),radial-gradient(ellipse_52%_48%_at_72%_84%,rgba(133,175,61,0.24),transparent_68%)]" />
          <div className="pointer-events-none absolute left-[77%] top-[50%] hidden h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/45 blur-3xl lg:block" />
        </div>

        <div className="relative z-20 mx-auto max-w-7xl px-6 py-12 sm:px-8 lg:px-10 lg:py-16">
          <div
            ref={aboutContentRef}
            className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-center lg:gap-10"
          >
            <div>
              <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f5c] sm:text-[13px]">
                <span
                  className="h-[3px] w-8 rounded-full bg-gradient-to-r from-[#2EAAB8] to-[#85B239]"
                  aria-hidden="true"
                />
                ¿Quiénes somos?
              </p>

              <h2 className="mt-3.5 text-4xl font-extrabold leading-[1.04] tracking-[-0.028em] text-[#082229] sm:text-5xl xl:text-[3.2rem]">
                <span className="text-[#1F97A6]">Pro</span>
                <span className="text-[#77A32E]">Salud</span>, abastecimiento real para tu
                laboratorio.
              </h2>

              <p className="mt-5 max-w-[540px] text-base font-normal leading-[1.75] text-[#163840]/80 text-pretty sm:text-[1.0625rem]">
                Desde <span className="font-semibold text-[#0d7c8c]">Valera, Trujillo</span>,
                acompañamos el trabajo diario de laboratorios clínicos, consultorios y centros de
                salud con insumos confiables, variedad real y atención cercana.
              </p>

              {/* Micro-bento compacto 2 + 1 */}
              <div className="mt-6 grid max-w-[660px] grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/75 bg-white/55 p-4 backdrop-blur-md transition-colors hover:bg-white/75">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-[#0d7c8c]"
                    />
                    <h3 className="text-[14.5px] font-bold tracking-tight text-[#082229]">
                      Reactivos y equipos
                    </h3>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#163840]/80 text-pretty">
                    Reactivos para laboratorios clínicos, pruebas rápidas y ELISA, equipos e
                    instrumental.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/75 bg-white/55 p-4 backdrop-blur-md transition-colors hover:bg-white/75">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full bg-[#65a30d]"
                    />
                    <h3 className="text-[14.5px] font-bold tracking-tight text-[#082229]">
                      Insumos y salud
                    </h3>
                  </div>
                  <p className="mt-1.5 text-[13.5px] leading-[1.55] text-[#163840]/80 text-pretty">
                    Insumos médicos, material descartable y artículos odontológicos para el trabajo
                    diario.
                  </p>
                </div>

                <div className="flex flex-col gap-3.5 rounded-2xl border border-white/10 bg-gradient-to-r from-[#071D24] via-[#0B2B34] to-[#0E3642] px-5 py-4 text-white shadow-[0_14px_30px_rgba(8,34,41,0.18),inset_0_1px_0_rgba(255,255,255,0.08)] sm:col-span-2 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 shrink-0 text-[#a3e635]" aria-hidden="true" />
                      <h3 className="text-[14.5px] font-bold tracking-tight text-white">
                        Presencia local
                      </h3>
                    </div>
                    <p className="mt-1 text-[13px] leading-[1.5] text-teal-100/75">
                      Atención directa y personalizada de 8:00 a.m. a 6:00 p.m.
                    </p>
                  </div>

                  <a
                    href={GOOGLE_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex shrink-0 items-center justify-center gap-1.5 self-start whitespace-nowrap rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm transition hover:border-[#a3e635]/60 hover:bg-white/16 sm:self-center"
                  >
                    <span>Ver en Maps</span>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 text-[#a3e635] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            </div>

            <div aria-hidden="true" className="hidden lg:block" />
          </div>

          {/* Cintas continuas en movimiento opuesto con las marcas reales adaptadas al fondo claro */}
          <div className="mt-10 border-t border-[#082229]/10 pt-7">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-[#0b4f5c]/80">
              {formatPlusCount(heroStats.totalBrands)} marcas disponibles en nuestro catálogo
            </p>

            <div className="group relative mt-5 space-y-3 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
              {/* Cinta 1 hacia la izquierda */}
              <div className="flex w-max animate-marquee-left group-hover:[animation-play-state:paused]">
                {[0, 1].map((dup) => (
                  <div
                    key={dup}
                    aria-hidden={dup === 1}
                    className="flex shrink-0 items-center gap-8 pr-8"
                  >
                    {brandsRowA.map((brand) => (
                      <span
                        key={`${dup}-${brand.id}`}
                        className="inline-flex items-center gap-8 text-lg font-bold tracking-tight text-[#082229]/60 transition-colors hover:text-[#082229] sm:text-2xl"
                      >
                        <span>{brand.name}</span>
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#0d7c8c]/65"
                        />
                      </span>
                    ))}
                  </div>
                ))}
              </div>

              {/* Cinta 2 en dirección contraria hacia la derecha */}
              <div className="flex w-max animate-marquee-right group-hover:[animation-play-state:paused]">
                {[0, 1].map((dup) => (
                  <div
                    key={dup}
                    aria-hidden={dup === 1}
                    className="flex shrink-0 items-center gap-8 pr-8"
                  >
                    {brandsRowB.map((brand) => (
                      <span
                        key={`${dup}-${brand.id}`}
                        className="inline-flex items-center gap-8 text-lg font-bold tracking-tight text-[#163840]/50 transition-colors hover:text-[#4F7D18] sm:text-2xl"
                      >
                        <span>{brand.name}</span>
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#65a30d]/70"
                        />
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. QUÉ OFRECEMOS + CINTAS DE MARCAS EN MOVIMIENTO — Bento 2x2 editorial + Marquee dual */}
      <section id="grupos" ref={groupsRef} className="relative overflow-clip">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-[#071D25] via-[#0B2B36] to-[#103A47]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_86%_14%,rgba(133,175,61,0.22),transparent_68%),radial-gradient(ellipse_52%_44%_at_16%_24%,rgba(53,167,180,0.24),transparent_68%),radial-gradient(ellipse_56%_46%_at_78%_88%,rgba(56,189,248,0.18),transparent_68%)]" />
          {/* Halo ambiental suave sincronizado al color del área activa detrás del vial */}
          <div
            className="pointer-events-none absolute left-[16%] top-[44%] hidden h-[340px] w-[340px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-35 blur-3xl transition-colors duration-500 lg:block"
            style={{ backgroundColor: activeArea.color }}
          />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35A7B4]/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#85AF3D]/40 to-transparent" />
        </div>

        <div className="relative z-20 mx-auto max-w-7xl px-6 py-12 sm:px-8 lg:px-10 lg:py-14">
          {/* Encabezado editorial a ancho completo */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-cyan-300/90">
                <span
                  className="h-[2px] w-7 rounded-full bg-gradient-to-r from-cyan-400 to-lime-400"
                  aria-hidden="true"
                />
                Qué ofrecemos
              </p>
              <h2 className="mt-2.5 text-3xl font-extrabold leading-[1.08] tracking-[-0.025em] text-white sm:text-4xl">
                Todo lo que mueve tu{" "}
                <span className="bg-gradient-to-r from-[#38bdf8] via-[#4ade80] to-[#a3e635] bg-clip-text text-transparent">
                  laboratorio diario.
                </span>
              </h2>
            </div>

            <Link
              href="/catalogo"
              className="group inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition hover:border-[#a3e635]/60 hover:bg-white/16 sm:self-auto sm:text-sm"
            >
              <span>Explorar catálogo</span>
              <ArrowRight className="h-4 w-4 text-[#a3e635] transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          {/* Zona principal: espacio limpio para el vial (240px) + Bento 2x2 y cifras alineadas debajo */}
          <div
            ref={groupsBentoRef}
            className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr] lg:items-center"
          >
            {/* Espacio abierto sin cajas ni líneas detrás del vial 3D */}
            <div aria-hidden="true" className="hidden lg:block lg:min-h-[300px]" />

            <div>
              <div
                className="grid grid-cols-1 gap-4 sm:grid-cols-2"
                onMouseLeave={() => handleAreaFocus(null)}
              >
                {featuredAreas.map((area) => {
                  const Icon = area.icon;
                  const isSelected = area.id === activeArea.id;
                  return (
                    <div
                      key={area.id}
                      onMouseEnter={() => handleAreaFocus(area.id)}
                      className={`group relative overflow-hidden rounded-3xl border p-6 backdrop-blur-md transition-all duration-300 ${
                        isSelected
                          ? "border-white/25 bg-white/[0.09] shadow-[0_18px_40px_rgba(0,0,0,0.28)]"
                          : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/[0.08]"
                      }`}
                    >
                      {/* Brillo radial interno sutil en la esquina superior derecha */}
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full opacity-25 blur-2xl transition-opacity duration-300 group-hover:opacity-55"
                        style={{ backgroundColor: area.color }}
                      />

                      <div className="relative flex items-start justify-between gap-4">
                        <div
                          className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/12 bg-white/[0.07]"
                          style={{ color: area.color }}
                        >
                          <Icon className="h-5 w-5" aria-hidden="true" />
                        </div>

                        <span
                          className={`text-3xl font-extrabold tabular-nums tracking-tight ${area.accentText}`}
                        >
                          {area.countLabel}
                        </span>
                      </div>

                      <div className="relative mt-5">
                        <h3 className="text-lg font-bold tracking-tight text-white">
                          {area.title}
                        </h3>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-teal-100/72">
                          {area.subtitle}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Barra Bento 2+2+1 unificada con el mismo radio, vidrio y ritmo que las 4 tarjetas */}
              <div className="mt-4 grid grid-cols-3 divide-x divide-white/10 overflow-hidden rounded-3xl border border-white/12 bg-gradient-to-r from-cyan-400/[0.08] via-white/[0.04] to-lime-400/[0.08] backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <div className="px-3 py-4 text-center sm:px-6">
                  <p className="text-2xl font-extrabold leading-none tabular-nums tracking-tight text-cyan-300 sm:text-3xl">
                    {formatPlusCount(heroStats.totalProducts)}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium tracking-wide text-teal-100/75 sm:text-xs">
                    Productos
                  </p>
                </div>

                <div className="px-3 py-4 text-center sm:px-6">
                  <p className="text-2xl font-extrabold leading-none tabular-nums tracking-tight text-emerald-300 sm:text-3xl">
                    {formatPlusCount(heroStats.totalProductTypes)}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium tracking-wide text-teal-100/75 sm:text-xs">
                    Líneas clínicas
                  </p>
                </div>

                <div className="px-3 py-4 text-center sm:px-6">
                  <p className="text-2xl font-extrabold leading-none tabular-nums tracking-tight text-[#a3e635] sm:text-3xl">
                    {formatPlusCount(heroStats.totalBrands)}
                  </p>
                  <p className="mt-1.5 text-[11px] font-medium tracking-wide text-teal-100/75 sm:text-xs">
                    Marcas
                  </p>
                </div>
              </div>
            </div>
          </div>

          <FeaturedProducts />
        </div>
      </section>

      {/* 4. COTIZADOR EXPRESS + DIRECTORIO DE CATÁLOGO — Capa z-20 opaca sobre el vial (z-10) */}
      <section
        id="cotizador"
        ref={quoteSectionRef}
        className="relative z-20 overflow-hidden bg-gradient-to-br from-[#D4E7E8] via-[#D2E6DC] to-[#D4E6C6] shadow-[0_-18px_42px_rgba(6,22,28,0.22),0_18px_42px_rgba(6,22,28,0.26)]"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_58%_54%_at_84%_18%,rgba(26,107,120,0.26),transparent_68%),radial-gradient(ellipse_62%_56%_at_14%_82%,rgba(133,175,61,0.34),transparent_66%),radial-gradient(ellipse_52%_48%_at_72%_84%,rgba(133,175,61,0.24),transparent_68%)]"
        />

        <div className="relative mx-auto max-w-[1380px] px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          {/* Encabezado limpio + acceso directo al catálogo completo dedicado */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f5c] sm:text-[13px]">
                <span
                  className="h-[3px] w-8 rounded-full bg-gradient-to-r from-[#2EAAB8] to-[#85B239]"
                  aria-hidden="true"
                />
                Cotizador rápido
              </p>

              <h2 className="mt-2 text-3xl font-extrabold leading-[1.06] tracking-[-0.028em] text-[#082229] sm:text-4xl">
                Busca puntual o explora por{" "}
                <span className="bg-gradient-to-r from-[#0284c7] via-[#0d9488] to-[#65a30d] bg-clip-text text-transparent">
                  categoría y marca.
                </span>
              </h2>
            </div>

            <Link
              href="/catalogo"
              className="group inline-flex shrink-0 items-center gap-2 self-start whitespace-nowrap rounded-full bg-[#082229] px-5 py-2.5 text-xs font-bold text-white shadow-[0_10px_24px_rgba(8,34,41,0.18)] transition hover:bg-[#0d7c8c] sm:self-auto sm:text-sm"
            >
              <span>Abrir catálogo completo ({formatPlusCount(heroStats.totalProducts)})</span>
              <ArrowRight
                className="h-4 w-4 text-[#a3e635] transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          {/* Consola Express: Buscador directo + vista previa de categorías/marcas */}
          <div className="mt-6 grid grid-cols-1 gap-6 lg:items-start">
            {/* Buscador instantáneo + directorio limpio de categorías/marcas */}
            <div className="rounded-3xl border border-white/90 bg-white/78 p-4 shadow-[0_20px_50px_rgba(8,34,41,0.08)] backdrop-blur-xl sm:p-6">
              {/* Buscador instantáneo protagonista */}
              <div className="relative">
                <Search
                  className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-[#0d7c8c]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={quoteQuery}
                  onChange={(e) => setQuoteQuery(e.target.value)}
                  placeholder="Escribe lo que buscas (ej. Glucosa, ELISA, Wiener Lab, Agar, Pipeta)..."
                  aria-label="Buscador rápido de productos"
                  className="h-13 w-full rounded-2xl border border-[#082229]/12 bg-white pl-12 pr-11 text-sm font-medium text-[#082229] placeholder:text-[#163840]/45 shadow-[0_4px_16px_rgba(8,34,41,0.05)] outline-none transition focus:border-[#0d7c8c] focus:ring-2 focus:ring-[#35A7B4]/20"
                />
                {quoteQuery && (
                  <button
                    type="button"
                    onClick={() => setQuoteQuery("")}
                    aria-label="Limpiar búsqueda"
                    className="absolute right-3 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-[#163840]/55 transition hover:bg-[#082229]/8 hover:text-[#082229]"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Pestañas rápidas por línea clínica */}
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {QUOTE_AREA_FILTERS.map((f) => {
                    const active = quoteArea === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setQuoteArea(f.id)}
                        className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[13px] font-semibold transition ${
                          active
                            ? "bg-[#082229] text-white shadow-2xs"
                            : "border border-[#082229]/10 bg-white/85 text-[#163840]/80 hover:border-[#0d7c8c]/35 hover:bg-white hover:text-[#082229]"
                        }`}
                      >
                        <span>{f.label}</span>
                        <span
                          className={`text-[11px] tabular-nums ${
                            active ? "text-cyan-200/85" : "text-[#163840]/45"
                          }`}
                        >
                          {areaCounts[f.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {(quoteQuery || quoteArea !== "all") && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuoteQuery("");
                      setQuoteArea("all");
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-semibold text-[#0d7c8c] transition hover:text-[#082229]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                    Limpiar
                  </button>
                )}
              </div>

              {/* Vista condicional: Resultados instantáneos al escribir vs. Directorio de categorías */}
              {quoteQuery.trim().length > 0 ? (
                <div className="mt-5">
                  <div className="mb-2.5 flex items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#163840]/60">
                      Coincidencias rápidas ({expressSearchResults.length})
                    </p>
                    {expressSearchResults.length > EXPRESS_RESULTS_LIMIT && (
                      <Link
                        href={`/catalogo?q=${encodeURIComponent(quoteQuery.trim())}${
                          quoteArea !== "all" ? `&area=${quoteArea}` : ""
                        }`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#0d7c8c] transition hover:text-[#082229]"
                      >
                        Ver los {expressSearchResults.length} en el catálogo
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    )}
                  </div>

                  {expressSearchResults.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#082229]/15 bg-white/60 px-6 py-12 text-center">
                      <Search className="h-7 w-7 text-[#0d7c8c]/55" aria-hidden="true" />
                      <p className="mt-3 text-base font-bold text-[#082229]">
                        Sin coincidencias para &ldquo;{quoteQuery.trim()}&rdquo;
                      </p>
                      <p className="mt-1 text-sm text-[#163840]/70">
                        Prueba con otra palabra o revisa el catálogo completo por marca.
                      </p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {expressSearchResults.slice(0, EXPRESS_RESULTS_LIMIT).map((product) => {
                        const qty = quantityByProduct.get(product.id) ?? 0;
                        return (
                          <div
                            key={product.id}
                            className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 transition ${
                              qty > 0
                                ? "border-[#0d7c8c]/50 bg-[#EEF8F9] shadow-[0_4px_14px_rgba(13,124,140,0.09)]"
                                : "border-[#082229]/[0.08] bg-white/95 hover:border-[#0d7c8c]/35 hover:bg-white"
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <p
                                title={product.name}
                                className="line-clamp-2 text-[13.5px] font-bold leading-snug text-[#082229]"
                              >
                                {product.name}
                              </p>
                              <span className="mt-1 inline-flex max-w-full items-center gap-1.5 text-xs font-medium text-[#163840]/65">
                                <span
                                  aria-hidden="true"
                                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                                  style={{ backgroundColor: product.color }}
                                />
                                <span className="truncate">{product.categoryName}</span>
                              </span>
                            </div>

                            <div className="shrink-0">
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
                                  className="inline-flex h-8.5 cursor-pointer items-center gap-1 rounded-full border border-[#082229]/12 bg-[#F4FAFA] px-3 text-xs font-bold text-[#082229] transition hover:border-[#082229] hover:bg-[#082229] hover:text-white"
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
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              ) : (
                <div className="mt-5">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#163840]/60">
                      Explora directamente por marca o línea
                    </p>
                    <Link
                      href={quoteArea === "all" ? "/catalogo" : `/catalogo?area=${quoteArea}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0d7c8c] transition hover:text-[#082229]"
                    >
                      Ver todas las categorías
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>

                  {/* Directorio limpio de marcas y categorías que abren /catalogo ya filtrado */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {directoryCategories.map((cat) => (
                      <Link
                        key={cat.name}
                        href={`/catalogo?categoria=${encodeURIComponent(cat.name)}`}
                        className="group relative flex min-h-[82px] items-center justify-between gap-3 overflow-hidden rounded-2xl border border-[#082229]/[0.08] bg-white/95 px-4 py-3.5 transition-[border-color,background-color] duration-200 hover:border-[#0d7c8c]/35 hover:bg-[#F7FCFC]"
                      >
                        <div className="min-w-0 pl-1">
                          <div className="flex items-center gap-2.5">
                            <CategoryGlyph name={cat.name} color={cat.color} />
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-extrabold text-[#082229] transition-colors group-hover:text-[#0d7c8c]">
                                {cat.name}
                              </p>
                              <p className="mt-1 text-[11.5px] font-semibold text-[#163840]/55 tabular-nums">
                                {cat.count} productos
                              </p>
                            </div>
                          </div>
                        </div>

                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#082229]/[0.08] bg-white text-[#163840]/45 transition-[color,background-color,border-color,transform] duration-200 group-hover:border-[#0d7c8c]/25 group-hover:bg-[#E8F5F6] group-hover:text-[#0d7c8c] group-hover:translate-x-1">
                          <ArrowRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </span>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>

          </div>
        </div>
      </section>

      {/* 5. CONTACTO Y PREGUNTAS FRECUENTES — Layout 2 columnas original con el vial integrado junto al titular */}
      <section id="contacto" ref={contactRef} className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-[#071D25] via-[#0B2B36] to-[#103A47]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_45%_at_86%_16%,rgba(133,175,61,0.22),transparent_68%),radial-gradient(ellipse_52%_44%_at_16%_24%,rgba(53,167,180,0.24),transparent_68%),radial-gradient(ellipse_56%_46%_at_78%_88%,rgba(56,189,248,0.18),transparent_68%)]" />
          <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35A7B4]/45 to-transparent" />
        </div>

        <div className="relative z-20 mx-auto max-w-7xl px-6 py-14 sm:px-8 lg:px-10 lg:py-16">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[0.92fr_190px_1.18fr] lg:items-center lg:gap-6">
            {/* Columna izquierda: titular editorial + tarjeta oscura "¿Otra duda?" */}
            <div>
              <p className="inline-flex items-center gap-2.5 text-xs font-bold uppercase tracking-[0.2em] text-cyan-300/90">
                <span
                  className="h-[3px] w-7 rounded-full bg-gradient-to-r from-cyan-400 to-lime-400"
                  aria-hidden="true"
                />
                Preguntas
              </p>

              <h2 className="mt-3 text-4xl font-extrabold leading-[1.03] tracking-[-0.03em] text-white sm:text-[2.65rem]">
                Preguntas{" "}
                <span className="bg-gradient-to-r from-[#38bdf8] via-[#4ade80] to-[#a3e635] bg-clip-text text-transparent">
                  frecuentes
                </span>
              </h2>

              <p className="mt-3 text-sm leading-relaxed text-teal-100/75 sm:text-[15px]">
                Lo que más nos consultan antes de armar su cotización.
              </p>

              {/* Tarjeta oscura petróleo profunda "¿Otra duda?" */}
              <div className="relative mt-6 overflow-hidden rounded-3xl border border-cyan-300/18 bg-gradient-to-br from-[#05161D]/92 via-[#09242E]/90 to-[#0C313E]/90 p-6 text-white shadow-[0_24px_50px_rgba(0,0,0,0.38),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-10 -right-6 select-none text-[160px] font-black leading-none text-[#a3e635]/10"
                >
                  ?
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-8 -right-8 h-36 w-36 rounded-full bg-[#35A7B4]/22 blur-3xl"
                />

                <div className="relative">
                  <div className="flex items-center gap-3">
                    <Image
                      src="/logo-round.png"
                      alt="ProSalud"
                      width={40}
                      height={40}
                      className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white/20"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-white">
                        ProSalud Servicios Integrales
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-teal-200/75">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#a3e635]"
                        />
                        Valera · 8:00 a.m. – 6:00 p.m.
                      </p>
                    </div>
                  </div>

                  <h3 className="mt-5 text-2xl font-extrabold tracking-tight text-white">
                    ¿Otra duda?
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-teal-100/75">
                    Escríbenos y te orientamos directamente por WhatsApp.
                  </p>

                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#85AF3D] px-5 text-sm font-bold text-white shadow-[0_10px_26px_rgba(133,175,61,0.34)] transition hover:bg-[#769E32] active:scale-[0.99]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Preguntar por WhatsApp
                  </a>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/12 pt-3.5 text-xs text-teal-100/75">
                    <a
                      href={HERO_WHATSAPP_URL}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-white/90 transition hover:text-[#a3e635]"
                    >
                      <Phone className="h-3.5 w-3.5 text-[#a3e635]" aria-hidden="true" />
                      0412-2230842
                    </a>
                    <div className="flex items-center gap-3">
                      <Link
                        href="/catalogo"
                        className="font-semibold text-cyan-200 transition hover:text-white"
                      >
                        Catálogo
                      </Link>
                      <a
                        href={GOOGLE_MAPS_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-cyan-200 transition hover:text-white"
                      >
                        Maps
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Columna central: slot real del vial 3D entre el bloque de contacto y las preguntas */}
            <div
              ref={contactVialSlotRef}
              aria-hidden="true"
              className="relative hidden h-[280px] w-full lg:block"
            >
              <div className="pointer-events-none absolute left-1/2 top-1/2 h-[230px] w-[230px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/20 blur-3xl" />
              <div className="pointer-events-none absolute left-[56%] top-[60%] h-[170px] w-[170px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#a3e635]/18 blur-3xl" />
            </div>

            {/* Columna derecha: 4 tarjetas desplegables estilo oscuro/chat */}
            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const Icon = faq.icon;
                const isOpen = activeFaqIndex === idx;
                return (
                  <div
                    key={faq.question}
                    className={`relative overflow-hidden rounded-3xl border transition-all duration-300 ease-out backdrop-blur-md ${
                      isOpen
                        ? "border-cyan-300/35 bg-[#05161D]/92 text-white shadow-[0_24px_50px_rgba(0,0,0,0.44),inset_0_1px_0_rgba(255,255,255,0.1)]"
                        : "border-white/14 bg-white/[0.07] text-white hover:border-cyan-300/35 hover:bg-white/[0.11]"
                    }`}
                  >
                    {isOpen && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-12 -right-12 h-36 w-36 rounded-full bg-[#35A7B4]/22 blur-3xl"
                      />
                    )}

                    <button
                      type="button"
                      onClick={() => setActiveFaqIndex(isOpen ? -1 : idx)}
                      aria-expanded={isOpen}
                      className={`relative flex w-full cursor-pointer items-center justify-between gap-4 px-5 py-4 text-left transition-colors ${
                        isOpen ? "border-b border-white/10" : ""
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3.5">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors duration-300 ${
                            isOpen
                              ? "bg-cyan-400/15 text-cyan-300"
                              : "bg-white/[0.1] text-cyan-300"
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <span className="text-[14.5px] font-bold leading-snug text-white sm:text-[15.5px]">
                          {faq.question}
                        </span>
                      </div>

                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                          isOpen
                            ? "border-[#a3e635]/50 bg-[#a3e635]/12 text-[#a3e635]"
                            : "border-white/18 bg-white/[0.06] text-teal-100/85"
                        }`}
                      >
                        {isOpen ? (
                          <X className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                    </button>

                    <div
                      className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                        isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                      }`}
                    >
                      <div className="overflow-hidden">
                        <div className="relative space-y-3.5 px-5 pb-5 pt-4">
                          <div className="flex justify-end">
                            <span className="inline-flex rounded-2xl rounded-tr-sm bg-gradient-to-r from-[#2EAAB8] to-[#85AF3D] px-4 py-2 text-xs font-bold text-white shadow-[0_6px_18px_rgba(46,170,184,0.28)] sm:text-[13px]">
                              {faq.shortPrompt}
                            </span>
                          </div>

                          <div className="flex items-start gap-3">
                            <Image
                              src="/logo-round.png"
                              alt="ProSalud"
                              width={32}
                              height={32}
                              className="mt-0.5 h-8 w-8 shrink-0 rounded-full object-cover ring-2 ring-white/15"
                            />
                            <div className="flex-1 rounded-2xl rounded-tl-sm border border-white/12 bg-white/[0.07] px-4 py-3 text-[13px] leading-[1.65] text-teal-50/90 backdrop-blur-sm sm:text-[13.5px]">
                              {faq.answer}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Botón flotante de acceso rápido al catálogo (solo en la vista principal) */}
      <Link
        href="/catalogo"
        aria-label="Ir al catálogo de productos"
        className="group fixed bottom-5 right-5 z-30 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-gradient-to-r from-[#061820]/92 via-[#0A2732]/92 to-[#0E3642]/92 py-2 pl-2 pr-4 text-white shadow-[0_14px_34px_rgba(4,17,22,0.38),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-xl transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-300/50 hover:shadow-[0_18px_42px_rgba(13,124,140,0.35)] active:scale-[0.98] sm:bottom-6 sm:right-6"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-[#2EAAB8] to-[#85AF3D] text-white shadow-[0_6px_16px_rgba(46,170,184,0.35)] transition-transform duration-300 group-hover:scale-105">
          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
        </span>
        <span className="text-sm font-bold tracking-tight text-white">Catálogo</span>
        <ArrowRight
          className="h-4 w-4 text-[#a3e635] transition-transform duration-200 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </Link>
    </div>
  );
}
