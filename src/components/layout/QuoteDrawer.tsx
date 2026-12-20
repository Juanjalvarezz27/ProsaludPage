"use client";

import Link from "next/link";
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

export function QuoteDrawer({ open, onClose }: QuoteDrawerProps) {
  const quote = useQuoteStore();
  const stats = getQuoteStats(quote);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label="Cerrar panel de cotización"
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
      />

      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Lista de cotización</h2>
            <p className="text-xs text-slate-500">
              Nivel del vial: {Math.round(stats.liquidLevel * 100)}% ({stats.totalUnits} de 12+ u.)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Barra de llenado sincronizada con el nivel y color del vial */}
        <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.round(stats.liquidLevel * 100)}%`,
                backgroundColor: stats.liquidColor,
              }}
            />
          </div>
          {stats.activeGroup && (
            <p className="mt-1.5 text-xs text-slate-600">
              Último grupo agregado:{" "}
              <span className="font-semibold" style={{ color: stats.activeGroup.color }}>
                {stats.activeGroup.name}
              </span>
            </p>
          )}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {quote.items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-sm font-semibold text-slate-800">Tu vial está vacío</p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
                Agrega insumos y reactivos desde el catálogo para llenar tu cotización y enviarla en un paso.
              </p>
              <Link
                href="/catalogo"
                onClick={onClose}
                className="mt-4 rounded-full bg-[#35A7B4] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#2A8D98]"
              >
                Ir al catálogo
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {quote.items.map((item) => {
                const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
                const group = GROUP_BY_ID[item.groupId];
                if (!product) return null;
                return (
                  <li
                    key={item.productId}
                    className="rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-2xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-semibold"
                          style={{ color: group?.color ?? "#35A7B4" }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: group?.color ?? "#35A7B4" }}
                          />
                          {group?.shortName ?? "Laboratorio"}
                        </span>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          {product.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {product.sku} · {product.presentation}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQuoteQuantity(item.productId, -1)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100"
                          aria-label={`Reducir cantidad de ${product.name}`}
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-6 text-center text-sm font-bold tabular-nums text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuoteQuantity(item.productId, 1)}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 text-slate-600 hover:bg-slate-100"
                          aria-label={`Aumentar cantidad de ${product.name}`}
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

        <div className="border-t border-slate-200 bg-slate-50/70 p-5">
          <div className="flex items-center gap-2.5">
            {quote.items.length > 0 && (
              <button
                type="button"
                onClick={clearQuote}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-600 transition hover:border-red-300 hover:text-red-600"
              >
                <Trash2 className="h-4 w-4" />
                Vaciar
              </button>
            )}
            <a
              href={buildWhatsAppQuoteUrl(quote)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-[#85AF3D] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#739B32]"
            >
              <MessageCircle className="h-4 w-4" />
              Enviar cotización por WhatsApp
            </a>
          </div>
        </div>
      </aside>
    </div>
  );
}
