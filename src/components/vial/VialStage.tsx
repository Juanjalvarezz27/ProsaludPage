"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { VialEngine } from "@/components/vial/VialEngine";
import { VialFallback } from "@/components/vial/VialFallback";
import {
  getVialRuntimeStatus,
  setVialTarget,
  subscribeVialStatus,
} from "@/lib/vial-store";
import {
  getQuoteStats,
  hydrateQuoteStore,
  useQuoteStore,
} from "@/lib/quote-store";

// Escenario WebGL persistente entre Home y Catálogo para evitar recrear el contexto
export function VialStage() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pathname = usePathname();
  const isCatalog = pathname.startsWith("/catalogo");
  const [slowNetworkFallback, setSlowNetworkFallback] = useState(false);

  const status = useSyncExternalStore(
    subscribeVialStatus,
    getVialRuntimeStatus,
    getVialRuntimeStatus
  );
  const quote = useQuoteStore();
  const quoteStats = getQuoteStats(quote);

  useEffect(() => {
    hydrateQuoteStore();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const engine = new VialEngine(el);
    return () => engine.dispose();
  }, []);

  // Mostrar imagen de reserva en carga solo si la red tarda más de 3.5s (evita flash antes de la entrada 3D)
  useEffect(() => {
    if (status.modelReady) return;
    const timer = window.setTimeout(() => {
      if (!getVialRuntimeStatus().modelReady) {
        setSlowNetworkFallback(true);
      }
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [status.modelReady]);

  // Sincronizar modo y estado del vial en el catálogo según la lista de cotización
  useEffect(() => {
    if (!isCatalog) {
      setVialTarget({ mode: "home", visible: true });
      return;
    }

    setVialTarget({
      mode: "catalog",
      visible: true,
      screenX: 0,
      screenY: 0,
      scale: 1.0,
      rotX: 0.08,
      rotY: -0.08,
      rotZ: -0.03,
      spinSpeed: 0.3,
      explode: 0,
      agitate: 0,
      showcase: 0,
      heroPose: 0,
      capOpen: quoteStats.totalUnits > 0 && !quoteStats.isFull ? 0.22 : 0,
      liquidLevel: quoteStats.liquidLevel,
      liquidColor: quoteStats.liquidColor,
      glow: quoteStats.isFull ? 0.45 : 0,
      waveStrength: quoteStats.totalUnits > 0 ? 0.65 : 0,
    });
  }, [
    isCatalog,
    quoteStats.totalUnits,
    quoteStats.isFull,
    quoteStats.liquidLevel,
    quoteStats.liquidColor,
  ]);

  const showFallback =
    !status.webglSupported ||
    status.failed ||
    (!status.modelReady && slowNetworkFallback);

  const stageClassName = isCatalog
    ? "fixed z-30 pointer-events-none top-[84px] right-3 h-[108px] w-[86px] md:top-auto md:bottom-6 md:right-6 md:h-[210px] md:w-[164px] rounded-2xl transition-all duration-500"
    : "fixed inset-0 z-10 pointer-events-none";

  return (
    <div className={stageClassName} aria-hidden="true">
      {isCatalog && (
        <div className="absolute inset-0 rounded-2xl border border-teal-900/10 bg-white/80 shadow-lg shadow-teal-950/10 backdrop-blur-md">
          <div className="absolute bottom-1.5 inset-x-1.5 flex items-center justify-between px-1.5 text-[10px] font-semibold tracking-tight text-slate-600 md:bottom-2.5 md:px-2.5 md:text-xs">
            <span
              className="inline-block h-2 w-2 rounded-full transition-colors duration-300"
              style={{ backgroundColor: quoteStats.liquidColor }}
            />
            <span className="tabular-nums">
              {quoteStats.totalUnits}
              <span className="text-slate-400">/12</span>
            </span>
          </div>
        </div>
      )}

      <div
        ref={containerRef}
        className={`h-full w-full transition-opacity duration-500 ${
          status.modelReady && !status.failed ? "opacity-100" : "opacity-0"
        }`}
      />

      {showFallback && (
        <div
          className={`pointer-events-none absolute inset-0 flex transition-opacity duration-500 ${
            isCatalog
              ? "items-center justify-center p-2 pb-5 md:p-3 md:pb-7"
              : "items-start justify-center pt-20 md:items-center md:justify-end md:pr-[11vw] md:pt-0"
          }`}
        >
          <VialFallback
            className={
              isCatalog
                ? "h-full w-auto"
                : "h-[220px] w-auto md:h-[430px]"
            }
          />
        </div>
      )}
    </div>
  );
}
