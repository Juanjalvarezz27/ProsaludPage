"use client";

import { MessageCircle, RotateCcw } from "lucide-react";

const WHATSAPP_URL = `https://wa.me/584122230842?text=${encodeURIComponent(
  "Hola ProSalud, tuve un inconveniente al cargar la página y quisiera cotizar unos productos."
)}`;

// Límite de error con reintento y salida directa a WhatsApp
export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="relative z-20 flex min-h-[82svh] items-center justify-center bg-gradient-to-br from-[#06161C] via-[#0B2730] to-[#103B47] px-5 py-28 text-white">
      <div className="w-full max-w-md rounded-3xl border border-white/12 bg-white/[0.05] p-7 text-center shadow-[0_24px_60px_rgba(0,0,0,0.4)] backdrop-blur-xl">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-cyan-300/85">
          Inconveniente temporal
        </p>
        <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white">
          No pudimos cargar esta vista
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-teal-100/75">
          Intenta recargar en unos segundos o escríbenos directo por WhatsApp para atender tu pedido
          de inmediato.
        </p>

        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-5 text-sm font-bold text-[#06161C] transition hover:bg-cyan-50"
          >
            <RotateCcw className="h-4 w-4 text-[#1A6B78]" aria-hidden="true" />
            Reintentar
          </button>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[#85AF3D] px-5 text-sm font-semibold text-white transition hover:bg-[#759E31]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            WhatsApp
          </a>
        </div>
      </div>
    </section>
  );
}
