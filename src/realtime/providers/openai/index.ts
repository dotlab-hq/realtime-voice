import type { STTProvider, TTSProvider, ResponseProvider } from "@/realtime/providers/types";
import { OpenAISTT } from "@/realtime/providers/openai/stt";
import { OpenAITTS } from "@/realtime/providers/openai/tts";
import { OpenAIResponses } from "@/realtime/providers/openai/responses";

export function createSTT(model?: string): STTProvider {
  return new OpenAISTT(model);
}

export function createTTS(model?: string): TTSProvider {
  return new OpenAITTS(model);
}

export function createResponseProvider(model?: string): ResponseProvider {
  return new OpenAIResponses(model);
}
