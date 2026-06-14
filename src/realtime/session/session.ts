import { Conversation } from "@/realtime/session/conversation";
import { ActiveResponse } from "@/realtime/session/active-response";
import { DEFAULT_SESSION_CONFIG, mergeSessionConfig } from "@/realtime/session/config";
import { config } from "@/config";
import type { DefaultSessionConfig, ServerEvent, ClientEvent } from "@/realtime/protocol/events";
import { serializeEvent } from "@/realtime/protocol/serializer";
import { handleSpeechStarted, handleSpeechStopped } from "@/realtime/session/interruption";
import { ChunkAligner, normalizeChunk } from "@/realtime/audio";
import { SileroVAD } from "@/internal/vad";
import { TurnDetector } from "@/internal/turn_detection";
import { PreSpeechBuffer, PostSpeechBuffer } from "@/internal/buffering";

type SendFn = (data: string) => void;

export class RealtimeSession {
  private sendFn: SendFn;
  config: DefaultSessionConfig;
  conversation: Conversation;
  activeResponse: ActiveResponse;
  private audioChunks: string[] = [];
  private destroyed = false;

  private aligner = new ChunkAligner();
  private preSpeechBuffer = new PreSpeechBuffer();
  private postSpeechBuffer = new PostSpeechBuffer();
  private vad: SileroVAD;
  private turnDetector: TurnDetector;
  private vadReady = false;

  constructor(sendFn: SendFn, config?: Partial<DefaultSessionConfig>) {
    this.sendFn = sendFn;
    this.config = { ...DEFAULT_SESSION_CONFIG, ...config };
    this.conversation = new Conversation();
    this.activeResponse = new ActiveResponse();
    this.vad = new SileroVAD(this.config.turn_detection?.threshold ?? 0.5);
    this.turnDetector = new TurnDetector();
  }

  async initVAD(): Promise<void> {
    try {
      await this.vad.init(config.VAD_MODEL_PATH);
      this.vadReady = true;
    } catch (err) {
      console.error("VAD init failed:", err);
    }
  }

  private async processAudioForVAD(pcm16: Int16Array): Promise<void> {
    if (!this.vadReady) return;

    this.preSpeechBuffer.append(pcm16);
    const frames = this.aligner.feed(pcm16);

    for (const frame of frames) {
      const float32 = new Float32Array(frame.data.length);
      for (let i = 0; i < frame.data.length; i++) {
        float32[i] = frame.data[i] / (frame.data[i] < 0 ? 0x8000 : 0x7fff);
      }

      const vadResult = await this.vad.processFrame(float32);
      const turnEvent = this.turnDetector.processVADResult(vadResult.isSpeech, vadResult.timestamp);

      if (turnEvent?.type === "speech_started") {
        handleSpeechStarted(this);
        const prefix = this.preSpeechBuffer.capture();
        this.postSpeechBuffer.reset();
        if (prefix.length > 0) this.postSpeechBuffer.append(prefix);
      } else if (turnEvent?.type === "speech_stopped") {
        handleSpeechStopped(this);
      }

      if (turnEvent?.type === "speech_started" || turnEvent?.type === "speech_stopped") {
        // Update threshold from turn detection config
        this.vad.setThreshold(this.turnDetector.getThreshold());
      }
    }
  }

  sendServerEvent(event: ServerEvent): void {
    if (this.destroyed) return;
    this.sendFn(serializeEvent(event));
  }

  sendError(code: string, message: string, eventId?: string): void {
    this.sendServerEvent({
      type: "error",
      event_id: eventId,
      error: { type: "invalid_request_error", code, message, param: null, event_id: eventId },
    });
  }

  applySessionUpdate(session: Record<string, unknown>): void {
    this.config = mergeSessionConfig(this.config, session);
    this.sendServerEvent({ type: "session.updated", session: this.config });
  }

  async appendAudioChunk(base64Audio: string): Promise<void> {
    this.audioChunks.push(base64Audio);
    const { pcm16 } = normalizeChunk(base64Audio);
    this.postSpeechBuffer.append(pcm16);
    await this.processAudioForVAD(pcm16);
  }

  getAndClearAudioBuffer(): string {
    const buffer = this.audioChunks.join("");
    this.audioChunks = [];
    return buffer;
  }

  createResponse(): void {
    if (this.activeResponse.status === "in_progress") return;

    this.activeResponse.reset();
    this.sendServerEvent({ type: "response.created", response: this.activeResponse.toResponseObject() });
  }

  async handleClientEvent(event: ClientEvent): Promise<void> {
    switch (event.type) {
      case "session.update":
        this.applySessionUpdate(event.session as Record<string, unknown>);
        break;

      case "input_audio_buffer.append":
        this.appendAudioChunk(event.audio);
        break;

      case "input_audio_buffer.commit":
        this.sendServerEvent({ type: "input_audio_buffer.committed" });
        break;

      case "input_audio_buffer.clear":
        this.audioChunks = [];
        this.sendServerEvent({ type: "input_audio_buffer.cleared" });
        break;

      case "conversation.item.create": {
        const item = this.conversation.add(event.item, event.previous_item_id);
        this.sendServerEvent({ type: "conversation.item.created", item });
        break;
      }

      case "conversation.item.retrieve": {
        const item = this.conversation.getById(event.item_id);
        if (!item) {
          this.sendError("conversation_item_not_found", `Item not found: ${event.item_id}`, event.event_id);
          return;
        }
        this.sendServerEvent({ type: "conversation.item.retrieved", item });
        break;
      }

      case "conversation.item.truncate": {
        const ok = this.conversation.truncate(event.item_id, event.content_index, event.audio_end_ms);
        if (!ok) {
          this.sendError("conversation_item_not_found", `Cannot truncate: ${event.item_id}`, event.event_id);
          return;
        }
        this.sendServerEvent({ type: "conversation.item.truncated", item_id: event.item_id });
        break;
      }

      case "conversation.item.delete": {
        const ok = this.conversation.delete(event.item_id);
        if (!ok) {
          this.sendError("conversation_item_not_found", `Item not found: ${event.item_id}`, event.event_id);
          return;
        }
        this.sendServerEvent({ type: "conversation.item.deleted", item_id: event.item_id });
        break;
      }

      case "response.create":
        this.createResponse();
        break;

      case "response.cancel":
        if (this.activeResponse.status === "in_progress") {
          this.activeResponse.cancel();
          this.sendServerEvent({
            type: "response.done",
            response: this.activeResponse.toResponseObject(),
          });
        }
        break;

      case "output_audio_buffer.clear":
        break;
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.conversation.clear();
  }
}
