"use client";

import dynamic from "next/dynamic";

// Carga diferida del motor WebGL en cliente para no retrasar el primer pintado ni el SSR
const VialStageLazy = dynamic(
  () => import("@/components/vial/VialStage").then((m) => m.VialStage),
  { ssr: false }
);

export function VialStageHost() {
  return <VialStageLazy />;
}
