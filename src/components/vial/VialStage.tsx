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
import { hydrateQuoteStore } from "@/lib/quote-store";

// Escenario WebGL persistente en Home y pausado en el catálogo dedicado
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

  // Pausar visibilidad y renderizado WebGL en /catalogo para mantener máxima fluidez
  useEffect(() => {
    if (isCatalog) {
      setVialTarget({ mode: "catalog", visible: false });
    } else {
      setVialTarget({ mode: "home", visible: true });
    }
  }, [isCatalog]);

  const showFallback =
    !isCatalog &&
    (!status.webglSupported ||
      status.failed ||
      (!status.modelReady && slowNetworkFallback));

  const stageClassName = isCatalog
    ? "fixed inset-0 z-10 pointer-events-none invisible opacity-0"
    : "fixed inset-0 z-10 pointer-events-none will-change-transform";

  return (
    <div className={stageClassName} aria-hidden="true">
      <div
        ref={containerRef}
        className={`h-full w-full transition-opacity duration-500 ${
          status.modelReady && !status.failed ? "opacity-100" : "opacity-0"
        }`}
      />

      {showFallback && (
        <div className="pointer-events-none absolute inset-0 flex items-start justify-center pt-20 transition-opacity duration-500 md:items-center md:justify-end md:pr-[11vw] md:pt-0">
          <VialFallback className="h-[220px] w-auto md:h-[430px]" />
        </div>
      )}
    </div>
  );
}
