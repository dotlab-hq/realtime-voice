// ─── Client event type constants ──────────────────────────────────────────────

export const CLIENT_EVENTS = {
  SESSION_UPDATE: "session.update",
  INPUT_AUDIO_BUFFER_APPEND: "input_audio_buffer.append",
  INPUT_AUDIO_BUFFER_COMMIT: "input_audio_buffer.commit",
  INPUT_AUDIO_BUFFER_CLEAR: "input_audio_buffer.clear",
  CONVERSATION_ITEM_CREATE: "conversation.item.create",
  CONVERSATION_ITEM_RETRIEVE: "conversation.item.retrieve",
  CONVERSATION_ITEM_TRUNCATE: "conversation.item.truncate",
  CONVERSATION_ITEM_DELETE: "conversation.item.delete",
  RESPONSE_CREATE: "response.create",
  RESPONSE_CANCEL: "response.cancel",
  OUTPUT_AUDIO_BUFFER_CLEAR: "output_audio_buffer.clear",
} as const;

// ─── Server event type constants ──────────────────────────────────────────────

export const SERVER_EVENTS = {
  SESSION_CREATED: "session.created",
  SESSION_UPDATED: "session.updated",
  ERROR: "error",
  INPUT_AUDIO_BUFFER_COMMITTED: "input_audio_buffer.committed",
  INPUT_AUDIO_BUFFER_CLEARED: "input_audio_buffer.cleared",
  INPUT_AUDIO_BUFFER_SPEECH_STARTED: "input_audio_buffer.speech_started",
  INPUT_AUDIO_BUFFER_SPEECH_STOPPED: "input_audio_buffer.speech_stopped",
  CONVERSATION_ITEM_CREATED: "conversation.item.created",
  CONVERSATION_ITEM_RETRIEVED: "conversation.item.retrieved",
  CONVERSATION_ITEM_TRUNCATED: "conversation.item.truncated",
  CONVERSATION_ITEM_DELETED: "conversation.item.deleted",
  RESPONSE_CREATED: "response.created",
  RESPONSE_OUTPUT_ITEM_ADDED: "response.output_item.added",
  RESPONSE_CONTENT_PART_ADDED: "response.content_part.added",
  RESPONSE_AUDIO_DELTA: "response.audio.delta",
  RESPONSE_AUDIO_TRANSCRIPT_DELTA: "response.audio_transcript.delta",
  RESPONSE_TEXT_DELTA: "response.text.delta",
  RESPONSE_AUDIO_DONE: "response.audio.done",
  RESPONSE_AUDIO_TRANSCRIPT_DONE: "response.audio_transcript.done",
  RESPONSE_TEXT_DONE: "response.text.done",
  RESPONSE_OUTPUT_ITEM_DONE: "response.output_item.done",
  RESPONSE_CONTENT_PART_DONE: "response.content_part.done",
  RESPONSE_DONE: "response.done",
  RATE_LIMITS_UPDATED: "rate_limits.updated",
} as const;

// ─── Client event set (for validation) ────────────────────────────────────────

export const CLIENT_EVENT_TYPES = new Set(Object.values(CLIENT_EVENTS));
