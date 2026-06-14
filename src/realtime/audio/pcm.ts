const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";

function b64ToInt5(c: string): number {
  const idx = B64.indexOf(c);
  if (idx === -1) throw new Error(`Invalid base64 char: ${c}`);
  return idx;
}

export function base64ToInt16(b64: string): Int16Array {
  const clean = b64.replace(/[^A-Za-z0-9+/=]/g, "");
  const pad = clean.endsWith("==") ? 2 : clean.endsWith("=") ? 1 : 0;
  const len = (clean.length * 3) / 4 - pad;
  const bytes = new Uint8Array(len);

  for (let i = 0, j = 0; i < clean.length; i += 4) {
    const a = b64ToInt5(clean[i]);
    const b = b64ToInt5(clean[i + 1]);
    const c = i + 2 < clean.length ? b64ToInt5(clean[i + 2]) : 0;
    const d = i + 3 < clean.length ? b64ToInt5(clean[i + 3]) : 0;

    bytes[j++] = (a << 2) | (b >> 4);
    if (j < len) bytes[j++] = ((b & 0xf) << 4) | (c >> 2);
    if (j < len) bytes[j++] = ((c & 3) << 6) | d;
  }

  const result = new Int16Array(len / 2);
  const view = new DataView(bytes.buffer);
  for (let i = 0; i < result.length; i++) {
    result[i] = view.getInt16(i * 2, true);
  }
  return result;
}

export function int16ToBase64(arr: Int16Array): string {
  const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function float32ToInt16(f32: Float32Array): Int16Array {
  const i16 = new Int16Array(f32.length);
  for (let i = 0; i < f32.length; i++) {
    const s = Math.max(-1, Math.min(1, f32[i]));
    i16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return i16;
}

export function int16ToFloat32(i16: Int16Array): Float32Array {
  const f32 = new Float32Array(i16.length);
  for (let i = 0; i < i16.length; i++) {
    f32[i] = i16[i] / (i16[i] < 0 ? 0x8000 : 0x7fff);
  }
  return f32;
}
