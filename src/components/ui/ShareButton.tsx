"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Share2 } from "lucide-react";

interface ShareButtonProps {
  variant?: "header" | "footer";
}

// Copia texto al portapapeles con respaldo para contextos sin Clipboard API
async function copyUrlToClipboard(url: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      return true;
    } catch {
      // Continuar al respaldo manual si el navegador restringe el permiso
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = url;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

export function ShareButton({ variant = "header" }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const markCopied = () => {
    setCopied(true);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      resetTimerRef.current = null;
    }, 2200);
  };

  const handleShare = async () => {
    const url = window.location.href;
    const title = "ProSalud Servicios Integrales";
    const text =
      "Catálogo de reactivos, pruebas rápidas, equipos e insumos clínicos en Valera, Trujillo.";

    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
      }
    }

    const ok = await copyUrlToClipboard(url);
    if (ok) {
      markCopied();
    }
  };

  if (variant === "footer") {
    return (
      <button
        type="button"
        onClick={handleShare}
        aria-label={copied ? "Enlace copiado" : "Compartir página"}
        className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-4 text-xs font-semibold transition ${
          copied
            ? "border-[#85AF3D]/60 bg-[#85AF3D]/20 text-[#a3e635]"
            : "border-white/12 bg-white/[0.05] text-teal-50/90 hover:border-cyan-300/45 hover:bg-white/10 hover:text-white"
        }`}
      >
        {copied ? (
          <Check className="h-3.5 w-3.5 text-[#a3e635]" aria-hidden="true" />
        ) : (
          <Share2 className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
        )}
        <span>{copied ? "Enlace copiado" : "Compartir"}</span>
      </button>
    );
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleShare}
        title={copied ? "Enlace copiado" : "Compartir página"}
        aria-label={copied ? "Enlace copiado" : "Compartir página"}
        className={`inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border shadow-2xs backdrop-blur-md transition active:scale-95 sm:h-10 sm:w-10 ${
          copied
            ? "border-[#85AF3D]/50 bg-[#85AF3D]/12 text-[#5B7F22]"
            : "border-teal-950/10 bg-white/75 text-slate-700 hover:border-[#35A7B4]/50 hover:bg-white hover:text-[#1A6B78]"
        }`}
      >
        {copied ? (
          <Check className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Share2 className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {/* Confirmación flotante discreta al copiar enlace en escritorio */}
      <span
        role="status"
        aria-live="polite"
        className={`pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#082229] px-2.5 py-1 text-[11px] font-semibold text-white shadow-md transition-all duration-200 ${
          copied ? "translate-y-0 opacity-100" : "-translate-y-1 opacity-0"
        }`}
      >
        Enlace copiado
      </span>
    </div>
  );
}
