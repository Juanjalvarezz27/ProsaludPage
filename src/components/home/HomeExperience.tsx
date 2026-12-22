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
  ClipboardList,
  Clock,
  FlaskConical,
  MapPin,
  MessageCircle,
  Microscope,
  Phone,
  Plus,
  Search,
  TestTube2,
  X,
} from "lucide-react";
import { BRAND_COLORS } from "@/data/catalog";
import { setVialTarget } from "@/lib/vial-store";
import { buildWhatsAppQuoteUrl, useQuoteStore } from "@/lib/quote-store";
import type { HeroCatalogStats } from "@/lib/neon-stats";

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

interface FeaturedArea {
  id: string;
  title: string;
  subtitle: string;
  countLabel: string;
  color: string;
  accentText: string;
  icon: typeof FlaskConical;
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

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface HomeExperienceProps {
  heroStats: HeroCatalogStats;
}

export function HomeExperience({ heroStats }: HomeExperienceProps) {
  const quote = useQuoteStore();

  const heroRef = useRef<HTMLElement | null>(null);
  const aboutRef = useRef<HTMLElement | null>(null);
  const groupsRef = useRef<HTMLElement | null>(null);
  const placeholderRef = useRef<HTMLElement | null>(null);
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

  useEffect(() => {
    featuredAreasRef.current = featuredAreas;
  }, [featuredAreas]);

  const activeArea =
    featuredAreas.find((a) => a.id === activeAreaId) ?? featuredAreas[0];

  const [brandsRowA, brandsRowB] = useMemo(() => {
    const mid = Math.ceil(heroStats.brands.length / 2);
    return [heroStats.brands.slice(0, mid), heroStats.brands.slice(mid)];
  }, [heroStats.brands]);

  // Controlador continuo de scroll sincronizado con las 4 secciones compactas de Home
  useEffect(() => {
    let rafId: number | null = null;

    const sectionProgress = (el: HTMLElement | null): number => {
      if (!el) return -1;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = rect.height + vh * 0.5;
      if (total <= 0) return 0;
      return (vh * 0.62 - rect.top) / total;
    };

    const evaluate = () => {
      rafId = null;
      const isDesktop = window.innerWidth >= 1024;
      const vh = window.innerHeight || 1;

      const sections = [
        { id: "hero", el: heroRef.current },
        { id: "about", el: aboutRef.current },
        { id: "groups", el: groupsRef.current },
        { id: "placeholder", el: placeholderRef.current },
        { id: "contact", el: contactRef.current },
      ];

      const focusY = vh * 0.45;
      let currentId = "hero";
      let bestDistance = Infinity;

      for (const s of sections) {
        if (!s.el) continue;
        const rect = s.el.getBoundingClientRect();
        if (rect.top <= focusY && rect.bottom >= focusY) {
          currentId = s.id;
          bestDistance = 0;
          break;
        }
        const dist = Math.min(Math.abs(rect.top - focusY), Math.abs(rect.bottom - focusY));
        if (dist < bestDistance) {
          bestDistance = dist;
          currentId = s.id;
        }
      }

      if (currentId === "hero") {
        const heroRect = heroRef.current?.getBoundingClientRect();
        const p = heroRect
          ? clamp01(-heroRect.top / Math.max(1, heroRect.height * 0.85))
          : 0;
        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? lerp(0, 0.22, p) : 0,
          screenY: isDesktop ? 0.02 : 0.18,
          scale: isDesktop ? 1.16 : 0.82,
          rotX: 0.05,
          rotY: p * 0.35,
          rotZ: -0.02,
          spinSpeed: 0,
          explode: 0,
          agitate: 0,
          showcase: 0,
          heroPose: 1,
          capOpen: 0,
          liquidLevel: 0.92,
          liquidColor: BRAND_COLORS.teal,
          glow: 0.16,
          waveStrength: 0.78,
        });
        return;
      }

      if (currentId === "about") {
        const p = clamp01(sectionProgress(aboutRef.current));
        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? 0.54 : 0.62,
          screenY: isDesktop ? 0.0 : 0.42,
          scale: isDesktop ? 0.9 : 0.38,
          rotX: 0.06,
          rotY: 0.08 + p * 0.5,
          rotZ: -0.02,
          spinSpeed: 0.36,
          explode: 0,
          agitate: 0,
          showcase: 1,
          heroPose: 0,
          capOpen: 0,
          liquidLevel: 0.94,
          liquidColor: "#073A46",
          glow: 0.02,
          waveStrength: 0.74,
        });
        return;
      }

