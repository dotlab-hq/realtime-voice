import type { STTProvider } from "@/realtime/providers/types";
import { getOpenAIClient } from "@/realtime/providers/openai/client";

export class OpenAISTT implements STTProvider {
  private model: string;

  constructor(model = "whisper-1") {
    this.model = model;
  }

  async transcribe(audioBase64: string): Promise<string> {
    const client = getOpenAIClient();
    const binary = atob(audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const file = new File([bytes], "audio.wav", { type: "audio/wav" });

    const result = await client.audio.transcriptions.create({
      model: this.model,
      file,
      response_format: "json",
    });

    return result.text;
  }
}
