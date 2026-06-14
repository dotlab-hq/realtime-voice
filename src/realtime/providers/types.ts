export interface TranscriptDelta {
  text: string;
  isFinal: boolean;
}

export interface AudioDelta {
  data: string; // base64 PCM16
  durationMs: number;
}

export interface STTProvider {
  transcribe(audioBase64: string): Promise<string>;
}

export interface TTSProvider {
  synthesizeStream(text: string, voice: string): AsyncIterable<AudioDelta>;
}

export interface ResponseProvider {
  createResponse(params: ResponseParams): AsyncIterable<ResponseEvent>;
}

export interface ResponseParams {
  conversation: ConversationItemRef[];
  instructions?: string;
  tools?: unknown[];
  voice?: string;
  modalities: ("text" | "audio")[];
}

export interface ConversationItemRef {
  role: "user" | "assistant" | "system";
  content: string;
}

export type ResponseEvent =
  | { type: "audio_delta"; data: string }
  | { type: "transcript_delta"; text: string }
  | { type: "text_delta"; text: string }
  | { type: "done"; outputItems: unknown[] };
