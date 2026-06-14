// ─── Content types ───────────────────────────────────────────────────────────

export interface InputTextContent {
  type: "input_text";
  text: string;
}

export interface InputAudioContent {
  type: "input_audio";
  id?: string;
  transcript?: string;
}

export interface InputImageContent {
  type: "input_image";
  image_url?: string;
  file_id?: string;
}

export interface OutputTextContent {
  type: "text";
  text: string;
}

export interface OutputAudioContent {
  type: "audio";
  id?: string;
  data?: string; // base64 PCM16
  transcript?: string;
}

export interface OutputInputAudioContent {
  type: "input_audio";
  id?: string;
  data?: string;
  transcript?: string;
}

export type InputContent = InputTextContent | InputAudioContent | InputImageContent;
export type OutputContent = OutputTextContent | OutputAudioContent | OutputInputAudioContent;

// ─── Conversation items ──────────────────────────────────────────────────────

export interface ConversationMessage {
  type: "message";
  id?: string;
  role: "user" | "assistant" | "system";
  content: InputContent[] | OutputContent[];
  name?: string;
  call_id?: string;
}

export interface ConversationFunctionCall {
  type: "function_call";
  id?: string;
  call_id: string;
  name: string;
  arguments: string;
}

export interface ConversationFunctionCallOutput {
  type: "function_call_output";
  id?: string;
  call_id: string;
  output: string;
}

export type ConversationItem =
  | ConversationMessage
  | ConversationFunctionCall
  | ConversationFunctionCallOutput;

// ─── Session config ──────────────────────────────────────────────────────────

export type VoiceName =
  | "alloy" | "ash" | "ballad" | "coral" | "echo"
  | "sage" | "shimmer" | "verse" | "marin" | "cedar";

export type RealtimeAudioFormat = "audio/pcm" | "audio/pcmu" | "audio/pcma";

export interface RealtimeAudioConfigInput {
  format?: RealtimeAudioFormat;
  noise_reduction?: { type: "near_field" | "far_field" } | null;
  transcription?: {
    model?: string;
    language?: string;
    prompt?: string;
  } | null;
  turn_detection?: ServerVadConfig | SemanticVadConfig | null;
}

export interface RealtimeAudioConfigOutput {
  format?: RealtimeAudioFormat;
  speed?: number;
  voice?: VoiceName | { id: string };
}

export interface ServerVadConfig {
  type: "server_vad";
  threshold?: number;
  prefix_padding_ms?: number;
  silence_duration_ms?: number;
  create_response?: boolean;
  interrupt_response?: boolean;
  idle_timeout_ms?: number;
}

export interface SemanticVadConfig {
  type: "semantic_vad";
  eagerness?: "low" | "medium" | "high" | "auto";
  create_response?: boolean;
  interrupt_response?: boolean;
}

export interface RealtimeFunctionTool {
  type: "function";
  name: string;
  description?: string;
  parameters?: Record<string, unknown>;
}

export type ToolChoice = "none" | "auto" | "required" | { type: "function"; name: string };

export type OutputModality = "text" | "audio";

export interface RealtimeSessionConfig {
  type: "realtime";
  model?: string;
  instructions?: string;
  voice?: VoiceName | { id: string };
  input_audio_format?: RealtimeAudioFormat;
  output_audio_format?: RealtimeAudioFormat;
  output_modalities?: OutputModality[];
  turn_detection?: ServerVadConfig | SemanticVadConfig | null;
  tools?: RealtimeFunctionTool[];
  tool_choice?: ToolChoice;
  max_output_tokens?: number | "inf";
}

export interface DefaultSessionConfig {
  model: string;
  voice: VoiceName;
  instructions: string;
  input_audio_format: "audio/pcm";
  output_audio_format: "audio/pcm";
  output_modalities: OutputModality[];
  turn_detection: ServerVadConfig;
  tools: RealtimeFunctionTool[];
  tool_choice: ToolChoice;
  max_output_tokens: number;
}

// ─── Client events (sent by client, received by server) ──────────────────────

export interface SessionUpdateEvent {
  type: "session.update";
  event_id?: string;
  session: RealtimeSessionConfig;
}

export interface InputAudioAppendEvent {
  type: "input_audio_buffer.append";
  event_id?: string;
  audio: string; // base64
}

export interface InputAudioCommitEvent {
  type: "input_audio_buffer.commit";
  event_id?: string;
}

export interface InputAudioClearEvent {
  type: "input_audio_buffer.clear";
  event_id?: string;
}

export interface ConversationItemCreateEvent {
  type: "conversation.item.create";
  event_id?: string;
  item: ConversationItem;
  previous_item_id?: string;
}

export interface ConversationItemRetrieveEvent {
  type: "conversation.item.retrieve";
  event_id?: string;
  item_id: string;
}

export interface ConversationItemTruncateEvent {
  type: "conversation.item.truncate";
  event_id?: string;
  item_id: string;
  content_index: number;
  audio_end_ms: number;
}

export interface ConversationItemDeleteEvent {
  type: "conversation.item.delete";
  event_id?: string;
  item_id: string;
}

export interface ResponseCreateEvent {
  type: "response.create";
  event_id?: string;
  response?: {
    conversation?: "auto" | "none";
    input?: (ConversationItem | { type: "item_reference"; id: string })[];
    instructions?: string;
    tools?: RealtimeFunctionTool[];
    tool_choice?: ToolChoice;
    output_modalities?: OutputModality[];
    metadata?: Record<string, unknown>;
  };
}

export interface ResponseCancelEvent {
  type: "response.cancel";
  event_id?: string;
  response_id?: string;
}

export interface OutputAudioBufferClearEvent {
  type: "output_audio_buffer.clear";
  event_id?: string;
}

