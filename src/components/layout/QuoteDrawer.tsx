"use client";

import Link from "next/link";
import { useEffect } from "react";
import { MessageCircle, Minus, Plus, Trash2, X } from "lucide-react";
import { CATALOG_PRODUCTS, GROUP_BY_ID } from "@/data/catalog";
import {
  buildWhatsAppQuoteUrl,
  clearQuote,
  getQuoteStats,
  updateQuoteQuantity,
  useQuoteStore,
} from "@/lib/quote-store";

interface QuoteDrawerProps {
  open: boolean;
  onClose: () => void;
}

// Modal centrado para revisar y enviar la lista de cotización sin salir de la vista actual
export function QuoteDrawer({ open, onClose }: QuoteDrawerProps) {
  const quote = useQuoteStore();
  const stats = getQuoteStats(quote);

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Lista de cotización"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
    >
      <button
        type="button"
        aria-label="Cerrar lista de cotización"
        onClick={onClose}
        className="fixed inset-0 bg-[#041116]/70 backdrop-blur-md"
      />

      <div className="relative z-10 flex max-h-[86svh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-white/15 bg-[#F4F9F9] shadow-[0_30px_80px_rgba(0,0,0,0.45)]">
        <div className="flex items-center justify-between bg-gradient-to-r from-[#071D24] via-[#0B2B34] to-[#0E3642] px-5 py-4 text-white">
          <div>
            <h2 className="text-base font-extrabold tracking-tight text-white">
              Lista de cotización
            </h2>
            <p className="text-xs text-teal-200/75">
              {stats.totalUnits === 0
                ? "Tu lista aún no tiene productos"
                : `${stats.uniqueProducts} ítems · ${stats.totalUnits} unidades`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Barra de progreso */}
        <div className="border-b border-[#082229]/10 bg-white/90 px-5 py-3">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#35A7B4] to-[#85AF3D] transition-all duration-300"
              style={{ width: `${Math.round(stats.liquidLevel * 100)}%` }}
            />
          </div>
          {stats.lastCategoryLabel && (
            <p className="mt-1.5 text-[11.5px] text-[#163840]/70">
              Última línea agregada:{" "}
              <span className="font-semibold text-[#0d7c8c]">{stats.lastCategoryLabel}</span>
            </p>
          )}
        </div>

        <div className="prosalud-scroll flex-1 overflow-y-auto px-5 py-4">
          {quote.items.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-sm font-bold text-[#082229]">Tu lista está vacía</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#163840]/70">
                Abre el catálogo para buscar reactivos, pruebas o equipos y agregarlos en un clic.
              </p>
              <Link
                href="/catalogo"
                onClick={onClose}
                className="mt-4 inline-flex items-center justify-center rounded-full bg-[#082229] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#0d7c8c]"
              >
                Ir al catálogo
              </Link>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {quote.items.map((item) => {
                const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
                const group = GROUP_BY_ID[item.groupId];
                const title = item.name ?? product?.name;
                if (!title) return null;
                const badgeColor = item.color ?? group?.color ?? "#35A7B4";
                const badgeLabel = item.categoryLabel ?? group?.shortName ?? "Laboratorio";
                return (
                  <li
                    key={item.productId}
                    className="rounded-2xl border border-[#082229]/10 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                          style={{ color: badgeColor }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: badgeColor }}
                          />
                          {badgeLabel}
                        </span>
                        <p className="mt-0.5 text-sm font-bold text-[#082229]">{title}</p>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQuoteQuantity(item.productId, -1)}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-red-50 hover:text-red-600"
                          aria-label={`Reducir cantidad de ${title}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-sm font-bold tabular-nums text-[#082229]">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuoteQuantity(item.productId, 1)}
                          className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-[#082229] text-white hover:bg-[#0d7c8c]"
                          aria-label={`Aumentar cantidad de ${title}`}
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-[#082229]/10 bg-white px-5 py-4">
          <div className="flex items-center gap-2.5">
            {quote.items.length > 0 && (
              <button
                type="button"
                onClick={clearQuote}
                className="inline-flex h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
                Vaciar
              </button>
            )}
            <a
              href={buildWhatsAppQuoteUrl(quote)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#85AF3D] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#739B32]"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar cotización por WhatsApp
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
