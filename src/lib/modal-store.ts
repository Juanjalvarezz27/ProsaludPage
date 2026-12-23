"use client";

import { useSyncExternalStore } from "react";

let catalogModalOpen = false;
const listeners = new Set<() => void>();

function emit(): void {
  listeners.forEach((l) => l());
}

export function openCatalogModal(): void {
  if (catalogModalOpen) return;
  catalogModalOpen = true;
  emit();
}

export function closeCatalogModal(): void {
  if (!catalogModalOpen) return;
  catalogModalOpen = false;
  emit();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): boolean {
  return catalogModalOpen;
}

export function useCatalogModalOpen(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
