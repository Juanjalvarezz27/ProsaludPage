"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import logoNav from "@/assets/logo-nav.png";
import { ClipboardList, Menu, MessageCircle, X } from "lucide-react";
import {
  buildWhatsAppQuoteUrl,
  getQuoteStats,
  hydrateQuoteStore,
  useQuoteStore,
} from "@/lib/quote-store";
import { QuoteDrawer } from "@/components/layout/QuoteDrawer";
import { ShareButton } from "@/components/ui/ShareButton";

const NAV_SECTIONS = [
  { id: "inicio", label: "Inicio", mobileLabel: "Inicio" },
  { id: "quienes-somos", label: "Nosotros", mobileLabel: "Quiénes somos" },
  { id: "grupos", label: "Productos", mobileLabel: "Productos y marcas" },
  { id: "cotizador", label: "Cotizador", mobileLabel: "Cotizador rápido" },
  { id: "contacto", label: "Contacto", mobileLabel: "Contacto y dudas" },
] as const;

const TRACKED_SECTION_IDS = [
  "inicio",
  "quienes-somos",
  "grupos",
  "cotizador",
  "contacto",
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const quote = useQuoteStore();
  const stats = getQuoteStats(quote);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [hiddenOnScroll, setHiddenOnScroll] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("inicio");

  const lastScrollYRef = useRef(0);
  const menuLockedRef = useRef(false);
  const sectionBoundsRef = useRef<Array<{ id: string; top: number; bottom: number }>>([]);

  useEffect(() => {
    menuLockedRef.current = mobileMenuOpen || drawerOpen;
  }, [mobileMenuOpen, drawerOpen]);

  useEffect(() => {
    hydrateQuoteStore();
  }, []);

  // Detectar scroll usando offsets cacheados para evitar reflows por frame
  useEffect(() => {
    let rafId: number | null = null;
    let resizeRafId: number | null = null;
    lastScrollYRef.current = window.scrollY;

    const measureSections = () => {
      if (pathname !== "/") {
        sectionBoundsRef.current = [];
        return;
      }
      const sy = window.scrollY;
      const bounds: Array<{ id: string; top: number; bottom: number }> = [];
      for (const id of TRACKED_SECTION_IDS) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        const top = rect.top + sy;
        bounds.push({ id, top, bottom: top + rect.height });
      }
      sectionBoundsRef.current = bounds;
    };

    const updateScrollState = () => {
      rafId = null;
      const y = Math.max(0, window.scrollY);
      const delta = y - lastScrollYRef.current;

      setScrolled(y > 24);

      if (menuLockedRef.current || y < 96) {
        setHiddenOnScroll(false);
        lastScrollYRef.current = y;
      } else if (delta > 8) {
        setHiddenOnScroll(true);
        lastScrollYRef.current = y;
      } else if (delta < -6) {
        setHiddenOnScroll(false);
        lastScrollYRef.current = y;
      }

      if (pathname !== "/") {
        setActiveSection("");
        return;
      }

      if (y < 220) {
        setActiveSection("inicio");
        return;
      }

      if (sectionBoundsRef.current.length === 0) {
        measureSections();
      }

      const docFocusY = y + window.innerHeight * 0.36;
      let current = "inicio";
      for (const sec of sectionBoundsRef.current) {
        if (sec.top <= docFocusY && sec.bottom >= docFocusY) {
          current = sec.id;
          break;
        }
      }
      setActiveSection(current);
    };

    const onScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateScrollState);
    };

    const onResize = () => {
      if (resizeRafId !== null) return;
      resizeRafId = window.requestAnimationFrame(() => {
        resizeRafId = null;
        measureSections();
        updateScrollState();
      });
    };

    measureSections();
    updateScrollState();

    const resizeObserver =
      typeof ResizeObserver !== "undefined" && document.body
        ? new ResizeObserver(onResize)
        : null;
    if (resizeObserver && document.body) {
      resizeObserver.observe(document.body);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (resizeRafId !== null) window.cancelAnimationFrame(resizeRafId);
      resizeObserver?.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [pathname]);

  // Cerrar menú móvil con tecla Escape
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

  const isHidden = hiddenOnScroll && !mobileMenuOpen && !drawerOpen;

  return (
    <>
      {/* Fondo sutil en móvil para cerrar el menú al tocar fuera con transición suave */}
      <div
        aria-hidden="true"
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-0 z-30 bg-[#041116]/30 backdrop-blur-[2px] transition-opacity duration-300 ease-out motion-reduce:transition-none lg:hidden ${
          mobileMenuOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <header
        className={`pointer-events-none fixed inset-x-0 top-3 z-40 px-3 transition-all duration-300 ease-out motion-reduce:transition-none sm:top-4 sm:px-6 ${
          isHidden ? "-translate-y-[140%] opacity-0" : "translate-y-0 opacity-100"
        }`}
      >
        <div
          className={`relative mx-auto transition-all duration-300 ease-out ${
            isHidden ? "pointer-events-none" : "pointer-events-auto"
          } ${scrolled ? "max-w-[1160px]" : "max-w-6xl"}`}
        >
          {/* Cápsula flotante principal con efecto glassmorphism */}
          <div
            className={`relative flex h-14 items-center justify-between rounded-full border px-3 transition-all duration-300 sm:h-[60px] sm:px-4 ${
              scrolled
                ? "border-teal-950/12 bg-white/82 shadow-[0_12px_36px_rgba(15,36,41,0.14),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-2xl backdrop-saturate-150"
                : "border-white/80 bg-white/76 shadow-[0_8px_28px_rgba(15,36,41,0.12),inset_0_1px_0_rgba(255,255,255,0.92)] backdrop-blur-xl backdrop-saturate-150"
            }`}
          >
            {/* Destello especular superior tipo vidrio borosilicato */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-white to-transparent opacity-90"
            />

            <Link
              href="/"
              className="flex shrink-0 items-center rounded-full px-1.5 py-1 transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35A7B4]/50"
            >
              <Image
                src={logoNav}
                alt="ProSalud Servicios Integrales"
                width={136}
                height={38}
                priority
                className="h-7 w-auto sm:h-8"
              />
            </Link>

            {/* Sub-cápsula central de navegación con indicador activo */}
            <nav
              aria-label="Navegación principal"
              className="hidden items-center gap-0.5 rounded-full bg-teal-950/[0.045] p-1 ring-1 ring-teal-950/[0.05] lg:flex"
            >
              {NAV_SECTIONS.map((item) => {
                const isActive = activeSection === item.id;
                return (
                  <Link
                    key={item.id}
                    href={item.id === "inicio" ? "/#inicio" : `/#${item.id}`}
                    className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-[13px] font-medium transition-all duration-200 xl:px-3 ${
                      isActive
                        ? "bg-white text-[#0F2429] shadow-xs ring-1 ring-teal-950/8"
                        : "text-slate-700 hover:bg-white/65 hover:text-[#1A6B78]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}

              <Link
                href="/catalogo"
                className={`ml-0.5 rounded-full px-4 py-1.5 text-[13px] font-semibold transition-all duration-200 ${
                  pathname === "/catalogo"
                    ? "bg-[#35A7B4] text-white shadow-sm shadow-teal-900/20"
                    : "bg-[#35A7B4]/12 text-[#1A6B78] hover:bg-[#35A7B4] hover:text-white"
                }`}
              >
                Catálogo
              </Link>
            </nav>

            {/* Acciones derechas */}
            <div className="flex items-center gap-1.5 sm:gap-2">
              <ShareButton variant="header" />

              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-teal-950/10 bg-white/75 px-3 text-xs font-semibold text-slate-800 shadow-2xs backdrop-blur-md transition hover:border-[#35A7B4]/50 hover:bg-white hover:text-[#1A6B78] sm:h-10 sm:px-3.5 sm:text-[13px]"
                aria-label="Abrir mi pedido"
              >
                <ClipboardList className="h-4 w-4 text-[#35A7B4]" />
                <span className="hidden sm:inline">Mi pedido</span>
                <span
                  className="inline-flex min-w-5 items-center justify-center rounded-full px-1.5 py-0.5 text-[11px] font-bold text-white transition-colors"
                  style={{
                    backgroundColor: stats.totalUnits > 0 ? stats.liquidColor : "#94A3B8",
                  }}
                >
                  {stats.totalUnits}
                </span>
              </button>

              <a
                href={buildWhatsAppQuoteUrl(quote)}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-[#85AF3D] to-[#6E9B2D] px-4 text-[13px] font-semibold text-white shadow-sm shadow-[#85AF3D]/25 transition hover:brightness-105 sm:inline-flex"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-expanded={mobileMenuOpen}
                aria-label="Menú principal"
                className="relative inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-teal-950/10 bg-white/75 text-slate-700 backdrop-blur-md transition hover:bg-white active:scale-95 lg:hidden"
              >
                <Menu
                  className={`h-4 w-4 transition-all duration-200 motion-reduce:transition-none ${
                    mobileMenuOpen ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"
                  }`}
                  aria-hidden="true"
                />
                <X
                  className={`absolute h-4 w-4 transition-all duration-200 motion-reduce:transition-none ${
                    mobileMenuOpen ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"
                  }`}
                  aria-hidden="true"
                />
              </button>
            </div>
          </div>

          {/* Menú flotante móvil con animación suave de apertura y cierre */}
          <div
            aria-hidden={!mobileMenuOpen}
            inert={!mobileMenuOpen}
            className={`grid origin-top transition-[grid-template-rows,opacity,transform,margin] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none lg:hidden ${
              mobileMenuOpen
                ? "pointer-events-auto mt-2.5 grid-rows-[1fr] translate-y-0 scale-100 opacity-100"
                : "pointer-events-none mt-0 grid-rows-[0fr] -translate-y-2 scale-[0.97] opacity-0"
            }`}
          >
            <div className="overflow-hidden">
              <div className="overflow-hidden rounded-3xl border border-white/80 bg-white/88 p-3 shadow-[0_20px_48px_rgba(15,36,41,0.16)] backdrop-blur-2xl backdrop-saturate-150">
                <div className="flex flex-col gap-1 text-sm font-medium text-slate-700">
                  {NAV_SECTIONS.map((item) => {
                    const isActive = activeSection === item.id;
                    return (
                      <Link
                        key={item.id}
                        href={`/#${item.id}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className={`rounded-2xl px-3.5 py-2.5 transition-colors ${
                          isActive
                            ? "bg-[#E6F5F7] font-semibold text-[#1A6B78]"
                            : "hover:bg-teal-950/[0.04]"
                        }`}
                      >
                        {item.mobileLabel}
                      </Link>
                    );
                  })}

                  <div className="mt-2 grid grid-cols-2 gap-2 border-t border-teal-950/10 pt-3">
                    <Link
                      href="/catalogo"
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-2xl bg-[#35A7B4] px-4 py-2.5 text-center text-xs font-semibold text-white shadow-xs transition hover:bg-[#2A8D98]"
                    >
                      Catálogo completo
                    </Link>
                    <a
                      href={buildWhatsAppQuoteUrl(quote)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-[#85AF3D] to-[#6E9B2D] px-4 py-2.5 text-xs font-semibold text-white shadow-xs"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>

      <QuoteDrawer open={drawerOpen} onClose={() => setDrawerOpen(false)} />
    </>
  );
}
