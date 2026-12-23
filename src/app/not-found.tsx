import Link from "next/link";
import { ArrowRight, Home, MessageCircle } from "lucide-react";

const WHATSAPP_URL = `https://wa.me/584122230842?text=${encodeURIComponent(
  "Hola ProSalud, quisiera información sobre sus productos."
)}`;

// Página 404 con identidad ProSalud y accesos directos al inicio, catálogo y WhatsApp
export default function NotFound() {
  return (
    <section className="relative z-20 flex min-h-[82svh] items-center justify-center bg-gradient-to-br from-[#06161C] via-[#0B2730] to-[#103B47] px-5 py-28 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/12 bg-white/[0.05] p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.4)] backdrop-blur-xl">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-300/85">Error 404</p>
        <h1 className="mt-2.5 text-3xl font-extrabold tracking-tight text-white">
          Página no encontrada
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-teal-100/75">
          El enlace que buscas no existe o cambió de ubicación. Puedes volver al inicio o explorar el
          catálogo completo.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <Link
            href="/"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#06161C] transition hover:bg-cyan-50"
          >
            <Home className="h-4 w-4 text-[#1A6B78]" aria-hidden="true" />
            Inicio
          </Link>
          <Link
            href="/catalogo"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/10 px-5 text-sm font-semibold text-white transition hover:bg-white/16"
          >
            Ver catálogo
            <ArrowRight className="h-4 w-4 text-[#a3e635]" aria-hidden="true" />
          </Link>
        </div>

        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#a3e635] transition hover:underline"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
          ¿Necesitas ayuda? Escríbenos por WhatsApp
        </a>
      </div>
    </section>
  );
}
