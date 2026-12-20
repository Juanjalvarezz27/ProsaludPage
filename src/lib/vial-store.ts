import { BRAND_COLORS } from "@/data/catalog";

export type VialMode = "home" | "catalog";

export interface VialTarget {
  mode: VialMode;
  visible: boolean;
  screenX: number;
  screenY: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinSpeed: number;
  explode: number;
  capOpen: number;
  liquidLevel: number;
  liquidColor: string;
  glow: number;
  waveStrength: number;
}

export interface VialRuntimeStatus {
  webglSupported: boolean;
  modelReady: boolean;
  failed: boolean;
  reducedMotion: boolean;
}

// Estado mutable leído a 60fps por Three.js sin provocar re-renders en React
const targetState: VialTarget = {
  mode: "home",
  visible: true,
  screenX: 0.45,
  screenY: -0.02,
  scale: 1.04,
  rotX: 0.06,
  rotY: -0.08,
  rotZ: -0.04,
  spinSpeed: 0.24,
  explode: 0,
  capOpen: 0,
  liquidLevel: 0.64,
  liquidColor: BRAND_COLORS.teal,
  glow: 0.08,
  waveStrength: 0.45,
};

let pulseNonce = 0;
let runtimeStatus: VialRuntimeStatus = {
  webglSupported: true,
  modelReady: false,
  failed: false,
  reducedMotion: false,
};

const statusListeners = new Set<() => void>();
const modeListeners = new Set<() => void>();

export function getVialTarget(): Readonly<VialTarget> {
  return targetState;
}

export function setVialTarget(partial: Partial<VialTarget>): void {
  const prevMode = targetState.mode;
  Object.assign(targetState, partial);
  if (partial.mode && partial.mode !== prevMode) {
    modeListeners.forEach((listener) => listener());
  }
}

export function triggerVialPulse(): void {
  pulseNonce += 1;
}

export function getVialPulseNonce(): number {
  return pulseNonce;
}

export function getVialRuntimeStatus(): VialRuntimeStatus {
  return runtimeStatus;
}

export function updateVialRuntimeStatus(partial: Partial<VialRuntimeStatus>): void {
  runtimeStatus = { ...runtimeStatus, ...partial };
  statusListeners.forEach((listener) => listener());
}

export function subscribeVialStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => statusListeners.delete(listener);
}

export function subscribeVialMode(listener: () => void): () => void {
  modeListeners.add(listener);
  return () => modeListeners.delete(listener);
}

export function getVialMode(): VialMode {
  return targetState.mode;
}
