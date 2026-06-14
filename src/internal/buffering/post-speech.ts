import { RollingBuffer } from "@/internal/buffering/rolling-buffer";

export class PostSpeechBuffer {
  private buffer: RollingBuffer;

  constructor() {
    this.buffer = new RollingBuffer();
  }

  append(chunk: Int16Array): void {
    this.buffer.append(chunk);
  }

  flush(): Int16Array {
    return this.buffer.flush();
  }

  flushBase64(): string {
    const pcm = this.flush();
    if (pcm.length === 0) return "";
    const bytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
    let binary = "";
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }

  get lengthMs(): number {
    return this.buffer.lengthMs;
  }

  reset(): void {
    this.buffer.reset();
  }
}
