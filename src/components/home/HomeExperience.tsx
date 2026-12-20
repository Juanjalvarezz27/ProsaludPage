"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  FlaskConical,
  Layers,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Search,
  Sparkles,
} from "lucide-react";
import {
  BRAND_COLORS,
  BRANDS,
  PRODUCT_GROUPS,
  SITE_STATS,
} from "@/data/catalog";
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
  answer: string;
}

const FAQS: FaqItem[] = [
  {
    question: "¿Cómo solicito una cotización formal para mi laboratorio o clínica?",
    answer:
      "Solo busca los productos en nuestro catálogo, agrégalos a tu lista y presiona Enviar por WhatsApp. Recibirás proforma formal con precios, disponibilidad y tiempos de entrega el mismo día.",
  },
  {
    question: "¿Manejan cadena de frío y documentación técnica para reactivos?",
    answer:
      "Sí. Todos los reactivos termosensibles se despachan con control de temperatura verificado, certificados de análisis (CoA), fichas técnicas y registro sanitario vigente.",
  },
  {
    question: "¿Cuál es el pedido mínimo y en qué horario atienden?",
    answer:
      "No exigimos montos mínimos para insumos de reposición. Atendemos de lunes a sábado de 7:30 a 18:00 con asesoría técnica directa y envíos programados a todo el país.",
  },
  {
    question: "¿Pueden cotizar marcas o presentaciones que no aparezcan en stock inmediato?",
    answer:
      "Sí. Trabajamos directamente con las 19 marcas representadas y gestionamos importaciones bajo pedido para reactivos especializados y equipos de diagnóstico.",
  },
];

