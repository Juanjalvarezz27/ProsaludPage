"use client";

import Image from "next/image";

interface VialFallbackProps {
  className?: string;
}

// Render fotorrealista generado desde la geometría real del GLB para equipos sin WebGL
export function VialFallback({ className = "" }: VialFallbackProps) {
  return (
    <Image
      src="/vial-fallback.png"
      alt=""
      width={450}
      height={630}
      aria-hidden="true"
      className={`select-none object-contain ${className}`}
    />
  );
}
