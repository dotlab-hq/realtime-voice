import type { VADState } from "@/internal/vad/inference";

export function createZeroState(): VADState {
  return {
    h: new Float32Array(2 * 1 * 64),
    c: new Float32Array(2 * 1 * 64),
  };
}

export function resetState(): VADState {
  return createZeroState();
}
