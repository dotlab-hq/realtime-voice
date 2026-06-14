import type { STTProvider, TTSProvider, ResponseProvider } from "@/realtime/providers/types";
import { OpenAISTT, OpenAITTS, OpenAIResponses } from "@/realtime/providers/openai/index";

let stt: STTProvider | null = null;
let tts: TTSProvider | null = null;
let responses: ResponseProvider | null = null;

export function getSTT(): STTProvider {
  if (!stt) stt = new OpenAISTT();
  return stt;
}

export function getTTS(): TTSProvider {
  if (!tts) tts = new OpenAITTS();
  return tts;
}

export function getResponseProvider(): ResponseProvider {
  if (!responses) responses = new OpenAIResponses();
  return responses;
}
