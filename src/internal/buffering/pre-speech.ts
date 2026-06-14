import { RollingBuffer } from "@/internal/buffering/rolling-buffer";

export class PreSpeechBuffer {
  private buffer: RollingBuffer;
  private prefixPaddingMs: number;

  constructor(prefixPaddingMs = 300) {
    this.buffer = new RollingBuffer();
    this.prefixPaddingMs = prefixPaddingMs;
  }

  append(chunk: Int16Array): void {
    this.buffer.append(chunk);
  }

  capture(): Int16Array {
    const endMs = this.buffer.lengthMs;
    const startMs = Math.max(0, endMs - this.prefixPaddingMs);
    return this.buffer.slice(startMs, endMs);
  }

  configure(prefixPaddingMs: number): void {
    this.prefixPaddingMs = prefixPaddingMs;
  }

  reset(): void {
    this.buffer.reset();
  }
}
