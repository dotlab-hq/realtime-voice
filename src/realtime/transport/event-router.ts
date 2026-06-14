import type { ClientEvent } from "@/realtime/protocol/events";
import type { RealtimeSession } from "@/realtime/session/session";

type Handler = (session: RealtimeSession, event: ClientEvent) => void | Promise<void>;

const handlers: Record<string, Handler> = {
  "session.update": (s, e) => {
    if (e.type === "session.update") s.applySessionUpdate(e.session as Record<string, unknown>);
  },
  "input_audio_buffer.append": async (s, e) => {
    if (e.type === "input_audio_buffer.append") await s.appendAudioChunk(e.audio);
  },
  "input_audio_buffer.commit": (s) => {
    s.sendServerEvent({ type: "input_audio_buffer.committed" });
  },
  "input_audio_buffer.clear": (s) => {
    s.sendServerEvent({ type: "input_audio_buffer.cleared" });
  },
  "conversation.item.create": (s, e) => {
    if (e.type === "conversation.item.create") {
      const item = s.conversation.add(e.item, e.previous_item_id);
      s.sendServerEvent({ type: "conversation.item.created", item });
    }
  },
  "conversation.item.retrieve": (s, e) => {
    if (e.type === "conversation.item.retrieve") {
      const item = s.conversation.getById(e.item_id);
      if (item) {
        s.sendServerEvent({ type: "conversation.item.retrieved", item });
      } else {
        s.sendError("item_not_found", `Item ${e.item_id} not found`);
      }
    }
  },
  "conversation.item.truncate": (s, e) => {
    if (e.type === "conversation.item.truncate") {
      const ok = s.conversation.truncate(e.item_id, e.content_index, e.audio_end_ms);
      if (ok) {
        s.sendServerEvent({ type: "conversation.item.truncated", item_id: e.item_id });
      } else {
        s.sendError("item_not_found", `Item ${e.item_id} not found`);
      }
    }
  },
  "conversation.item.delete": (s, e) => {
    if (e.type === "conversation.item.delete") {
      const ok = s.conversation.delete(e.item_id);
      if (ok) {
        s.sendServerEvent({ type: "conversation.item.deleted", item_id: e.item_id });
      } else {
        s.sendError("item_not_found", `Item ${e.item_id} not found`);
      }
    }
  },
  "response.create": (s) => {
    s.createResponse();
  },
  "response.cancel": (s) => {
    if (s.activeResponse.status === "in_progress") {
      s.activeResponse.cancel();
      s.sendServerEvent({
        type: "response.done",
        response: s.activeResponse.toResponseObject(),
      });
    }
  },
  "output_audio_buffer.clear": () => {},
};

export async function routeEvent(session: RealtimeSession, event: ClientEvent): Promise<void> {
  const handler = handlers[event.type];
  if (!handler) {
    session.sendError("invalid_event", `Unknown event type: ${(event as { type: string }).type}`);
    return;
  }

  try {
    await handler(session, event);
  } catch (err) {
    session.sendError("server_error", err instanceof Error ? err.message : "Unknown error");
  }
}