export type ClientEvent =
  | SessionUpdateEvent
  | InputAudioAppendEvent
  | InputAudioCommitEvent
  | InputAudioClearEvent
  | ConversationItemCreateEvent
  | ConversationItemRetrieveEvent
  | ConversationItemTruncateEvent
  | ConversationItemDeleteEvent
  | ResponseCreateEvent
  | ResponseCancelEvent
  | OutputAudioBufferClearEvent;

// ─── Server events (sent by server to client) ────────────────────────────────

export interface SessionCreatedEvent {
  type: "session.created";
  event_id?: string;
  session: DefaultSessionConfig & { id?: string };
}

export interface SessionUpdatedEvent {
  type: "session.updated";
  event_id?: string;
  session: DefaultSessionConfig & { id?: string };
}

export interface ErrorEvent {
  type: "error";
  event_id?: string;
  error: {
    type: string;
    code: string | null;
    message: string;
    param: string | null;
    event_id?: string;
  };
}

export interface InputAudioBufferCommittedEvent {
  type: "input_audio_buffer.committed";
  event_id?: string;
}

export interface InputAudioBufferClearedEvent {
  type: "input_audio_buffer.cleared";
  event_id?: string;
}

export interface InputAudioBufferSpeechStartedEvent {
  type: "input_audio_buffer.speech_started";
  event_id?: string;
}

export interface InputAudioBufferSpeechStoppedEvent {
  type: "input_audio_buffer.speech_stopped";
  event_id?: string;
}

export interface ConversationItemCreatedEvent {
  type: "conversation.item.created";
  event_id?: string;
  item: ConversationItem;
}

export interface ConversationItemRetrievedEvent {
  type: "conversation.item.retrieved";
  event_id?: string;
  item: ConversationItem;
}

export interface ConversationItemTruncatedEvent {
  type: "conversation.item.truncated";
  event_id?: string;
  item_id: string;
}

export interface ConversationItemDeletedEvent {
  type: "conversation.item.deleted";
  event_id?: string;
  item_id: string;
}

export interface ResponseCreatedEvent {
  type: "response.created";
  event_id?: string;
  response: Response;
}

export interface ResponseOutputItemAddedEvent {
  type: "response.output_item.added";
  event_id?: string;
  output_index: number;
  item: ConversationItem;
}

export interface ResponseContentPartAddedEvent {
  type: "response.content_part.added";
  event_id?: string;
  output_index: number;
  content_index: number;
  part: OutputContent;
}

export interface ResponseAudioDeltaEvent {
  type: "response.audio.delta";
  event_id?: string;
  output_index: number;
  content_index: number;
  delta: string; // base64 audio
}

export interface ResponseAudioTranscriptDeltaEvent {
  type: "response.audio_transcript.delta";
  event_id?: string;
  output_index: number;
  content_index: number;
  delta: string;
}

export interface ResponseTextDeltaEvent {
  type: "response.text.delta";
  event_id?: string;
  output_index: number;
  content_index: number;
  delta: string;
}

export interface ResponseAudioDoneEvent {
  type: "response.audio.done";
  event_id?: string;
  output_index: number;
  content_index: number;
}

export interface ResponseAudioTranscriptDoneEvent {
  type: "response.audio_transcript.done";
  event_id?: string;
  output_index: number;
  content_index: number;
}

export interface ResponseTextDoneEvent {
  type: "response.text.done";
  event_id?: string;
  output_index: number;
  content_index: number;
}

export interface ResponseOutputItemDoneEvent {
  type: "response.output_item.done";
  event_id?: string;
  output_index: number;
  item: ConversationItem;
}

export interface ResponseContentPartDoneEvent {
  type: "response.content_part.done";
  event_id?: string;
  output_index: number;
  content_index: number;
  part: OutputContent;
}

export interface ResponseDoneEvent {
  type: "response.done";
  event_id?: string;
  response: Response;
}

export interface RateLimitsUpdatedEvent {
  type: "rate_limits.updated";
  event_id?: string;
  rate_limits: {
    requests?: { remaining: number; limit: number; reset: string };
    tokens?: { remaining: number; limit: number; reset: string };
  };
}

export type ServerEvent =
  | SessionCreatedEvent
  | SessionUpdatedEvent
  | ErrorEvent
  | InputAudioBufferCommittedEvent
  | InputAudioBufferClearedEvent
  | InputAudioBufferSpeechStartedEvent
  | InputAudioBufferSpeechStoppedEvent
  | ConversationItemCreatedEvent
  | ConversationItemRetrievedEvent
  | ConversationItemTruncatedEvent
  | ConversationItemDeletedEvent
  | ResponseCreatedEvent
  | ResponseOutputItemAddedEvent
  | ResponseContentPartAddedEvent
  | ResponseAudioDeltaEvent
  | ResponseAudioTranscriptDeltaEvent
  | ResponseTextDeltaEvent
  | ResponseAudioDoneEvent
  | ResponseAudioTranscriptDoneEvent
  | ResponseTextDoneEvent
  | ResponseOutputItemDoneEvent
  | ResponseContentPartDoneEvent
  | ResponseDoneEvent
  | RateLimitsUpdatedEvent;

// ─── Response object ─────────────────────────────────────────────────────────

export type ResponseStatus = "in_progress" | "completed" | "cancelled" | "failed";

export interface Response {
  id: string;
  object: "realtime.response";
  status: ResponseStatus;
  status_details?: string;
  output: ConversationItem[];
  usage?: {
    total_tokens: number;
    input_tokens: number;
    output_tokens: number;
  };
}

export interface RateLimits {
  requests: { remaining: number; limit: number; reset: string };
  tokens: { remaining: number; limit: number; reset: string };
}
