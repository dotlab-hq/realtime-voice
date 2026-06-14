import { RealtimeSession } from "@/realtime/session/session";
import { routeEvent } from "@/realtime/transport/event-router";
import type { ClientEvent } from "@/realtime/protocol/events";

const sessions = new Map<object, RealtimeSession>();

export const wsUpgradeHandler = {
  open(ws: object) {
    const sendFn = (data: string) => (ws as { send(s: string): void }).send(data);

    const session = new RealtimeSession(sendFn);
    sessions.set(ws, session);

    session.initVAD().catch((err) => console.error("VAD init failed:", err));

    session.sendServerEvent({
      type: "session.created",
      session: { ...session.config, id: `sess_${Date.now()}` },
    });
  },

  async message(ws: object, data: string | ArrayBuffer) {
    const session = sessions.get(ws);
    if (!session) return;

    const raw = typeof data === "string" ? data : new TextDecoder().decode(data);
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return;
    }

    await routeEvent(session, parsed as ClientEvent);
  },

  close(ws: object) {
    const session = sessions.get(ws);
    if (session) {
      session.destroy();
      sessions.delete(ws);
    }
  },

  error(ws: object, err: unknown) {
    console.error("WebSocket error:", err);
    const session = sessions.get(ws);
    if (session) {
      session.destroy();
      sessions.delete(ws);
    }
  },
};

export { sessions };
