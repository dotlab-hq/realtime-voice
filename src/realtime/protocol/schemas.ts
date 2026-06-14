import { z } from "zod";

// ─── Content part schemas ─────────────────────────────────────────────────────

const InputTextContentSchema = z.object({
  type: z.literal("input_text"),
  text: z.string(),
});

const InputAudioContentSchema = z.object({
  type: z.literal("input_audio"),
  id: z.string().optional(),
  transcript: z.string().optional(),
});

const InputImageContentSchema = z.object({
  type: z.literal("input_image"),
  image_url: z.string().optional(),
  file_id: z.string().optional(),
});

const InputContentSchema = z.discriminatedUnion("type", [
  InputTextContentSchema,
  InputAudioContentSchema,
  InputImageContentSchema,
]);

const OutputTextContentSchema = z.object({
  type: z.literal("text"),
  text: z.string(),
});

const OutputAudioContentSchema = z.object({
  type: z.literal("audio"),
  id: z.string().optional(),
  data: z.string().optional(),
  transcript: z.string().optional(),
});

const OutputContentSchema = z.discriminatedUnion("type", [
  OutputTextContentSchema,
  OutputAudioContentSchema,
]);

// ─── Conversation item schemas ────────────────────────────────────────────────

const ConversationMessageSchema = z.object({
  type: z.literal("message"),
  id: z.string().optional(),
  role: z.enum(["user", "assistant", "system"]),
  content: z.array(z.union([InputContentSchema, OutputContentSchema])),
  name: z.string().optional(),
  call_id: z.string().optional(),
});

const ConversationFunctionCallSchema = z.object({
  type: z.literal("function_call"),
  id: z.string().optional(),
  call_id: z.string(),
  name: z.string(),
  arguments: z.string(),
});

const ConversationFunctionCallOutputSchema = z.object({
  type: z.literal("function_call_output"),
  id: z.string().optional(),
  call_id: z.string(),
  output: z.string(),
});

const ConversationItemSchema = z.discriminatedUnion("type", [
  ConversationMessageSchema,
  ConversationFunctionCallSchema,
  ConversationFunctionCallOutputSchema,
]);

// ─── Session config schemas ───────────────────────────────────────────────────

const ServerVadConfigSchema = z.object({
  type: z.literal("server_vad"),
  threshold: z.number().min(0).max(1).optional(),
  prefix_padding_ms: z.number().optional(),
  silence_duration_ms: z.number().optional(),
  create_response: z.boolean().optional(),
  interrupt_response: z.boolean().optional(),
  idle_timeout_ms: z.number().optional(),
});

const SemanticVadConfigSchema = z.object({
  type: z.literal("semantic_vad"),
  eagerness: z.enum(["low", "medium", "high", "auto"]).optional(),
  create_response: z.boolean().optional(),
  interrupt_response: z.boolean().optional(),
});

const TurnDetectionConfigSchema = z.union([
  ServerVadConfigSchema,
  SemanticVadConfigSchema,
  z.null(),
]);

const RealtimeSessionConfigSchema = z.object({
  type: z.literal("realtime"),
  model: z.string().optional(),
  instructions: z.string().optional(),
  voice: z.string().optional(),
  input_audio_format: z.enum(["audio/pcm", "audio/pcmu", "audio/pcma"]).optional(),
  output_audio_format: z.enum(["audio/pcm", "audio/pcmu", "audio/pcma"]).optional(),
  output_modalities: z.array(z.enum(["text", "audio"])).optional(),
  turn_detection: TurnDetectionConfigSchema.optional(),
  tools: z.array(z.any()).optional(),
  tool_choice: z.union([z.enum(["none", "auto", "required"]), z.object({ type: z.literal("function"), name: z.string() })]).optional(),
  max_output_tokens: z.union([z.number(), z.literal("inf")]).optional(),
});

// ─── Client event schemas ─────────────────────────────────────────────────────

const ItemReferenceSchema = z.object({
  type: z.literal("item_reference"),
  id: z.string(),
});

export const SessionUpdateSchema = z.object({
  type: z.literal("session.update"),
  event_id: z.string().optional(),
  session: RealtimeSessionConfigSchema,
});

export const InputAudioAppendSchema = z.object({
  type: z.literal("input_audio_buffer.append"),
  event_id: z.string().optional(),
  audio: z.string(),
});

export const InputAudioCommitSchema = z.object({
  type: z.literal("input_audio_buffer.commit"),
  event_id: z.string().optional(),
});

export const InputAudioClearSchema = z.object({
  type: z.literal("input_audio_buffer.clear"),
  event_id: z.string().optional(),
});

export const ConversationItemCreateSchema = z.object({
  type: z.literal("conversation.item.create"),
  event_id: z.string().optional(),
  item: ConversationItemSchema,
  previous_item_id: z.string().optional(),
});

export const ConversationItemRetrieveSchema = z.object({
  type: z.literal("conversation.item.retrieve"),
  event_id: z.string().optional(),
  item_id: z.string(),
});

export const ConversationItemTruncateSchema = z.object({
  type: z.literal("conversation.item.truncate"),
  event_id: z.string().optional(),
  item_id: z.string(),
  content_index: z.number(),
  audio_end_ms: z.number(),
});

export const ConversationItemDeleteSchema = z.object({
  type: z.literal("conversation.item.delete"),
  event_id: z.string().optional(),
  item_id: z.string(),
});

export const ResponseCreateSchema = z.object({
  type: z.literal("response.create"),
  event_id: z.string().optional(),
  response: z
    .object({
      conversation: z.enum(["auto", "none"]).optional(),
      input: z.array(z.union([ConversationItemSchema, ItemReferenceSchema])).optional(),
      instructions: z.string().optional(),
      tools: z.array(z.any()).optional(),
      tool_choice: z.union([z.enum(["none", "auto", "required"]), z.object({ type: z.literal("function"), name: z.string() })]).optional(),
      output_modalities: z.array(z.enum(["text", "audio"])).optional(),
      metadata: z.record(z.unknown()).optional(),
    })
    .optional(),
});

export const ResponseCancelSchema = z.object({
  type: z.literal("response.cancel"),
  event_id: z.string().optional(),
  response_id: z.string().optional(),
});

export const OutputAudioBufferClearSchema = z.object({
  type: z.literal("output_audio_buffer.clear"),
  event_id: z.string().optional(),
});

// ─── Union schema for dispatch ────────────────────────────────────────────────

export const ClientEventSchema = z.discriminatedUnion("type", [
  SessionUpdateSchema,
  InputAudioAppendSchema,
  InputAudioCommitSchema,
  InputAudioClearSchema,
  ConversationItemCreateSchema,
  ConversationItemRetrieveSchema,
  ConversationItemTruncateSchema,
  ConversationItemDeleteSchema,
  ResponseCreateSchema,
  ResponseCancelSchema,
  OutputAudioBufferClearSchema,
]);
