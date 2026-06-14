Translation server events
These are events emitted from the OpenAI Realtime Translation WebSocket server to the client.

error
Returned when an error occurs, which could be a client problem or a server problem. Most errors are recoverable and the session will stay open, we recommend to implementors to monitor and log error messages by default.

error: RealtimeError { message, type, code, 2 more }
Details of the error.

event_id: string
The unique ID of the server event.

type: "error"
The event type, must be error.

error

{
    "event_id": "event_890",
    "type": "error",
    "error": {
        "type": "invalid_request_error",
        "code": "invalid_event",
        "message": "The 'type' field is missing.",
        "param": null,
        "event_id": "event_567"
    }
}
session.created
Returned when a translation session is created. Emitted automatically when a new connection is established as the first server event. This event contains the default translation session configuration.

event_id: string
The unique ID of the server event.

session: RealtimeTranslationSession { id, audio, expires_at, 2 more }
The translation session configuration.

type: "session.created"
The event type, must be session.created.

session.created

{
  "type": "session.created",
  "event_id": "event_123",
  "session": {
    "id": "sess_123",
    "type": "translation",
    "model": "gpt-realtime-translate",
    "expires_at": 1714857600,
    "audio": {
      "input": {
        "transcription": {
          "model": "gpt-realtime-whisper",
          "language": "en"
        },
        "noise_reduction": {
          "type": "near_field"
        }
      },
      "output": {
        "language": "fr"
      }
    }
  }
}
session.updated
Returned when a translation session is updated with a session.update event, unless there is an error.

event_id: string
The unique ID of the server event.

session: RealtimeTranslationSession { id, audio, expires_at, 2 more }
The translation session configuration.

type: "session.updated"
The event type, must be session.updated.

session.updated

{
  "type": "session.updated",
  "event_id": "event_124",
  "session": {
    "id": "sess_123",
    "type": "translation",
    "model": "gpt-realtime-translate",
    "expires_at": 1714857600,
    "audio": {
      "input": {
        "transcription": {
          "model": "gpt-realtime-whisper",
          "language": "en"
        },
        "noise_reduction": {
          "type": "near_field"
        }
      },
      "output": {
        "language": "es"
      }
    }
  }
}
session.closed
Returned when a realtime translation session is closed.

event_id: string
The unique ID of the server event.

type: "session.closed"
The event type, must be session.closed.

session.closed

{
  "event_id": "event_987",
  "type": "session.closed"
}
session.input_transcript.delta
Returned when optional source-language transcript text is available. This event is emitted only when audio.input.transcription is configured.

Transcript deltas are append-only text fragments. Clients should not insert unconditional spaces between deltas.

delta: string
Append-only source-language transcript text.

event_id: string
The unique ID of the server event.

type: "session.input_transcript.delta"
The event type, must be session.input_transcript.delta.

elapsed_ms: optional number
Timing metadata for stream alignment, derived from the translation frame when available. It advances in 200 ms increments, but multiple transcript deltas may share the same elapsed_ms. Treat it as alignment metadata, not a unique transcript-delta identifier.

session.input_transcript.delta

{
  "event_id": "event_125",
  "type": "session.input_transcript.delta",
  "delta": " hear",
  "elapsed_ms": 1200
}
session.output_transcript.delta
Returned when translated transcript text is available.

Transcript deltas are append-only text fragments. Clients should not insert unconditional spaces between deltas.

delta: string
Append-only transcript text for the translated output audio.

event_id: string
The unique ID of the server event.

type: "session.output_transcript.delta"
The event type, must be session.output_transcript.delta.

elapsed_ms: optional number
Timing metadata for stream alignment, derived from the translation frame when available. It advances in 200 ms increments, but multiple transcript deltas may share the same elapsed_ms. Treat it as alignment metadata, not a unique transcript-delta identifier.

session.output_transcript.delta

{
  "event_id": "event_124",
  "type": "session.output_transcript.delta",
  "delta": " escuch",
  "elapsed_ms": 1200
}
session.output_audio.delta
Returned when translated output audio is available. Output audio deltas are 200 ms frames of PCM16 audio.

delta: string
Base64-encoded translated audio data.

event_id: string
The unique ID of the server event.

type: "session.output_audio.delta"
The event type, must be session.output_audio.delta.

channels: optional number
Number of audio channels.

elapsed_ms: optional number
Timing metadata for stream alignment, derived from the translation frame when available. Treat elapsed_ms as alignment metadata, not a unique event identifier.

format: optional "pcm16"
Audio encoding for delta.

sample_rate: optional number
Sample rate of the audio delta.

session.output_audio.delta

{
  "event_id": "event_123",
  "type": "session.output_audio.delta",
  "delta": "Base64EncodedAudioDelta",
  "sample_rate": 24000,
  "channels": 1,
  "format": "pcm16",
  "elapsed_ms": 1200
}