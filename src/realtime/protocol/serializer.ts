import type { ServerEvent } from "@/realtime/protocol/events.js";

let eventCounter = 0;

export function generateEventId(): string {
  eventCounter++;
  return `evt_${Date.now()}_${eventCounter}`;
}

export function serializeEvent(event: ServerEvent): string {
  return JSON.stringify({ ...event, event_id: event.event_id ?? generateEventId() });
}

export function deserializeEvent(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}
