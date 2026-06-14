export interface QueuedChunk {
  sequence: number;
  data: Int16Array;
  timestamp: number;
}

export class ChunkQueue {
  private chunks: QueuedChunk[] = [];
  private nextSequence = 0;

  enqueue(data: Int16Array): QueuedChunk {
    const chunk: QueuedChunk = {
      sequence: this.nextSequence++,
      data,
      timestamp: Date.now(),
    };
    this.chunks.push(chunk);
    return chunk;
  }

  dequeue(): QueuedChunk | undefined {
    return this.chunks.shift();
  }

  peek(): QueuedChunk | undefined {
    return this.chunks[0];
  }

  get length(): number {
    return this.chunks.length;
  }

  clear(): void {
    this.chunks = [];
  }
}
