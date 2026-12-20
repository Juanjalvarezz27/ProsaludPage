"use client";

import { useSyncExternalStore } from "react";
import { BRAND_COLORS, CATALOG_PRODUCTS, GROUP_BY_ID, SITE_STATS } from "@/data/catalog";
import { triggerVialPulse } from "@/lib/vial-store";

export interface QuoteItem {
  productId: string;
  quantity: number;
  groupId: string;
  addedAt: number;
}

export interface QuoteState {
  items: QuoteItem[];
  lastGroupId: string | null;
}

const STORAGE_KEY = "prosalud_quote_v1";
const FULL_VIAL_ITEMS = 12;

let state: QuoteState = { items: [], lastGroupId: null };
let hydrated = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((listener) => listener());
}

function persist(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignorar cuota o modo privado
  }
}

export function hydrateQuoteStore(): void {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as QuoteState;
    if (Array.isArray(parsed.items)) {
      state = {
        items: parsed.items.filter(
          (i) => typeof i.productId === "string" && typeof i.quantity === "number" && i.quantity > 0
        ),
        lastGroupId: typeof parsed.lastGroupId === "string" ? parsed.lastGroupId : null,
      };
      emit();
    }
  } catch {
    // Mantener estado inicial vacío si localStorage está corrupto
  }
}

export function addQuoteProduct(productId: string, groupId: string): void {
  const existing = state.items.find((item) => item.productId === productId);
  const items = existing
    ? state.items.map((item) =>
        item.productId === productId
          ? { ...item, quantity: item.quantity + 1, addedAt: Date.now() }
          : item
      )
    : [...state.items, { productId, quantity: 1, groupId, addedAt: Date.now() }];

  state = { items, lastGroupId: groupId };
  persist();
  triggerVialPulse();
  emit();
}

export function updateQuoteQuantity(productId: string, delta: number): void {
  const target = state.items.find((item) => item.productId === productId);
  if (!target) return;

  const nextQty = target.quantity + delta;
  const items =
    nextQty <= 0
      ? state.items.filter((item) => item.productId !== productId)
      : state.items.map((item) =>
          item.productId === productId ? { ...item, quantity: nextQty } : item
        );

  const lastGroupId =
    items.length === 0
      ? null
      : delta > 0
        ? target.groupId
        : state.lastGroupId;

  state = { items, lastGroupId };
  persist();
  if (delta > 0) triggerVialPulse();
  emit();
}

export function clearQuote(): void {
  state = { items: [], lastGroupId: null };
  persist();
  emit();
}

export function getQuoteStats(current: QuoteState = state) {
  const totalUnits = current.items.reduce((acc, item) => acc + item.quantity, 0);
  const liquidLevel = Math.min(totalUnits / FULL_VIAL_ITEMS, 1);
  const activeGroup = current.lastGroupId ? GROUP_BY_ID[current.lastGroupId] : null;
  const liquidColor = activeGroup ? activeGroup.color : BRAND_COLORS.teal;
  return {
    totalUnits,
    uniqueProducts: current.items.length,
    liquidLevel,
    liquidColor,
    activeGroup,
    isFull: totalUnits >= FULL_VIAL_ITEMS,
  };
}

export function buildWhatsAppQuoteUrl(current: QuoteState = state): string {
  const base = `https://wa.me/${SITE_STATS.whatsappNumber}`;
  if (current.items.length === 0) {
    const msg = encodeURIComponent(
      "Hola ProSalud, me gustaría solicitar una cotización de insumos y reactivos de laboratorio."
    );
    return `${base}?text=${msg}`;
  }

  const lines = current.items.map((item, idx) => {
    const product = CATALOG_PRODUCTS.find((p) => p.id === item.productId);
    const label = product ? `${product.name} (${product.sku} · ${product.presentation})` : item.productId;
    return `${idx + 1}. ${label} × ${item.quantity}`;
  });

  const text = [
    "Hola ProSalud, quiero cotizar la siguiente lista de productos:",
    "",
    ...lines,
    "",
    `Total de unidades: ${current.items.reduce((s, i) => s + i.quantity, 0)}`,
  ].join("\n");

  return `${base}?text=${encodeURIComponent(text)}`;
}

const SERVER_SNAPSHOT: QuoteState = { items: [], lastGroupId: null };

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): QuoteState {
  return state;
}

function getServerSnapshot(): QuoteState {
  return SERVER_SNAPSHOT;
}

export function useQuoteStore(): QuoteState {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
