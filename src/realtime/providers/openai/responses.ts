import type { ResponseProvider, ResponseParams, ResponseEvent } from "@/realtime/providers/types";
import { getOpenAIClient } from "@/realtime/providers/openai/client";

export class OpenAIResponses implements ResponseProvider {
  private model: string;

  constructor(model = "gpt-4o-realtime-preview") {
    this.model = model;
  }

  async *createResponse(params: ResponseParams): AsyncIterable<ResponseEvent> {
    const client = getOpenAIClient();

    const messages = params.conversation.map((item) => ({
      role: item.role as "user" | "assistant" | "system",
      content: item.content,
    }));

    if (params.instructions) {
      messages.unshift({ role: "system" as const, content: params.instructions });
    }

    const stream = await client.chat.completions.create({
      model: this.model,
      messages,
      modalities: params.modalities.includes("audio") ? ["text", "audio"] : ["text"],
      stream: true,
    });

    for await (const chunk of stream) {
      const delta = chunk.choices[0]?.delta;
      if (!delta) continue;

      if (delta.audio?.data) {
        yield { type: "audio_delta", data: delta.audio.data };
      }

      if (delta.audio?.transcript) {
        yield { type: "transcript_delta", text: delta.audio.transcript };
      }

      if (delta.content) {
        for (const part of delta.content) {
          if (part.type === "text" && part.text) {
            yield { type: "text_delta", text: part.text };
          }
        }
      }
    }

    yield { type: "done", outputItems: [] };
  }
}
