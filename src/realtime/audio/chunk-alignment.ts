const SAMPLE_RATE = 24000;
const FRAME_MS = 200;
const FRAME_SIZE = (SAMPLE_RATE * FRAME_MS) / 1000; // 4800 samples

export interface AlignedChunk {
  data: Int16Array;
  sampleCount: number;
  isComplete: boolean;
}

export class ChunkAligner {
  private remainder: Int16Array = new Int16Array(0);

  feed(chunk: Int16Array): AlignedChunk[] {
    const combined = new Int16Array(this.remainder.length + chunk.length);
    combined.set(this.remainder, 0);
    combined.set(chunk, this.remainder.length);
    this.remainder = new Int16Array(0);

    const frames: AlignedChunk[] = [];

    while (combined.length - (frames.length * FRAME_SIZE) >= FRAME_SIZE) {
      const start = frames.length * FRAME_SIZE;
      const data = combined.slice(start, start + FRAME_SIZE);
      frames.push({ data, sampleCount: FRAME_SIZE, isComplete: true });
    }

    const used = frames.length * FRAME_SIZE;
    if (used < combined.length) {
      this.remainder = combined.slice(used);
    }

    return frames;
  }

  flush(): AlignedChunk | null {
    if (this.remainder.length === 0) return null;
    const data = this.remainder;
    this.remainder = new Int16Array(0);
    return { data, sampleCount: data.length, isComplete: false };
  }

  reset(): void {
    this.remainder = new Int16Array(0);
  }
}
