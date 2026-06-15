import { readFile } from "fs/promises";
import { OpenAISTT } from "@/realtime/providers/openai/stt";

/**
 * STT Example
 * Reads a local WAV file, base64-encodes it, and sends it
 * to the OpenAI Whisper API via the OpenAISTT provider.
 *
 * Usage:
 *   bun run src/example/stt.ts output.wav
 */
async function main() {
  const filePath = process.argv[2];
  if (!filePath) {
    console.error("Usage: bun run src/example/stt.ts <path-to-audio.wav>");
    process.exit(1);
  }

  // 1. Read the audio file from disk
  const buffer = await readFile(filePath);
  const audioBase64 = buffer.toString("base64");

  console.log(`Loaded "${filePath}" (${buffer.byteLength} bytes)`);

  // 2. Create the STT provider (uses "whisper-1" by default)
  const stt = new OpenAISTT();

  // 3. Transcribe
  console.log("Transcribing...");
  const text = await stt.transcribe(audioBase64);

  console.log("\n--- Transcript ---");
  console.log(text);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
