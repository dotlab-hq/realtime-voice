import { RealtimeSession } from "@/realtime/session/session";
import { routeEvent } from "@/realtime/transport/event-router";
import { getDB } from "@/db";
import { clientSecrets as clientSecretsTable, calls as callsTable } from "@/db/schema";
import { eq } from "drizzle-orm";
import type { ClientEvent } from "@/realtime/protocol/events";

const sessions = new Map<object, RealtimeSession>();

export const wsUpgradeHandler = {
  async open(ws: object, req: { url: string }) {
    const sendFn = (data: string) => (ws as { send(s: string): void }).send(data);

    // Extract token from query string: /realtime?token=ek_xxx
    let sessionConfig: Record<string, unknown> = {};
    try {
      const url = new URL(req.url, "http://localhost");
      const token = url.searchParams.get("token");

      if (token) {
        const db = getDB();
        const [secret] = await db
          .select()
          .from(clientSecretsTable)
          .where(eq(clientSecretsTable.value, token))
          .limit(1);

        if (!secret || secret.revokedAt) {
          sendFn(JSON.stringify({ type: "error", error: { message: "Invalid or revoked token", type: "invalid_request_error" } }));
          (ws as { close(): void }).close();
          return;
        }

        if (secret.expiresAt < Math.floor(Date.now() / 1000)) {
          sendFn(JSON.stringify({ type: "error", error: { message: "Token expired", type: "invalid_request_error" } }));
          (ws as { close(): void }).close();
          return;
        }

        // Increment usage count
        await db
          .update(clientSecretsTable)
          .set({ usedCount: (secret.usedCount ?? 0) + 1 })
          .where(eq(clientSecretsTable.value, token));

        sessionConfig = (secret.sessionConfig as Record<string, unknown>) ?? {};

        // If there's a call_id, update its status to "in-progress"
        const callId = sessionConfig.call_id as string | undefined;
        if (callId) {
          await db
            .update(callsTable)
            .set({ status: "in-progress", updatedAt: new Date() })
            .where(eq(callsTable.id, callId));
        }

        console.log(`[ws] Authenticated with token for session ${sessionConfig.session_id ?? "unknown"}`);
      }
    } catch (err) {
      console.error("[ws] Token validation error:", err);
    }

    const session = new RealtimeSession(sendFn, sessionConfig as any);
    sessions.set(ws, session);

    session.initVAD().catch((err) => console.error("VAD init failed:", err));

    session.sendServerEvent({
      type: "session.created",
      session: { ...session.config, id: (sessionConfig.session_id as string) ?? `sess_${Date.now()}` },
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
