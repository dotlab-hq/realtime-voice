import WebSocket from "ws";
import { writeFile } from "fs/promises";
import { config } from "@/config";

/**
 * Realtime API WebSocket Test
 *
 * Connects directly to OpenAI's Realtime API via WebSocket, configures a
 * session, sends a text prompt, and prints the streamed response — including
 * transcript deltas and audio data (saved to a WAV file).
 *
 * Usage:
 *   bun run src/example/realtime.ts
 *   bun run src/example/realtime.ts "Tell me a joke in 10 words"
 */

const MODEL = config.DEFAULT_MODEL; // gpt-4o-realtime-preview
const VOICE = config.DEFAULT_VOICE; // alloy
const SAMPLE_RATE = 24000;
const URL = `wss://api.openai.com/v1/realtime?model=${MODEL}`;

let evtCounter = 0;
function nextId(): string {
  return `evt_${++evtCounter}`;
}

// ─── Helpers ────────────────────────────────────────────────────────

function send(ws: WebSocket, event: Record<string, unknown>) {
  const msg = { ...event, event_id: nextId() };
  ws.send(JSON.stringify(msg));
  console.log(`\n⬆️  ${event.type ?? "event"}`);
}

function pcmToWav(pcm: Buffer, sampleRate: number): Buffer {
  const dataLen = pcm.length;
  const hdr = Buffer.alloc(44);
  hdr.write("RIFF", 0);
  hdr.writeUInt32LE(36 + dataLen, 4);
  hdr.write("WAVE", 8);
  hdr.write("fmt ", 12);
  hdr.writeUInt32LE(16, 16);
  hdr.writeUInt16LE(1, 20); // PCM
  hdr.writeUInt16LE(1, 22); // mono
  hdr.writeUInt32LE(sampleRate, 24);
  hdr.writeUInt32LE((sampleRate * 2) as number, 28); // byte rate
  hdr.writeUInt16LE(2, 32); // block align
  hdr.writeUInt16LE(16, 34); // bits per sample
  hdr.write("data", 36);
  hdr.writeUInt32LE(dataLen, 40);
  return Buffer.concat([hdr, pcm]);
}

// ─── Main ───────────────────────────────────────────────────────────

const prompt =
  process.argv[2] ?? "Say hello in one short sentence. Be concise.";

console.log("╔═══════════════════════════════════════════════╗");
console.log("║   OpenAI Realtime API — WebSocket Test        ║");
console.log("╚═══════════════════════════════════════════════╝");
console.log(`Model  : ${MODEL}`);
console.log(`Voice  : ${VOICE}`);
console.log(`Prompt : "${prompt}"`);
console.log(`URL    : ${URL}\n`);

const ws = new WebSocket(URL, {
  headers: {
    Authorization: `Bearer ${config.OPENAI_API_KEY}`,
    "OpenAI-Beta": "realtime=v1",
  },
});

const t0 = Date.now();
const audioChunks: Buffer[] = [];
let fullText = "";
let fullTranscript = "";
let inputTokens = 0;
let outputTokens = 0;

// ─── On connect: configure session, then send a message ─────────────

ws.on("open", () => {
  console.log("🔗 Connected!\n");

  // 1. Configure session
  send(ws, {
    type: "session.update",
    session: {
      voice: VOICE,
      modalities: ["text", "audio"],
      output_audio_format: "pcm16",
      turn_detection: null,
      instructions: "You are a helpful, concise assistant.",
    },
  });

  // 2. Wait for session.updated, then send the user message
  const onMsg = (raw: Buffer | string) => {
    try {
      const evt = JSON.parse(typeof raw === "string" ? raw : raw.toString());
      if (evt.type === "session.updated") {
        ws.off("message", onMsg);
        console.log("   ✓ Session configured\n");

        // Add user message
        send(ws, {
          type: "conversation.item.create",
          item: {
            type: "message",
            role: "user",
            content: [{ type: "input_text", text: prompt }],
          },
        });

        // Trigger response
        send(ws, { type: "response.create" });
        console.log("⏳ Waiting for response…\n");
      }
    } catch {
      /* not JSON yet */
    }
  };
  ws.on("message", onMsg);
});