      if (currentId === "groups") {
        const p = clamp01(sectionProgress(groupsRef.current));
        const areasList = featuredAreasRef.current;
        const scrollIndex = Math.min(
          areasList.length - 1,
          Math.max(0, Math.floor(p * areasList.length))
        );
        const targetAreaId = hoveredAreaRef.current ?? areasList[scrollIndex]?.id;
        const selected =
          areasList.find((a) => a.id === targetAreaId) ?? areasList[0];

        setActiveAreaId((prev) => (prev === selected.id ? prev : selected.id));

        // Vial en carril izquierdo limpio (240px) sincronizado al color del área señalada
        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? -0.68 : 0.66,
          screenY: isDesktop ? 0.04 : 0.52,
          scale: isDesktop ? 0.72 : 0.36,
          rotX: 0.08,
          rotY: 0.08 + p * 1.1,
          rotZ: 0,
          spinSpeed: 0.65,
          explode: 0,
          agitate: 1,
          showcase: 0,
          heroPose: 0,
          capOpen: 0,
          liquidLevel: 0.92,
          liquidColor: selected.color,
          glow: 0.24,
          waveStrength: 0.95,
        });
        return;
      }

      if (currentId === "placeholder") {
        const pMid = clamp01(sectionProgress(placeholderRef.current));
        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? 0.52 : 0.62,
          screenY: isDesktop ? 0.0 : 0.46,
          scale: isDesktop ? 0.86 : 0.36,
          rotX: 0.06,
          rotY: 0.1 + pMid * 0.6,
          rotZ: -0.02,
          spinSpeed: 0.34,
          explode: 0,
          agitate: 0,
          showcase: 1,
          heroPose: 0,
          capOpen: 0,
          liquidLevel: 0.94,
          liquidColor: "#073A46",
          glow: 0.04,
          waveStrength: 0.68,
        });
        return;
      }

      // Sección 5 (#contacto): vial en el centro cerrando el arco narrativo igual que el Hero
      const pContact = clamp01(sectionProgress(contactRef.current));
      const slotRect = isDesktop ? contactVialSlotRef.current?.getBoundingClientRect() : null;
      const vw = window.innerWidth || 1;
      const slotScreenX =
        slotRect && slotRect.width > 0
          ? ((slotRect.left + slotRect.width / 2) / vw) * 2 - 1
          : -0.05;
      const slotScreenY =
        slotRect && slotRect.height > 0
          ? -(((slotRect.top + slotRect.height / 2) / vh) * 2 - 1)
          : 0;

      setVialTarget({
        mode: "home",
        visible: true,
        screenX: isDesktop ? slotScreenX : 0.7,
        screenY: isDesktop ? slotScreenY : 0.54,
        scale: isDesktop ? 0.68 : 0.32,
        rotX: 0.05,
        rotY: (pContact - 0.5) * 0.2,
        rotZ: 0,
        spinSpeed: 0,
        explode: 0,
        agitate: 0,
        showcase: 0,
        heroPose: 1,
        capOpen: 0,
        liquidLevel: 0.96,
        liquidColor: BRAND_COLORS.teal,
        glow: 0.22,
        waveStrength: 0.66,
      });
    };

    const schedule = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(evaluate);
    };

    evaluate();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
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
    <div>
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
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-center lg:gap-10">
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
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-[240px_1fr] lg:items-center">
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

          {/* Cintas continuas en movimiento opuesto con las marcas reales (puramente visuales) */}
          <div className="mt-10 border-t border-white/10 pt-7">
            <p className="text-center text-[11px] font-bold uppercase tracking-[0.22em] text-cyan-200/70">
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
                        className="inline-flex items-center gap-8 text-lg font-bold tracking-tight text-white/55 transition-colors hover:text-white sm:text-2xl"
                      >
                        <span>{brand.name}</span>
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-cyan-400/60"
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
                        className="inline-flex items-center gap-8 text-lg font-bold tracking-tight text-white/45 transition-colors hover:text-[#a3e635] sm:text-2xl"
                      >
                        <span>{brand.name}</span>
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-[#a3e635]/60"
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

      {/* 4. SECCIÓN INTERMEDIA RESERVADA (vacía por ahora) — Fondo pastel alternando con Sección 3 oscura */}
      <section
        id="seccion-intermedia"
        ref={placeholderRef}
        aria-label="Sección reservada"
        className="relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-[#D4E7E8] via-[#D2E6DC] to-[#D4E6C6]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_58%_54%_at_84%_18%,rgba(26,107,120,0.26),transparent_68%),radial-gradient(ellipse_62%_56%_at_14%_82%,rgba(133,175,61,0.34),transparent_66%),radial-gradient(ellipse_52%_48%_at_72%_84%,rgba(133,175,61,0.24),transparent_68%)]" />
        </div>
        <div className="relative z-20 mx-auto min-h-[60svh] max-w-7xl px-6 py-16 sm:px-8 lg:px-10" />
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
    </div>
  );
}
