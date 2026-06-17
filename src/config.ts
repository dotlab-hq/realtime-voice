export const config = {
  PORT: Number(process.env.PORT) || 8080,
  DATABASE_URL: process.env.DATABASE_URL!,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY!,
  AUTH_SECRET: process.env.AUTH_SECRET || "",
  VAD_MODEL_PATH: process.env.VAD_MODEL_PATH || "./assets/models/silero_vad_v5.onnx",
  DEFAULT_MODEL: process.env.DEFAULT_MODEL || "gpt-realtime",
  DEFAULT_VOICE: (process.env.DEFAULT_VOICE || "alloy") as "alloy",
} as const;

if (!config.DATABASE_URL) {
  throw new Error("DATABASE_URL is required");
}
if (!config.OPENAI_API_KEY) {
  throw new Error("OPENAI_API_KEY is required");
}
if (config.AUTH_SECRET) {
  console.log("[auth] AUTH_SECRET is set — routes require Authorization header");
}
