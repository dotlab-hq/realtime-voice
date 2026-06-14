import { pgTable, text, varchar, integer, jsonb, timestamp, uuid } from "drizzle-orm/pg-core";

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  model: varchar("model", { length: 64 }).notNull().default("gpt-4o-realtime-preview"),
  voice: varchar("voice", { length: 32 }).notNull().default("alloy"),
  instructions: text("instructions").default(""),
  inputAudioFormat: varchar("input_audio_format", { length: 16 }).notNull().default("audio/pcm"),
  outputAudioFormat: varchar("output_audio_format", { length: 16 }).notNull().default("audio/pcm"),
  turnDetectionConfig: jsonb("turn_detection_config"),
  tools: jsonb("tools").default([]),
  maxOutputTokens: integer("max_output_tokens"),
  outputModalities: jsonb("output_modalities").default(["audio"]),
  status: varchar("status", { length: 32 }).notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const conversations = pgTable("conversations", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id").notNull().references(() => sessions.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const messages = pgTable("messages", {
  id: varchar("id", { length: 64 }).primaryKey(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id),
  role: varchar("role", { length: 16 }).notNull(),
  content: jsonb("content").notNull(),
  itemId: varchar("item_id", { length: 64 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const responses = pgTable("responses", {
  id: varchar("id", { length: 64 }).primaryKey(),
  conversationId: uuid("conversation_id").notNull().references(() => conversations.id),
  status: varchar("status", { length: 32 }).notNull().default("in_progress"),
  output: jsonb("output").default([]),
  usage: jsonb("usage"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const calls = pgTable("calls", {
  id: varchar("id", { length: 64 }).primaryKey(),
  status: varchar("status", { length: 32 }).notNull().default("ringing"),
  sessionId: uuid("session_id").references(() => sessions.id),
  model: varchar("model", { length: 64 }),
  audioConfig: jsonb("audio_config"),
  sipStatusCode: integer("sip_status_code"),
  targetUri: text("target_uri"),
  startedAt: timestamp("started_at"),
  endedAt: timestamp("ended_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const clientSecrets = pgTable("client_secrets", {
  id: uuid("id").primaryKey().defaultRandom(),
  value: varchar("value", { length: 64 }).notNull().unique(),
  expiresAt: integer("expires_at").notNull(),
  sessionConfig: jsonb("session_config"),
  usedCount: integer("used_count").notNull().default(0),
  revokedAt: timestamp("revoked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const translationClientSecrets = pgTable("translation_client_secrets", {
  id: uuid("id").primaryKey().defaultRandom(),
  value: varchar("value", { length: 64 }).notNull().unique(),
  expiresAt: integer("expires_at").notNull(),
  sessionConfig: jsonb("session_config"),
  usedCount: integer("used_count").notNull().default(0),
  revokedAt: timestamp("revoked_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});
