import { writeFile } from "fs/promises";
import { OpenAITTS } from "@/realtime/providers/openai/tts";

/**
 * TTS Example
 * Takes a text string, streams PCM audio from the OpenAI TTS API
 * via the OpenAITTS provider, and writes the result to a WAV file.
 *
 * Usage:
 *   bun run src/example/tts.ts "Hello, world!" output.wav
 */
const SAMPLE_RATE = 24000;
const NUM_CHANNELS = 1;
const BITS_PER_SAMPLE = 16;

function pcmToWav(pcmBuffer: Buffer, sampleRate: number): Buffer {
  const dataLength = pcmBuffer.length;
  const headerLength = 44;
  const totalLength = headerLength + dataLength;
  const header = Buffer.alloc(headerLength);

  // RIFF header
  header.write("RIFF", 0);
  header.writeUInt32LE(totalLength - 8, 4);
  header.write("WAVE", 8);

  // fmt sub-chunk
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // sub-chunk size
  header.writeUInt16LE(1, 20); // PCM format
  header.writeUInt16LE(NUM_CHANNELS, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE((sampleRate * NUM_CHANNELS * BITS_PER_SAMPLE) / 8, 28);
  header.writeUInt16LE((NUM_CHANNELS * BITS_PER_SAMPLE) / 8, 32);
  header.writeUInt16LE(BITS_PER_SAMPLE, 34);

  // data sub-chunk
  header.write("data", 36);
  header.writeUInt32LE(dataLength, 40);

  return Buffer.concat([header, pcmBuffer]);
}

async function main() {
  const text = process.argv[2];
  const outputPath = process.argv[3] ?? "output.wav";

  if (!text) {
    console.error(
      'Usage: bun run src/example/tts.ts "Hello, world!" [output.wav]'
    );
    process.exit(1);
  }

  // 1. Create the TTS provider (uses "tts-1" and "alloy" voice by default)
  const tts = new OpenAITTS();

  // 2. Stream audio chunks
  console.log(`Synthesizing: "${text}"`);
  const chunks: Buffer[] = [];
  let totalDurationMs = 0;

  for await (const delta of tts.synthesizeStream(text, "alloy")) {
    const binary = atob(delta.data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    chunks.push(Buffer.from(bytes));
    totalDurationMs += delta.durationMs;
  }

  // 3. Combine chunks and write WAV
  const pcmBuffer = Buffer.concat(chunks);
  const wavBuffer = pcmToWav(pcmBuffer, SAMPLE_RATE);
  await writeFile(outputPath, wavBuffer);

  console.log(`\nSaved "${outputPath}"`);
  console.log(`Duration: ~${(totalDurationMs / 1000).toFixed(1)}s`);
  console.log(`Size: ${wavBuffer.byteLength} bytes`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
