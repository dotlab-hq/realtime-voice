const SAMPLE_RATE = 24000;
const MAX_SECONDS = 30;
const MAX_SAMPLES = SAMPLE_RATE * MAX_SECONDS;

export class RollingBuffer {
  private buffer: Int16Array = new Int16Array(MAX_SAMPLES);
  private writePos = 0;
  private totalWritten = 0;

  append(chunk: Int16Array): void {
    for (let i = 0; i < chunk.length; i++) {
      this.buffer[this.writePos] = chunk[i];
      this.writePos = (this.writePos + 1) % MAX_SAMPLES;
      this.totalWritten++;
    }
  }

  slice(startMs: number, endMs: number): Int16Array {
    const startSample = Math.floor((startMs / 1000) * SAMPLE_RATE);
    const endSample = Math.floor((endMs / 1000) * SAMPLE_RATE);
    const count = endSample - startSample;
    if (count <= 0) return new Int16Array(0);

    const totalSamples = Math.min(this.totalWritten, MAX_SAMPLES);
    const availableFrom = Math.max(0, totalSamples - count);
    const result = new Int16Array(count);

    const readStart = this.writePos - totalSamples;
    for (let i = 0; i < count; i++) {
      const srcIdx = readStart + availableFrom + startSample + i;
      result[i] = this.buffer[((srcIdx % MAX_SAMPLES) + MAX_SAMPLES) % MAX_SAMPLES];
    }
    return result;
  }

  flush(): Int16Array {
    const totalSamples = Math.min(this.totalWritten, MAX_SAMPLES);
    const result = new Int16Array(totalSamples);
    const readStart = this.writePos - totalSamples;
    for (let i = 0; i < totalSamples; i++) {
      result[i] = this.buffer[((readStart + i) % MAX_SAMPLES + MAX_SAMPLES) % MAX_SAMPLES];
    }
    this.writePos = 0;
    this.totalWritten = 0;
    return result;
  }

  get lengthMs(): number {
    return (Math.min(this.totalWritten, MAX_SAMPLES) / SAMPLE_RATE) * 1000;
  }

  reset(): void {
    this.writePos = 0;
    this.totalWritten = 0;
  }
}
