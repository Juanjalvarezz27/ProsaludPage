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
    ? "vial-stage-viewport fixed inset-x-0 top-0 lg:inset-0 z-10 pointer-events-none invisible opacity-0"
    : "vial-stage-viewport fixed inset-x-0 top-0 lg:inset-0 z-10 pointer-events-none will-change-transform";

  return (
    <div id="vial-stage-root" className={stageClassName} aria-hidden="true">
      <div
        ref={containerRef}
        className={`h-full w-full transition-opacity duration-500 ${
          status.modelReady && !status.failed ? "opacity-100" : "opacity-0"
        }`}
      />

      {showFallback && (
        <div className="pointer-events-none absolute inset-0 hidden items-center justify-end pr-[11vw] transition-opacity duration-500 lg:flex">
          <VialFallback className="h-[430px] w-auto" />
        </div>
      )}
    </div>
  );
}
