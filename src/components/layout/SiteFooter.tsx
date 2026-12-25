import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Clock,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { ShareButton } from "@/components/ui/ShareButton";

const WHATSAPP_URL = `https://wa.me/584122230842?text=${encodeURIComponent(
  "Hola ProSalud, quisiera información sobre sus productos."
)}`;
const DEV_WHATSAPP_URL = `https://wa.me/584129164371?text=${encodeURIComponent(
  "Hola Juan, vi la página de ProSalud y quisiera consultarte sobre un proyecto web."
)}`;
const DEV_INSTAGRAM_URL = "https://www.instagram.com/juanjalvarezz/";
const INSTAGRAM_URL = "https://www.instagram.com/prosalud.vzla/";
const GOOGLE_MAPS_URL = "https://maps.app.goo.gl/bSvUoRPk3cmMiqcM9";

const FOOTER_LINKS = [
  { label: "Inicio", href: "/#inicio" },
  { label: "Quiénes somos", href: "/#quienes-somos" },
  { label: "Productos y marcas", href: "/#grupos" },
  { label: "Cotizador rápido", href: "/#cotizador" },
  { label: "Catálogo completo", href: "/catalogo" },
  { label: "Preguntas frecuentes", href: "/#contacto" },
] as const;

export function SiteFooter() {
  return (
    <footer className="relative z-20 overflow-hidden bg-[#041116] text-white">
      {/* Borde luminoso superior y halos atmosféricos sutiles */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#35A7B4]/55 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 h-64 w-64 rounded-full bg-cyan-400/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 bottom-0 h-64 w-64 rounded-full bg-[#85AF3D]/12 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-6 pb-8 pt-14 sm:px-8 lg:px-10 lg:pt-16">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Columna de marca */}
          <div className="lg:col-span-5">
            <Link href="/#inicio" className="inline-flex items-center gap-3.5 group">
              <Image
                src="/logo-round.png"
                alt="ProSalud Servicios Integrales"
                width={44}
                height={44}
                className="h-11 w-11 rounded-full object-cover ring-2 ring-white/15 transition group-hover:ring-cyan-300/50"
              />
              <div>
                <p className="text-xl font-extrabold leading-none tracking-tight">
                  <span className="text-[#38bdf8]">Pro</span>
                  <span className="text-[#a3e635]">Salud</span>
                </p>
                <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] text-teal-200/65">
                  Servicios Integrales
                </p>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-teal-100/70">
              Reactivos, pruebas rápidas y ELISA, equipos, instrumental y material descartable para
              laboratorios clínicos, consultorios y centros de salud.
            </p>

            {/* Accesos rápidos sociales y WhatsApp */}
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <a
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-full bg-[#85AF3D] px-4 text-xs font-bold text-white shadow-[0_8px_20px_rgba(133,175,61,0.28)] transition hover:bg-[#759E31]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                WhatsApp
              </a>

              <a
                href={INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-9 items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-4 text-xs font-semibold text-teal-50/90 transition hover:border-cyan-300/45 hover:bg-white/10 hover:text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5 text-cyan-300"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                @prosalud.vzla
              </a>

              <ShareButton variant="footer" />
            </div>
          </div>

          {/* Columna de navegación (oculta en móvil, visible en escritorio >=1024px) */}
          <div className="hidden lg:col-span-3 lg:block">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300/80">
              Navegación
            </p>
            <ul className="mt-4 space-y-2.5 text-sm">
              {FOOTER_LINKS.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="inline-flex items-center gap-1.5 text-teal-100/75 transition hover:text-white"
                  >
                    <span>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Columna de contacto, horario y ubicación */}
          <div className="lg:col-span-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-cyan-300/80">
              Atención directa
            </p>

            <div className="mt-4 space-y-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold text-white">Horario continuo</p>
                  <p className="text-teal-100/70">8:00 a.m. a 6:00 p.m.</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#a3e635]" aria-hidden="true" />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold text-white">Teléfono y WhatsApp</p>
                  <a
                    href={WHATSAPP_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-teal-100/75 transition hover:text-[#a3e635]"
                  >
                    0412-2230842
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-300" aria-hidden="true" />
                <div className="text-xs leading-relaxed">
                  <p className="font-semibold text-white">Valera, estado Trujillo</p>
                  <a
                    href={GOOGLE_MAPS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-cyan-300/90 transition hover:text-[#a3e635]"
                  >
                    <span>Ver ubicación en Google Maps</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Franja inferior de cierre y crédito de desarrollo destacado */}
        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-teal-200/65 lg:flex-row">
          <p>ProSalud Servicios Integrales · Valera, Trujillo, Venezuela.</p>

          <div className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-full border border-white/12 bg-white/[0.05] px-4 py-1.5 backdrop-blur-md">
            <span className="inline-flex items-center gap-1.5 text-teal-100/70">
              Desarrollado por{" "}
              <strong className="font-bold text-white">Juan Álvarez</strong>
            </span>

            <span aria-hidden="true" className="hidden h-3.5 w-px bg-white/15 sm:block" />

            <div className="inline-flex items-center gap-2">
              <a
                href={DEV_INSTAGRAM_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram de Juan Álvarez"
                className="inline-flex items-center gap-1.5 rounded-full border border-pink-400/40 bg-gradient-to-r from-[#f58529]/20 via-[#dd2a7b]/22 to-[#8134af]/22 px-3 py-1 text-[11.5px] font-semibold text-pink-200 transition hover:border-transparent hover:from-[#f58529] hover:via-[#dd2a7b] hover:to-[#8134af] hover:text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
                <span>Instagram</span>
              </a>

              <a
                href={DEV_WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp de Juan Álvarez"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#85AF3D]/40 bg-[#85AF3D]/18 px-3 py-1 text-[11.5px] font-semibold text-[#a3e635] transition hover:border-[#85AF3D] hover:bg-[#85AF3D] hover:text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
