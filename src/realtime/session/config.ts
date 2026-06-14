import type { DefaultSessionConfig, ServerVadConfig } from "@/realtime/protocol/events.js";

const DEFAULT_TURN_DETECTION: ServerVadConfig = {
  type: "server_vad",
  threshold: 0.5,
  prefix_padding_ms: 300,
  silence_duration_ms: 500,
  create_response: true,
  interrupt_response: true,
};

export const DEFAULT_SESSION_CONFIG: DefaultSessionConfig = {
  model: "gpt-4o-realtime-preview",
  voice: "alloy",
  instructions: "",
  input_audio_format: "audio/pcm",
  output_audio_format: "audio/pcm",
  output_modalities: ["audio"],
  turn_detection: DEFAULT_TURN_DETECTION,
  tools: [],
  tool_choice: "auto",
  max_output_tokens: 4096,
};

export function mergeSessionConfig(
  current: DefaultSessionConfig,
  update: Record<string, unknown>,
): DefaultSessionConfig {
  const next = { ...current };

  if (update.model !== undefined) next.model = update.model as string;
  if (update.voice !== undefined) next.voice = update.voice as DefaultSessionConfig["voice"];
  if (update.instructions !== undefined) next.instructions = update.instructions as string;
  if (update.input_audio_format !== undefined) next.input_audio_format = update.input_audio_format as DefaultSessionConfig["input_audio_format"];
  if (update.output_audio_format !== undefined) next.output_audio_format = update.output_audio_format as DefaultSessionConfig["output_audio_format"];
  if (update.output_modalities !== undefined) next.output_modalities = update.output_modalities as DefaultSessionConfig["output_modalities"];
  if (update.turn_detection !== undefined) next.turn_detection = update.turn_detection as DefaultSessionConfig["turn_detection"];
  if (update.tools !== undefined) next.tools = update.tools as DefaultSessionConfig["tools"];
  if (update.tool_choice !== undefined) next.tool_choice = update.tool_choice as DefaultSessionConfig["tool_choice"];
  if (update.max_output_tokens !== undefined) next.max_output_tokens = update.max_output_tokens as DefaultSessionConfig["max_output_tokens"];

  return next;
}
