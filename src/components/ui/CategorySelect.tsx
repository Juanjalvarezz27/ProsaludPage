"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search, SlidersHorizontal, X } from "lucide-react";

export interface CategoryOption {
  name: string;
  count: number;
}

interface CategorySelectProps {
  value: string;
  onChange: (next: string) => void;
  options: CategoryOption[];
  placeholder?: string;
  variant?: "standalone" | "embedded";
}

function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// Combobox moderno con buscador integrado para filtrar marcas y líneas sin usar <select> nativo
export function CategorySelect({
  value,
  onChange,
  options,
  placeholder = "Todas las marcas",
  variant = "standalone",
}: CategorySelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const rootRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 10);
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch("");
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setSearch("");
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const filteredOptions = useMemo(() => {
    const term = normalize(search.trim());
    if (!term) return options;
    return options.filter((opt) => normalize(opt.name).includes(term));
  }, [options, search]);

  const isFiltered = value !== "all";
  const activeLabel = isFiltered ? value : placeholder;

  const selectOption = (next: string) => {
    onChange(next);
    setOpen(false);
    setSearch("");
  };

  const triggerClasses =
    variant === "embedded"
      ? `flex h-12 w-full items-center justify-between gap-2 px-4 text-sm font-semibold transition border-t border-[#082229]/10 sm:border-l sm:border-t-0 rounded-b-2xl sm:rounded-b-none sm:rounded-r-2xl ${
          open || isFiltered
            ? "bg-[#EDF7F8] text-[#082229]"
            : "bg-transparent text-[#082229] hover:bg-[#F4FAFA]"
        }`
      : `flex h-12 w-full items-center justify-between gap-2 rounded-2xl border px-4 text-sm font-semibold transition ${
          open
            ? "border-[#0d7c8c] bg-white text-[#082229] ring-2 ring-[#35A7B4]/20"
            : isFiltered
              ? "border-[#0d7c8c]/45 bg-[#EDF7F8] text-[#082229]"
              : "border-[#082229]/10 bg-white/95 text-[#082229] hover:border-[#0d7c8c]/40 hover:bg-white"
        }`;

  return (
    <div ref={rootRef} className="relative">
      <div className={triggerClasses}>
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-haspopup="listbox"
          aria-expanded={open}
          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 py-2 text-left outline-none"
        >
          <SlidersHorizontal
            className="h-4 w-4 shrink-0 text-[#0d7c8c]"
            aria-hidden="true"
          />
          <span className="truncate">{activeLabel}</span>
        </button>

        {isFiltered ? (
          <button
            type="button"
            onClick={() => selectOption("all")}
            aria-label="Quitar filtro de marca"
            className="inline-flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#082229]/10 text-[#082229] transition hover:bg-[#082229] hover:text-white"
          >
            <X className="h-3 w-3" aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-label="Abrir lista de marcas"
            className="inline-flex shrink-0 cursor-pointer items-center justify-center text-[#163840]/55"
          >
            <ChevronDown
              aria-hidden="true"
              className={`h-4 w-4 transition-transform duration-200 ${
                open ? "rotate-180 text-[#0d7c8c]" : ""
              }`}
            />
          </button>
        )}
      </div>

      {open && (
        <div
          role="listbox"
          aria-label="Filtrar por marca o categoría"
          className="absolute right-0 top-[calc(100%+8px)] z-40 w-full min-w-[300px] overflow-hidden rounded-2xl border border-[#082229]/12 bg-white shadow-[0_24px_60px_rgba(8,34,41,0.22)]"
        >
          {/* Buscador integrado estilo command palette */}
          <div className="flex items-center gap-2.5 border-b border-[#082229]/8 bg-[#F8FBFB] px-3.5 py-3">
            <Search className="h-4 w-4 shrink-0 text-[#0d7c8c]" aria-hidden="true" />
            <input
              ref={inputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar marca o línea..."
              aria-label="Buscar marca o línea"
              className="w-full bg-transparent text-sm font-medium text-[#082229] placeholder:text-[#163840]/45 outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Limpiar filtro"
                className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#163840]/50 hover:bg-[#082229]/10 hover:text-[#082229]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          <div className="prosalud-scroll max-h-[300px] overflow-y-auto p-1.5">
            {!search.trim() && (
              <>
                <button
                  type="button"
                  role="option"
                  aria-selected={value === "all"}
                  onClick={() => selectOption("all")}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                    value === "all"
                      ? "bg-[#E6F4F5] font-bold text-[#082229]"
                      : "font-medium text-[#163840]/80 hover:bg-[#F2F8F9] hover:text-[#082229]"
                  }`}
                >
                  <span>{placeholder}</span>
                  {value === "all" && (
                    <Check className="h-4 w-4 text-[#0d7c8c]" aria-hidden="true" />
                  )}
                </button>
                <div className="my-1 h-px bg-[#082229]/6" />
              </>
            )}

            {filteredOptions.length === 0 ? (
              <p className="px-3 py-6 text-center text-sm text-[#163840]/55">
                Sin marcas que coincidan con &ldquo;{search}&rdquo;
              </p>
            ) : (
              filteredOptions.map((opt) => {
                const selected = value === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => selectOption(opt.name)}
                    className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left text-sm transition ${
                      selected
                        ? "bg-[#E6F4F5] font-bold text-[#082229]"
                        : "font-medium text-[#163840]/85 hover:bg-[#F2F8F9] hover:text-[#082229]"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 shrink-0 rounded-full ${
                          selected ? "bg-[#0d7c8c]" : "bg-[#082229]/25"
                        }`}
                      />
                      <span className="truncate">{opt.name}</span>
                    </span>

                    <span className="inline-flex shrink-0 items-center gap-2">
                      <span className="text-xs font-semibold tabular-nums text-[#163840]/55">
                        {opt.count}
                      </span>
                      {selected && (
                        <Check className="h-4 w-4 text-[#0d7c8c]" aria-hidden="true" />
                      )}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