const QUOTE_STEPS = [
  {
    id: 1,
    badge: "Paso 01",
    title: "Busca",
    vialCue: "Tapa abierta",
    description:
      "Filtra entre 13 grupos clínicos y 19 marcas internacionales por nombre, código SKU o área de trabajo.",
    icon: Search,
    color: "#35A7B4",
  },
  {
    id: 2,
    badge: "Paso 02",
    title: "Arma tu lista",
    vialCue: "Llenado progresivo",
    description:
      "Agrega reactivos e insumos a tu cotización con un clic. El vial refleja tu avance en tiempo real.",
    icon: FlaskConical,
    color: "#4EB5A3",
  },
  {
    id: 3,
    badge: "Paso 03",
    title: "Envía por WhatsApp",
    vialCue: "Vial sellado y listo",
    description:
      "Cierra tu solicitud y envíala formateada directo a nuestro equipo asesor sin llenar formularios largos.",
    icon: MessageCircle,
    color: "#85AF3D",
  },
];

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
  const statsRef = useRef<HTMLElement | null>(null);
  const brandsRef = useRef<HTMLElement | null>(null);
  const stepsRef = useRef<HTMLElement | null>(null);
  const contactRef = useRef<HTMLElement | null>(null);

  const hoveredGroupRef = useRef<string | null>(null);
  const manualStepRef = useRef<number | null>(null);

  const [activeGroupId, setActiveGroupId] = useState<string>(PRODUCT_GROUPS[0].id);
  const [statsProgress, setStatsProgress] = useState<number>(0);
  const [brandsShift, setBrandsShift] = useState<number>(0);
  const [activeStep, setActiveStep] = useState<number>(1);
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);

  const activeGroup =
    PRODUCT_GROUPS.find((g) => g.id === activeGroupId) ?? PRODUCT_GROUPS[0];

  // Controlador continuo de scroll que mueve el vial sin saltos en las 6 secciones
  useEffect(() => {
    let rafId: number | null = null;

    const sectionProgress = (el: HTMLElement | null): number => {
      if (!el) return -1;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const total = rect.height + vh * 0.55;
      if (total <= 0) return 0;
      return (vh * 0.65 - rect.top) / total;
    };

    const evaluate = () => {
      rafId = null;
      const isDesktop = window.innerWidth >= 1024;
      const vh = window.innerHeight || 1;

      const sections = [
        { id: "hero", el: heroRef.current },
        { id: "about", el: aboutRef.current },
        { id: "groups", el: groupsRef.current },
        { id: "stats", el: statsRef.current },
        { id: "brands", el: brandsRef.current },
        { id: "steps", el: stepsRef.current },
        { id: "contact", el: contactRef.current },
      ];

      // Identificar la sección cuyo centro está más cerca del foco visual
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

      // Actualizar contadores de la sección Cifras
      const pStats = clamp01(sectionProgress(statsRef.current) * 1.15);
      setStatsProgress((prev) => (Math.abs(prev - pStats) > 0.01 ? pStats : prev));

      // Desplazar sutilmente la cinta de marcas con el scroll
      const pBrands = clamp01(sectionProgress(brandsRef.current));
      setBrandsShift((prev) => (Math.abs(prev - pBrands) > 0.005 ? pBrands : prev));

      if (currentId === "hero") {
        // Progreso real de salida desde scrollY=0 para que en el tope el vial quede en screenX=0 exacto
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
          spinSpeed: 0.08,
          explode: 0,
          capOpen: 0,
          liquidLevel: 0.92,
          liquidColor: BRAND_COLORS.teal,
          glow: 0.14,
          waveStrength: 0.42,
        });
        return;
      }

      if (currentId === "about") {
        const p = clamp01(sectionProgress(aboutRef.current));
        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? 0.48 : 0.48,
          screenY: isDesktop ? 0.0 : 0.36,
          scale: isDesktop ? 1.06 : 0.46,
          rotX: 0.06,
          rotY: 0.08 + p * 0.55,
          rotZ: -0.03,
          spinSpeed: 0.1,
          explode: 0,
          capOpen: 0,
          liquidLevel: 0.94,
          liquidColor: "#073A46",
          glow: 0.02,
          waveStrength: 0.34,
        });
        return;
      }

      if (currentId === "groups") {
        const p = clamp01(sectionProgress(groupsRef.current));
        const scrollIndex = Math.min(
          PRODUCT_GROUPS.length - 1,
          Math.floor(p * PRODUCT_GROUPS.length)
        );
        const targetGroupId = hoveredGroupRef.current ?? PRODUCT_GROUPS[scrollIndex].id;
        const grp =
          PRODUCT_GROUPS.find((g) => g.id === targetGroupId) ?? PRODUCT_GROUPS[0];

        setActiveGroupId((prev) => (prev === grp.id ? prev : grp.id));

        // Despiece progresivo que sube y empieza a replegarse al salir hacia Cifras
        const explodeCurve = p < 0.82 ? clamp01(p / 0.68) : lerp(1, 0.35, (p - 0.82) / 0.18);

        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? -0.56 : 0.62,
          screenY: isDesktop ? -0.08 : 0.52,
          scale: isDesktop ? 0.9 : 0.44,
          rotX: 0.11,
          rotY: 0.1 + p * 1.4,
          rotZ: isDesktop ? 0.05 : -0.04,
          spinSpeed: 0.18,
          explode: explodeCurve * 0.95,
          capOpen: 0,
          liquidLevel: 0.92,
          liquidColor: grp.color,
          glow: 0.16,
          waveStrength: 0.5,
        });
        return;
      }

      if (currentId === "stats") {
        const p = clamp01(sectionProgress(statsRef.current) * 1.15);
        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? 0.48 : 0.60,
          screenY: isDesktop ? -0.02 : 0.54,
          scale: isDesktop ? 1.0 : 0.48,
          rotX: 0.06,
          rotY: -0.08 + p * 0.8,
          rotZ: -0.03,
          spinSpeed: 0.2,
          explode: 0,
          capOpen: 0,
          liquidLevel: lerp(0.24, 1.0, p),
          liquidColor: p > 0.68 ? BRAND_COLORS.green : BRAND_COLORS.teal,
          glow: p > 0.85 ? 0.32 : 0.1,
          waveStrength: 0.68,
        });
        return;
      }

      if (currentId === "brands") {
        const p = clamp01(sectionProgress(brandsRef.current));
        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? -0.54 : 0.60,
          screenY: isDesktop ? -0.01 : 0.54,
          scale: isDesktop ? 0.95 : 0.46,
          rotX: 0.08,
          rotY: -0.08 + p * Math.PI * 2.4,
          rotZ: 0.04,
          spinSpeed: 0.12,
          explode: 0,
          capOpen: 0,
          liquidLevel: 0.95,
          liquidColor: BRAND_COLORS.teal,
          glow: 0.12,
          waveStrength: 0.35,
        });
        return;
      }

      if (currentId === "steps") {
        const p = clamp01(sectionProgress(stepsRef.current));
        const derivedStep = p < 0.36 ? 1 : p < 0.7 ? 2 : 3;
        const step = manualStepRef.current ?? derivedStep;
        setActiveStep((prev) => (prev === step ? prev : step));

        if (step === 1) {
          setVialTarget({
            mode: "home",
            visible: true,
            screenX: isDesktop ? 0.48 : 0.60,
            screenY: isDesktop ? -0.08 : 0.52,
            scale: isDesktop ? 0.94 : 0.48,
            rotX: 0.1,
            rotY: -0.08,
            rotZ: -0.04,
            spinSpeed: 0.15,
            explode: 0,
            capOpen: 0.94,
            liquidLevel: 0.24,
            liquidColor: "#35A7B4",
            glow: 0.05,
            waveStrength: 0.3,
          });
        } else if (step === 2) {
          setVialTarget({
            mode: "home",
            visible: true,
            screenX: isDesktop ? 0.48 : 0.60,
            screenY: isDesktop ? -0.08 : 0.52,
            scale: isDesktop ? 0.96 : 0.48,
            rotX: 0.08,
            rotY: 0.3,
            rotZ: -0.03,
            spinSpeed: 0.2,
            explode: 0,
            capOpen: 0.82,
            liquidLevel: 0.96,
            liquidColor: "#4EB5A3",
            glow: 0.18,
            waveStrength: 0.88,
          });
        } else {
          setVialTarget({
            mode: "home",
            visible: true,
            screenX: isDesktop ? 0.48 : 0.60,
            screenY: isDesktop ? -0.03 : 0.54,
            scale: isDesktop ? 1.02 : 0.5,
            rotX: 0.05,
            rotY: Math.PI - 0.08,
            rotZ: 0.03,
            spinSpeed: 0.22,
            explode: 0,
            capOpen: 0,
            liquidLevel: 1.0,
            liquidColor: BRAND_COLORS.green,
            glow: 0.95,
            waveStrength: 0.42,
          });
        }
        return;
      }

      // Contacto y preguntas frecuentes: gesto sereno de cierre
      const pContact = clamp01(sectionProgress(contactRef.current));
      setVialTarget({
        mode: "home",
        visible: true,
        screenX: isDesktop ? 0.50 : 0.60,
        screenY: isDesktop ? -0.04 : 0.54,
        scale: isDesktop ? 0.94 : 0.46,
        rotX: 0.06,
        rotY: -0.08 + pContact * 0.55,
        rotZ: 0.03,
        spinSpeed: 0.16,
        explode: 0,
        capOpen: 0,
        liquidLevel: 0.95,
        liquidColor: BRAND_COLORS.teal,
        glow: 0.24,
        waveStrength: 0.28,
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

  const handleGroupFocus = (groupId: string | null) => {
    hoveredGroupRef.current = groupId;
    if (groupId) {
      const grp = PRODUCT_GROUPS.find((g) => g.id === groupId);
      if (grp) {
        setActiveGroupId(grp.id);
        setVialTarget({ liquidColor: grp.color });
      }
    }
  };

  const handleManualStep = (stepId: number) => {
    manualStepRef.current = stepId;
    setActiveStep(stepId);
    const isDesktop = typeof window !== "undefined" && window.innerWidth >= 1024;
    if (stepId === 1) {
      setVialTarget({
        screenX: isDesktop ? 0.48 : 0.60,
        screenY: isDesktop ? -0.08 : 0.52,
        scale: isDesktop ? 0.94 : 0.48,
        capOpen: 0.94,
        liquidLevel: 0.24,
        liquidColor: "#35A7B4",
        glow: 0.05,
        waveStrength: 0.3,
      });
    } else if (stepId === 2) {
      setVialTarget({
        screenX: isDesktop ? 0.48 : 0.60,
        screenY: isDesktop ? -0.08 : 0.52,
        scale: isDesktop ? 0.96 : 0.48,
        capOpen: 0.82,
        liquidLevel: 0.96,
        liquidColor: "#4EB5A3",
        glow: 0.18,
        waveStrength: 0.88,
      });
    } else {
      setVialTarget({
        screenX: isDesktop ? 0.48 : 0.60,
        screenY: isDesktop ? -0.03 : 0.54,
        scale: isDesktop ? 1.02 : 0.5,
        capOpen: 0,
        liquidLevel: 1.0,
        liquidColor: BRAND_COLORS.green,
        glow: 0.95,
        waveStrength: 0.42,
      });
    }
  };

  // Valores reales de Neon sincronizados con el llenado del vial en Cifras
  const shownProducts = Math.round(heroStats.totalProducts * Math.max(0.12, statsProgress));
  const shownBrands = Math.max(1, Math.round(heroStats.totalBrands * Math.max(0.15, statsProgress)));
  const shownGroups = Math.max(
    1,
    Math.round(heroStats.totalProductTypes * Math.max(0.15, statsProgress))
  );

  const whatsappUrl = buildWhatsAppQuoteUrl(quote);

  return (
    <div>
      {/* 1. INICIO — Composición panorámica de lado a lado con protagonismo de marca y vial 3D */}
      <section
        id="inicio"
        ref={heroRef}
        className="relative overflow-hidden"
      >
        {/* Escenario oscuro petróleo detrás del canvas 3D (z-10) con foco luminoso hacia la derecha */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-[#06161C] via-[#0B2730] to-[#103B47]"
        >
          {/* Halo dual detrás del frasco: brillo cian superior-izquierdo + brillo verde lima inferior-derecho */}
          <div className="pointer-events-none absolute left-[45%] top-[24%] h-[260px] w-[260px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-400/20 blur-3xl lg:left-[47%] lg:top-[42%] lg:h-[360px] lg:w-[360px]" />
          <div className="pointer-events-none absolute left-[55%] top-[34%] h-[240px] w-[240px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-lime-400/15 blur-3xl lg:left-[54%] lg:top-[56%] lg:h-[330px] lg:w-[330px]" />
          {/* Sombra elíptica oscura suave debajo de la base del frasco */}
          <div className="pointer-events-none absolute left-1/2 top-[43%] h-10 w-44 -translate-x-1/2 rounded-full bg-black/55 blur-2xl lg:top-[73%] lg:h-12 lg:w-64" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#35A7B4]/40 to-transparent" />
        </div>

        <div className="relative z-20 mx-auto flex min-h-svh w-full max-w-7xl flex-col justify-center px-6 pb-16 pt-28 sm:px-8 lg:px-10 lg:py-24">
          {/* Rejilla de 3 columnas con proporción ampliada para evitar saltos de línea no deseados */}
          <div className="grid items-center gap-8 pt-[215px] text-center sm:pt-[240px] lg:grid-cols-[1.3fr_0.85fr_1.15fr] lg:gap-8 lg:pt-0 lg:text-left">
            {/* Columna izquierda: línea editorial de ubicación y titular bold proporcionado */}
            <div className="flex flex-col items-center translate-y-0 lg:items-start lg:-translate-y-3">
              <p className="inline-flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-cyan-200/80">
                <span className="h-px w-7 bg-gradient-to-r from-cyan-400 to-lime-400" aria-hidden="true" />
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

            {/* Columna central reservada para el frasco 3D */}
            <div aria-hidden="true" className="hidden lg:block" />

            {/* Columna derecha abierta con ritmo simétrico a la izquierda: propuesta, CTAs limpios y 3 filas de contacto */}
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

          {/* Señal discreta centrada bajo el vial */}
          <div className="mt-10 flex justify-center lg:absolute lg:inset-x-0 lg:bottom-7 lg:mt-0">
            <a
              href="#quienes-somos"
              className="group inline-flex items-center gap-2 text-xs font-medium tracking-[0.18em] uppercase text-teal-200/60 transition hover:text-white"
            >
              <span>Desliza</span>
              <ArrowDown className="h-3.5 w-3.5 text-[#62D5E2] transition-transform duration-300 group-hover:translate-y-0.5 motion-safe:animate-bounce" />
            </a>
          </div>
        </div>
      </section>

      {/* 2. QUIÉNES SOMOS — Rediseño glass claro sobre el fondo pastel degradado actual */}
      <section
        id="quienes-somos"
        ref={aboutRef}
        className="relative overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-[#D4E7E8] via-[#D2E6DC] to-[#D4E6C6]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_58%_54%_at_84%_18%,rgba(26,107,120,0.26),transparent_68%),radial-gradient(ellipse_62%_56%_at_14%_82%,rgba(133,175,61,0.34),transparent_66%),radial-gradient(ellipse_52%_48%_at_72%_84%,rgba(133,175,61,0.24),transparent_68%)]" />
          {/* Resplandor radial blanco muy suave detrás del frasco para despegarlo del fondo pastel */}
          <div className="pointer-events-none absolute left-[74%] top-[50%] hidden h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/45 blur-3xl lg:block" />
        </div>

        <div className="relative z-20 mx-auto max-w-7xl px-6 py-14 sm:px-8 lg:px-10 lg:py-20">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1.25fr_0.75fr] lg:items-center lg:gap-10">
            <div>
              <p className="inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em] text-[#0b4f5c] sm:text-[13px]">
                <span
                  className="h-[3px] w-8 rounded-full bg-gradient-to-r from-[#2EAAB8] to-[#85B239]"
                  aria-hidden="true"
                />
                ¿Quiénes somos?
              </p>

              <h2 className="mt-4 text-4xl font-extrabold leading-[1.04] tracking-[-0.028em] text-[#082229] sm:text-5xl xl:text-[3.35rem]">
                <span className="text-[#1F97A6]">Pro</span>
                <span className="text-[#77A32E]">Salud</span>, abastecimiento real para tu
                laboratorio.
              </h2>

              <p className="mt-6 max-w-[540px] text-base font-normal leading-[1.75] text-[#163840]/80 text-pretty sm:text-[1.0625rem]">
                Desde <span className="font-semibold text-[#0d7c8c]">Valera, Trujillo</span>,
                acompañamos el trabajo diario de laboratorios clínicos, consultorios y centros de
                salud con insumos confiables, variedad real y atención cercana.
              </p>

              {/* Micro-bento compacto 2 + 1 mostrando las 3 informaciones a la vez */}
              <div className="mt-7 grid max-w-[640px] grid-cols-1 gap-3 sm:grid-cols-2">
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

              {/* Cierre enfocado en explorar la oferta y comunidad */}
              <div className="mt-6 flex flex-wrap items-center gap-4">
                <a
                  href="#grupos"
                  className="inline-flex items-center gap-2 rounded-full bg-[#082229] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0f3640]"
                >
                  Ver líneas de producto
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </a>

                <a
                  href={INSTAGRAM_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-[#0b4f5c] transition-colors hover:text-[#0284c7]"
                >
                  @prosalud.vzla
                </a>
              </div>
            </div>

            {/* Zona derecha reservada para el frasco 3D */}
            <div aria-hidden="true" className="hidden lg:block" />
          </div>
        </div>
      </section>

      {/* 3. QUÉ OFRECEMOS (13 GRUPOS) — Fondo celeste clínico suave separado de Quiénes somos */}
      <section
        id="grupos"
        ref={groupsRef}
        className="relative"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 border-t border-teal-950/8 bg-[#EDF5F7]"
        />
        <div className="relative z-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
        <div className="lg:pl-[38%]">
          <div className="max-w-xl rounded-2xl bg-white/85 p-1 backdrop-blur-[2px] lg:bg-transparent lg:p-0">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#35A7B4]">
              Qué ofrecemos
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0F2429] sm:text-4xl">
              {SITE_STATS.totalGroups} grupos especializados para cada área del laboratorio
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Pasa el cursor o recorre cada grupo: el vial se desarma para mostrar sus componentes y
              toma el color del área seleccionada.
            </p>

            {/* Indicador del grupo reflejado actualmente en el líquido del vial */}
            <div className="mt-5 inline-flex items-center gap-2.5 rounded-full border border-slate-200 bg-white/95 px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs">
              <span
                className="h-3 w-3 rounded-full transition-colors duration-300"
                style={{ backgroundColor: activeGroup.color }}
              />
              <span>Grupo en vista:</span>
              <span style={{ color: activeGroup.color }}>{activeGroup.name}</span>
              <span className="text-slate-400">· {activeGroup.count} prod.</span>
            </div>
          </div>

          <div
            className="mt-8 grid gap-3.5 sm:grid-cols-2"
            onMouseLeave={() => handleGroupFocus(null)}
          >
            {PRODUCT_GROUPS.map((group, idx) => {
              const isSelected = group.id === activeGroup.id;
              return (
                <Link
                  key={group.id}
                  href={`/catalogo?grupo=${group.id}`}
                  onMouseEnter={() => handleGroupFocus(group.id)}
                  onFocus={() => handleGroupFocus(group.id)}
                  className={`group relative flex flex-col justify-between rounded-2xl border p-4 transition-all duration-200 ${
                    isSelected
                      ? "border-teal-500/40 bg-white shadow-md shadow-teal-950/10"
                      : "border-slate-200/90 bg-white/92 hover:border-teal-400/50 hover:bg-white hover:shadow-sm"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
                        style={{ backgroundColor: group.accentBg, color: group.color }}
                      >
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: group.color }}
                        />
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                      <span className="text-xs font-semibold tabular-nums text-slate-500">
                        {group.count} productos
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-[#0F2429] group-hover:text-[#1A6B78]">
                      {group.name}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">
                      {group.description}
                    </p>
                  </div>

                  <div className="mt-3.5 flex items-center gap-1 text-xs font-semibold text-[#35A7B4]">
                    Ver en catálogo
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
        </div>
      </section>

      {/* 3. CIFRAS */}
      <section
        id="cifras"
        ref={statsRef}
        className="relative z-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="lg:w-[56%]">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#85AF3D]">
            Capacidad real
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0F2429] sm:text-4xl">
            Cifras que respaldan la continuidad de tu diagnóstico
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Mientras los indicadores avanzan, el vial vuelve a ensamblarse y se llena por completo:
            disponibilidad inmediata y trazabilidad constante.
          </p>

          {/* Indicador sincronizado del llenado */}
          <div className="mt-6 flex items-center gap-3">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="h-full rounded-full transition-all duration-150"
                style={{
                  width: `${Math.round(statsProgress * 100)}%`,
                  background: `linear-gradient(90deg, ${BRAND_COLORS.teal}, ${BRAND_COLORS.green})`,
                }}
              />
            </div>
            <span className="text-xs font-bold tabular-nums text-[#1A6B78]">
              {Math.round(statsProgress * 100)}%
            </span>
          </div>

          <div className="mt-7 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#35A7B4]">
                <Package className="h-5 w-5" />
              </div>
              <p className="mt-4 text-3xl font-bold tabular-nums text-[#0F2429]">
                +{shownProducts.toLocaleString("es-BO")}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">Productos disponibles</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Reactivos, consumibles y equipamiento con stock rotativo.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6E3] text-[#85AF3D]">
                <Sparkles className="h-5 w-5" />
              </div>
              <p className="mt-4 text-3xl font-bold tabular-nums text-[#0F2429]">
                {shownBrands}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">Marcas internacionales</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Fabricantes certificados con soporte técnico especializado.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E6F5F7] text-[#35A7B4]">
                <Layers className="h-5 w-5" />
              </div>
              <p className="mt-4 text-3xl font-bold tabular-nums text-[#0F2429]">
                {shownGroups}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">Grupos clínicos</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Cobertura completa desde preanalítica hasta control de calidad.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-xs">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EFF6E3] text-[#85AF3D]">
                <Clock className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xl font-bold text-[#0F2429]">
                {SITE_STATS.scheduleLabel}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-700">Horario continuo</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Atención directa para cotizaciones urgentes y reposiciones.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. MARCAS (19 MARCAS) */}
      <section
        id="marcas"
        ref={brandsRef}
        className="relative z-20 overflow-hidden py-14 lg:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="lg:pl-[38%]">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#35A7B4]">
              Alianzas de clase mundial
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0F2429] sm:text-4xl">
              {SITE_STATS.totalBrands} marcas líderes en diagnóstico clínico
            </h2>
            <p className="mt-3 max-w-xl text-base text-slate-600">
              Cada marca cuenta con trazabilidad, soporte postventa y disponibilidad directa en
              nuestro catálogo.
            </p>

            {/* Cinta horizontal reactiva al scroll sincronizada con el giro del vial */}
            <div className="mt-8 overflow-hidden rounded-2xl border border-teal-950/10 bg-white/90 py-4 shadow-xs backdrop-blur-sm">
              <div
                className="flex w-max gap-3 px-4 transition-transform duration-150 will-change-transform motion-reduce:transform-none"
                style={{ transform: `translate3d(${-brandsShift * 260}px, 0, 0)` }}
              >
                {BRANDS.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/catalogo?marca=${brand.id}`}
                    className="inline-flex shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-slate-50/90 px-4 py-2 text-sm font-semibold text-[#0F2429] transition hover:border-[#35A7B4] hover:bg-[#E6F5F7] hover:text-[#1A6B78]"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-[#35A7B4]" />
                    {brand.name}
                  </Link>
                ))}
              </div>
            </div>

            {/* Directorio limpio de las 19 marcas */}
            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {BRANDS.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/catalogo?marca=${brand.id}`}
                  className="rounded-xl border border-slate-200/80 bg-white/92 px-3.5 py-3 transition hover:border-[#35A7B4]/60 hover:shadow-xs"
                >
                  <p className="text-sm font-bold text-[#0F2429]">{brand.name}</p>
                  <p className="mt-0.5 text-[11px] text-slate-500">{brand.specialty}</p>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. CÓMO COTIZAR (3 PASOS) */}
      <section
        id="como-cotizar"
        ref={stepsRef}
        className="relative z-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="lg:w-[56%]">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#85AF3D]">
            Proceso ágil
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0F2429] sm:text-4xl">
            Cómo cotizar en 3 pasos simples
          </h2>
          <p className="mt-3 text-base text-slate-600">
            El vial acompaña cada etapa: se abre al buscar, se llena al armar tu lista y se sella
            listo para enviarse por WhatsApp.
          </p>

          <div className="mt-8 space-y-4">
            {QUOTE_STEPS.map((step) => {
              const Icon = step.icon;
              const isCurrent = activeStep === step.id;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => handleManualStep(step.id)}
                  onMouseLeave={() => {
                    manualStepRef.current = null;
                  }}
                  className={`w-full rounded-2xl border p-5 text-left transition-all ${
                    isCurrent
                      ? "border-[#35A7B4] bg-white shadow-md shadow-teal-950/10"
                      : "border-slate-200/90 bg-white/90 hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-white transition-transform"
                      style={{ backgroundColor: step.color }}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                          {step.badge}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                          style={{
                            backgroundColor: isCurrent ? `${step.color}1A` : "#F1F5F9",
                            color: isCurrent ? step.color : "#64748B",
                          }}
                        >
                          {step.vialCue}
                        </span>
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-[#0F2429]">{step.title}</h3>
                      <p className="mt-1 text-sm leading-relaxed text-slate-600">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={`inline-flex items-center gap-2 rounded-full bg-[#85AF3D] px-6 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#739B32] ${
                activeStep === 3 ? "ring-4 ring-[#85AF3D]/25" : ""
              }`}
            >
              <MessageCircle className="h-4 w-4" />
              Enviar cotización por WhatsApp
            </a>
            <Link
              href="/catalogo"
              className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white/95 px-5 py-3.5 text-sm font-semibold text-[#0F2429] transition hover:border-[#35A7B4] hover:text-[#1A6B78]"
            >
              Armar lista ahora
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* 6. CONTACTO Y PREGUNTAS FRECUENTES */}
      <section
        id="contacto"
        ref={contactRef}
        className="relative z-20 mx-auto max-w-7xl px-4 pb-16 pt-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="lg:w-[56%]">
          <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#35A7B4]">
            Resolvemos tus dudas
          </span>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-[#0F2429] sm:text-4xl">
            Preguntas frecuentes y contacto directo
          </h2>

          <div className="mt-7 divide-y divide-slate-200 rounded-2xl border border-slate-200/90 bg-white/95 shadow-xs">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={faq.question} className="px-5 py-4">
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left"
                    aria-expanded={isOpen}
                  >
                    <span className="text-sm font-bold text-[#0F2429] sm:text-base">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${
                        isOpen ? "rotate-180 text-[#35A7B4]" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{faq.answer}</p>
                  )}
                </div>
              );
            })}
          </div>

          {/* Tarjeta de cierre con llamado a la acción */}
          <div className="mt-8 rounded-3xl border border-teal-900/10 bg-gradient-to-br from-[#0F2429] to-[#1A4B54] p-7 text-white shadow-xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-teal-100">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#85AF3D]" />
              Asesoría técnica en {SITE_STATS.scheduleLabel}
            </div>
            <h3 className="mt-3 text-2xl font-bold">
              ¿Listo para abastecer tu laboratorio sin contratiempos?
            </h3>
            <p className="mt-2 text-sm text-teal-100/85">
              Explora nuestro catálogo interactivo o escríbenos directo por WhatsApp para atención
              personalizada.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/catalogo"
                className="inline-flex items-center gap-2 rounded-full bg-[#35A7B4] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#2C939F]"
              >
                Ir al catálogo
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#85AF3D] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#739B32]"
              >
                <MessageCircle className="h-4 w-4" />
                Hablar por WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
