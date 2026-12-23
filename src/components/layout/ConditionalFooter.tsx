"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

// Oculta el footer global en /catalogo para permitir un espacio de trabajo a altura completa
export function ConditionalFooter({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/catalogo")) return null;
  return <>{children}</>;
}
