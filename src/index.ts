import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { config } from "@/config";
import { serve, upgradeWebSocket } from "@hono/node-server";
import { wsUpgradeHandler } from "@/realtime/transport";
import { WebSocketServer } from "ws";
import { calls } from "@/routes/calls";
import { clientSecrets } from "@/routes/client-secrets";
import { translations } from "@/routes/translations";

const app = new Hono();

app.use("*", logger());
app.use("*", cors());

// Auth middleware — only active when AUTH_SECRET is set
if (config.AUTH_SECRET) {
  app.use("*", async (c, next) => {
    // Skip auth for health check
    if (c.req.path === "/health") return next();

    const authHeader = c.req.header("Authorization");
    if (!authHeader || authHeader !== `Bearer ${config.AUTH_SECRET}`) {
      return c.json({ error: "Unauthorized — missing or invalid Authorization header" }, 401);
    }
    return next();
  });
}

app.get("/health", (c) => c.json({ status: "ok" }));

// Shared WebSocket handler factory
const realtimeWs = upgradeWebSocket((c) => {
  const reqUrl = c.req.url;
  return {
    onOpen(_event, ws) {
      wsUpgradeHandler.open(ws, { url: reqUrl });
    },
    onMessage(event, ws) {
      const data =
        typeof event.data === "string"
          ? event.data
          : new TextDecoder().decode(event.data as ArrayBuffer);
      wsUpgradeHandler.message(ws, data);
    },
    onClose(_event, ws) {
      wsUpgradeHandler.close(ws);
    },
    onError(event, ws) {
      wsUpgradeHandler.error(ws, event);
    },
  };
});

// WebSocket endpoints — both /v1/realtime (OpenAI-compatible) and /realtime (short alias)
app.get("/v1/realtime", realtimeWs);
app.get("/realtime", realtimeWs);

// REST endpoints — mounted at both /v1/realtime/* and /realtime/*
app.route("/v1/realtime/calls", calls);
app.route("/realtime/calls", calls);
app.route("/v1/realtime/client_secrets", clientSecrets);
app.route("/realtime/client_secrets", clientSecrets);
app.route("/v1/realtime/translations", translations);
app.route("/realtime/translations", translations);

const wss = new WebSocketServer({ noServer: true });

serve({
  fetch: app.fetch,
  port:8080,
  websocket: { server: wss },
});

console.log(`Realtime voice server running on port ${config.PORT}`);
