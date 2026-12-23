"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, FlaskConical, MessageCircle, Minus, Plus, Trash2, X } from "lucide-react";
import { CATALOG_PRODUCTS, GROUP_BY_ID } from "@/data/catalog";
import {
  buildWhatsAppQuoteUrl,
  clearQuote,
  getQuoteStats,
  removeQuoteProduct,
  updateQuoteQuantity,
  useQuoteStore,
} from "@/lib/quote-store";

interface QuoteDrawerProps {
  open: boolean;
  onClose: () => void;
}

// Modal oscuro petróleo tipo ticket para revisar y enviar la cotización desde cualquier vista
export function QuoteDrawer({ open, onClose }: QuoteDrawerProps) {
  const quote = useQuoteStore();
  const stats = getQuoteStats(quote);
  const [requesterName, setRequesterName] = useState("");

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

  if (!open) return null;

  const whatsappUrl = buildWhatsAppQuoteUrl(quote, requesterName);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mi cotización"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <button
        type="button"
        aria-label="Cerrar lista de cotización"
        onClick={onClose}
        className="fixed inset-0 bg-[#041116]/75 backdrop-blur-md"
      />

      <div className="relative z-10 flex max-h-[86svh] w-full max-w-[460px] flex-col overflow-hidden rounded-3xl border border-white/14 bg-gradient-to-br from-[#061820] via-[#0A2732] to-[#0E3642] text-white shadow-[0_32px_90px_rgba(0,0,0,0.58)]">
        {/* Destello especular superior y halos ambientales sutiles */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/50 to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-cyan-400/12 blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full bg-[#85AF3D]/12 blur-3xl"
        />

        {/* Cabecera editorial */}
        <div className="relative flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-5 py-4">
          <div className="min-w-0">
            <h2 className="text-xl font-extrabold leading-tight tracking-tight text-white">
              Mi{" "}
              <span className="bg-gradient-to-r from-[#38bdf8] via-[#4ade80] to-[#a3e635] bg-clip-text text-transparent">
                cotización
              </span>
            </h2>
            <p className="mt-0.5 text-xs font-medium text-teal-100/60 tabular-nums">
              {stats.totalUnits === 0
                ? "Sin productos seleccionados"
                : `${stats.uniqueProducts} ${
                    stats.uniqueProducts === 1 ? "producto" : "productos"
                  } · ${stats.totalUnits} ${
                    stats.totalUnits === 1 ? "unidad" : "unidades"
                  }`}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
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
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/[0.08] text-white/85 transition hover:bg-white/16 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Lista compacta tipo ticket */}
        <div className="prosalud-scroll-dark relative flex-1 overflow-y-auto px-4 py-2.5">
          {quote.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/[0.07] text-cyan-300">
                <FlaskConical className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="mt-3.5 text-sm font-bold text-white">Tu lista está vacía</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-teal-100/60">
                Explora el catálogo para buscar reactivos, pruebas o insumos y agrégalos en un clic.
              </p>
              <Link
                href="/catalogo"
                onClick={onClose}
                className="mt-5 inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white px-5 text-xs font-bold text-[#061820] shadow-sm transition hover:bg-cyan-50"
              >
                <span>Ir al catálogo</span>
                <ArrowRight className="h-3.5 w-3.5 text-[#0d7c8c]" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-white/[0.07]">
              {quote.items.map((item) => {
                const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
                const group = GROUP_BY_ID[item.groupId];
                const title = item.name ?? product?.name;
                if (!title) return null;
                const badgeColor = item.color ?? group?.color ?? "#38bdf8";
                const badgeLabel = item.categoryLabel ?? group?.shortName ?? "Laboratorio";
                return (
                  <li
                    key={item.productId}
                    className="flex items-center justify-between gap-3 rounded-xl px-2 py-3 transition hover:bg-white/[0.04]"
                  >
                    <div className="min-w-0 flex-1">
                      <p
                        title={title}
                        className="truncate text-[13.5px] font-semibold leading-snug text-white"
                      >
                        {title}
                      </p>
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-[11px] text-teal-200/55">
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: badgeColor }}
                        />
                        <span className="truncate">{badgeLabel}</span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <div className="inline-flex h-7.5 items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.07] px-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuoteQuantity(item.productId, -1)}
                          aria-label={`Reducir cantidad de ${title}`}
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
                          aria-label={`Aumentar cantidad de ${title}`}
                          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#a3e635] transition hover:bg-white/15"
                        >
                          <Plus className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeQuoteProduct(item.productId)}
                        aria-label={`Quitar ${title}`}
                        className="inline-flex h-7.5 w-7.5 cursor-pointer items-center justify-center rounded-lg text-white/35 transition hover:bg-red-500/15 hover:text-red-300"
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

        {/* Pie fijo con resumen, nombre opcional y CTA WhatsApp */}
        <div className="relative shrink-0 space-y-2.5 border-t border-white/[0.08] bg-[#05141B]/70 px-5 py-4">
          {stats.totalUnits > 0 && (
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-teal-100/65">Total seleccionado</span>
              <span className="font-extrabold tabular-nums text-[#a3e635]">
                {stats.totalUnits} {stats.totalUnits === 1 ? "unidad" : "unidades"}
              </span>
            </div>
          )}

          <input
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
              {stats.totalUnits > 0
                ? `Enviar por WhatsApp (${stats.totalUnits})`
                : "Enviar por WhatsApp"}
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
