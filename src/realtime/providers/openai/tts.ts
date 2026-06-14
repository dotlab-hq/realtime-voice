import type { TTSProvider, AudioDelta } from "@/realtime/providers/types";
import { getOpenAIClient } from "@/realtime/providers/openai/client";

const SAMPLE_RATE = 24000;

export class OpenAITTS implements TTSProvider {
  private model: string;

  constructor(model = "tts-1") {
    this.model = model;
  }

  async *synthesizeStream(text: string, voice: string): AsyncIterable<AudioDelta> {
    const client = getOpenAIClient();

    const response = await client.audio.speech.create({
      model: this.model,
      input: text,
      voice: voice as any,
      response_format: "pcm",
    });

    const reader = response.body.getReader();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const bytes = new Uint8Array(value);
      let binary = "";
      for (let i = 0; i < bytes.length; i++) {
        binary += String.fromCharCode(bytes[i]);
      }

      const sampleCount = value.byteLength / 2;
      yield { data: btoa(binary), durationMs: (sampleCount / SAMPLE_RATE) * 1000 };
    }
  }
}
