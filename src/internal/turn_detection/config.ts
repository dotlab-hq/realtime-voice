import type { ServerVadConfig } from "@/realtime/protocol/events";

export const DEFAULT_TURN_DETECTION_CONFIG: ServerVadConfig = {
  type: "server_vad",
  threshold: 0.5,
  prefix_padding_ms: 300,
  silence_duration_ms: 500,
  create_response: true,
  interrupt_response: true,
};