// ─── Handle server events ───────────────────────────────────────────

ws.on("message", (raw: Buffer | string) => {
  const evt = (() => {
    try {
      return JSON.parse(typeof raw === "string" ? raw : raw.toString());
    } catch {
      return null;
    }
  })();
  if (!evt) return;

  switch (evt.type) {
    case "session.created":
      console.log(`   Session: ${evt.session?.id ?? "–"} (${evt.session?.model ?? MODEL})`);
      break;

    case "session.updated":
      // handled above
      break;

    case "conversation.item.created":
      console.log(`   Item created: ${evt.item?.role ?? "–"}`);
      break;

    // ── Text ──
    case "response.text.delta":
      fullText += evt.delta;
      process.stdout.write(`   📝 ${evt.delta}`);
      break;

    case "response.text.done":
      console.log(`\n   ✓ Full text: "${evt.text}"`);
      break;

    // ── Transcript ──
    case "response.audio_transcript.delta":
      fullTranscript += evt.delta;
      process.stdout.write(`   🎤 ${evt.delta}`);
      break;

    case "response.audio_transcript.done":
      console.log(`\n   ✓ Full transcript: "${evt.transcript}"`);
      break;

    // ── Audio ──
    case "response.audio.delta": {
      // base64 PCM16 → Buffer
      const binary = atob(evt.delta);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      audioChunks.push(Buffer.from(bytes));
      break;
    }

    // ── Response lifecycle ──
    case "response.created":
      console.log(`   Response ID: ${evt.response?.id ?? "–"}`);
      break;

    case "response.done": {
      const usage = evt.response?.usage;
      if (usage) {
        inputTokens = usage.input_tokens ?? 0;
        outputTokens = usage.output_tokens ?? 0;
      }
      console.log("\n✅ Response complete!");
      finish();
      break;
    }

    case "error":
      console.error("\n❌ Error:", JSON.stringify(evt.error, null, 2));
      ws.close(1000);
      break;
  }
});

ws.on("error", (err) => {
  console.error("\n❌ WebSocket error:", err.message);
  process.exit(1);
});

ws.on("close", (code) => {
  const elapsed = ((Date.now() - t0) / 1000).toFixed(2);
  console.log(`\n🔌 Disconnected (${code})`);
  console.log(`⏱  Total time: ${elapsed}s`);
  process.exit(0);
});

async function finish() {
  const elapsed = ((Date.now() - t0) / 1000).toFixed(2);

  // Save audio
  if (audioChunks.length > 0) {
    const pcmBuf = Buffer.concat(audioChunks);
    const wavBuf = pcmToWav(pcmBuf, SAMPLE_RATE);
    const outPath = "realtime-output.wav";
    await writeFile(outPath, wavBuf);
    const durationSec = (pcmBuf.length / (SAMPLE_RATE * 2)).toFixed(1);
    console.log(`\n🔊 Audio saved: ${outPath} (~${durationSec}s, ${wavBuf.length.toLocaleString()} bytes)`);
  } else {
    console.log("\n🔇 No audio data received (text-only response?)");
  }

  // Print summary
  console.log("\n📊 Summary:");
  console.log(`   Input tokens : ${inputTokens}`);
  console.log(`   Output tokens: ${outputTokens}`);
  console.log(`   Text response: "${fullText}"`);
  if (fullTranscript) {
    console.log(`   Audio transcript: "${fullTranscript}"`);
  }
  console.log(`   Wall time: ${elapsed}s`);

  ws.close(1000, "Done");
}

// Safety timeout
setTimeout(() => {
  console.error("\n⏰ Timed out after 30s");
  ws.close(1000, "Timeout");
}, 30_000);
