import { base64ToInt16, int16ToFloat32 } from "@/realtime/audio/pcm";
import type { RealtimeAudioFormat } from "@/realtime/protocol/events";

const SAMPLE_RATE = 24000;

export interface NormalizedChunk {
  pcm16: Int16Array;
  float32: Float32Array;
  sampleRate: number;
  durationMs: number;
}

export function normalizeChunk(b64Audio: string, format: RealtimeAudioFormat = "audio/pcm"): NormalizedChunk {
  if (format !== "audio/pcm") {
    throw new Error(`Unsupported audio format: ${format}`);
  }

  const pcm16 = base64ToInt16(b64Audio);
  const float32 = int16ToFloat32(pcm16);
  const durationMs = (pcm16.length / SAMPLE_RATE) * 1000;

  return { pcm16, float32, sampleRate: SAMPLE_RATE, durationMs };
}
