import type { ConversationItem, Response, ResponseStatus } from "@/realtime/protocol/events.js";

let responseCounter = 0;

export class ActiveResponse {
  id: string;
  status: ResponseStatus;
  audioBuffer: Int16Array[];
  transcript: string;
  text: string;
  outputItems: ConversationItem[];
  startedAt: number;

  constructor() {
    this.id = `resp_${Date.now()}_${++responseCounter}`;
    this.status = "in_progress";
    this.audioBuffer = [];
    this.transcript = "";
    this.text = "";
    this.outputItems = [];
    this.startedAt = Date.now();
  }

  appendAudio(chunk: Int16Array): void {
    this.audioBuffer.push(chunk);
  }

  appendTranscript(delta: string): void {
    this.transcript += delta;
  }

  appendText(delta: string): void {
    this.text += delta;
  }

  cancel(): void {
    this.status = "cancelled";
  }

  complete(): void {
    this.status = "completed";
  }

  fail(): void {
    this.status = "failed";
  }

  toResponseObject(): Response {
    return {
      id: this.id,
      object: "realtime.response",
      status: this.status,
      output: this.outputItems,
    };
  }

  reset(): void {
    this.id = `resp_${Date.now()}_${++responseCounter}`;
    this.status = "in_progress";
    this.audioBuffer = [];
    this.transcript = "";
    this.text = "";
    this.outputItems = [];
    this.startedAt = Date.now();
  }
}
