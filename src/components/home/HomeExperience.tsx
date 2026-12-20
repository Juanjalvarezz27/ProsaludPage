"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Clock,
  FlaskConical,
  Layers,
  MessageCircle,
  Package,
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
        const p = clamp01(sectionProgress(heroRef.current));
        setVialTarget({
          mode: "home",
          visible: true,
          screenX: isDesktop ? lerp(0.45, 0.36, p) : 0,
          screenY: isDesktop ? -0.02 : lerp(0.46, 0.56, p),
          scale: isDesktop ? 1.05 : 0.78,
          rotX: 0.06,
          rotY: -0.08 + p * 0.35,
          rotZ: -0.04,
          spinSpeed: 0.11,
          explode: 0,
          capOpen: 0,
          liquidLevel: 0.64,
          liquidColor: BRAND_COLORS.teal,
          glow: 0.08,
          waveStrength: 0.45,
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
          liquidLevel: 0.72,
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
          liquidLevel: lerp(0.12, 1.0, p),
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
          liquidLevel: 0.86,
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
            liquidLevel: 0.16,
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
            liquidLevel: 0.94,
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
        liquidLevel: 0.82,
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
        liquidLevel: 0.16,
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
        liquidLevel: 0.94,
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

  // Valores animados sincronizados con el llenado del vial en Cifras
  const shownProducts = Math.round(SITE_STATS.totalProducts * Math.max(0.12, statsProgress));
  const shownBrands = Math.max(1, Math.round(SITE_STATS.totalBrands * Math.max(0.15, statsProgress)));
  const shownGroups = Math.max(1, Math.round(SITE_STATS.totalGroups * Math.max(0.15, statsProgress)));

  const whatsappUrl = buildWhatsAppQuoteUrl(quote);

  return (
    <div>
      {/* 1. INICIO — Fondo oscuro clínico profundo para contraste total con la sección 2 y el vial 3D */}
      <section
        id="inicio"
        ref={heroRef}
        className="relative overflow-hidden"
      >
        {/* Capa de fondo en z-0 para quedar detrás del canvas 3D (z-10) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-br from-[#071920] via-[#0D2C36] to-[#124350]"
        >
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_55%_60%_at_76%_50%,rgba(53,167,180,0.28),transparent_70%),radial-gradient(ellipse_45%_45%_at_18%_82%,rgba(133,175,61,0.16),transparent_68%)]" />
          <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-[#35A7B4]/45 to-transparent" />
        </div>

        <div className="relative z-20 mx-auto flex min-h-svh max-w-7xl items-center px-4 pb-16 pt-[285px] sm:px-6 sm:pt-[310px] lg:px-8 lg:pb-20 lg:pt-28">
          <div className="w-full lg:w-[54%]">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-teal-100 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#9ED149]" />
              ProSalud Servicios Integrales · Valera, Trujillo
            </div>

            <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl lg:leading-[1.06]">
              Todo para tu{" "}
              <span className="text-[#56D2DF]">laboratorio clínico</span>, en{" "}
              <span className="text-[#A3D64E]">un solo lugar</span>.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-teal-100/85 sm:text-lg">
              Reactivos, pruebas rápidas y ELISA, equipos, instrumental y material descartable de{" "}
              <strong className="font-semibold text-white">{heroStats.totalBrands}</strong> marcas.
              Arma tu lista y pide tu cotización por WhatsApp.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <Link
                href="/catalogo"
                className="inline-flex items-center gap-2 rounded-full bg-[#35A7B4] px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-black/25 transition hover:bg-[#41B9C7]"
              >
                Armar mi cotización
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href={HERO_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur-md transition hover:border-[#A3D64E]/60 hover:bg-white/15"
              >
                <MessageCircle className="h-4 w-4 text-[#A3D64E]" />
                Escribir por WhatsApp
              </a>
            </div>

            <p className="mt-3.5 inline-flex items-center gap-1.5 text-xs font-medium text-teal-100/75">
              <Clock className="h-3.5 w-3.5 text-[#56D2DF]" />
              Atención de 8:00 a.m. a 6:00 p.m.
            </p>

            <div className="mt-8 grid max-w-lg grid-cols-3 gap-4 rounded-2xl border border-white/12 bg-white/[0.07] p-4 backdrop-blur-md">
              <div>
                <p className="text-xl font-bold text-white tabular-nums">
                  {heroStats.totalProducts}
                </p>
                <p className="text-xs text-teal-100/75">Productos</p>
              </div>
              <div className="border-l border-white/15 pl-4">
                <p className="text-xl font-bold text-[#56D2DF] tabular-nums">
                  {heroStats.totalProductTypes}
                </p>
                <p className="text-xs text-teal-100/75">Tipos de producto</p>
              </div>
              <div className="border-l border-white/15 pl-4">
                <p className="text-xl font-bold text-[#A3D64E] tabular-nums">
                  {heroStats.totalBrands}
                </p>
                <p className="text-xs text-teal-100/75">Marcas</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. QUÉ OFRECEMOS (13 GRUPOS) — Fondo claro luminoso contrastado */}
      <section
        id="grupos"
        ref={groupsRef}
        className="relative"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-[#F4F9FA]"
        />
        <div className="relative z-20 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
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
        className="relative z-20 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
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
        className="relative z-20 overflow-hidden py-20 lg:py-28"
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
        className="relative z-20 mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28"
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
        className="relative z-20 mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 lg:px-8 lg:py-28"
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
