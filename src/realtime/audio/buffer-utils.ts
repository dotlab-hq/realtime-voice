export function concatInt16Arrays(buffers: Int16Array[]): Int16Array {
  if (buffers.length === 0) return new Int16Array(0);
  if (buffers.length === 1) return buffers[0];

  let totalLen = 0;
  for (const b of buffers) totalLen += b.length;

  const result = new Int16Array(totalLen);
  let offset = 0;
  for (const b of buffers) {
    result.set(b, offset);
    offset += b.length;
  }
  return result;
}

export function sliceInt16(arr: Int16Array, start: number, end: number): Int16Array {
  return arr.slice(start, end);
}

export function concatBase64Chunks(chunks: string[]): string {
  return chunks.join("");
}
