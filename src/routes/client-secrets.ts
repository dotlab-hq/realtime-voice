import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { getDB } from "@/db";
import { clientSecrets as clientSecretsTable } from "@/db/schema";

const clientSecrets = new Hono();

/**
 * GET /realtime/client_secrets/:secret_id
 * Retrieve a client secret by ID.
 */
clientSecrets.get("/:secret_id", async (c) => {
  const secretId = c.req.param("secret_id");
  const db = getDB();

  const [secret] = await db
    .select()
    .from(clientSecretsTable)
    .where(eq(clientSecretsTable.id, secretId))
    .limit(1);

  if (!secret) {
    return c.json({ error: `Client secret ${secretId} not found` }, 404);
  }

  return c.json({
    id: secret.id,
    value: secret.value,
    expires_at: secret.expiresAt,
    session_config: secret.sessionConfig,
    used_count: secret.usedCount,
    revoked_at: secret.revokedAt?.toISOString() ?? null,
    created_at: secret.createdAt.toISOString(),
  });
});

/**
 * POST /v1/realtime/client_secrets
 * POST /realtime/client_secrets
 * Create a Realtime client secret with an optional session config.
 */
clientSecrets.post("/", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const db = getDB();

  const expiresAfter = body.expires_after ?? { anchor: "created_at", seconds: 600 };
  const seconds = Math.max(10, Math.min(7200, expiresAfter.seconds ?? 600));

  const value = `ek_${randomBytes(24).toString("hex")}`;
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + seconds;

  const sessionType = body.session?.type ?? "realtime";

  const session = {
    id: `sess_${Date.now()}_${randomBytes(4).toString("hex")}`,
    type: sessionType,
    model: body.session?.model ?? "gpt-4o-realtime-preview",
    ...(body.session?.audio ? { audio: body.session.audio } : {}),
    ...(body.session?.instructions ? { instructions: body.session.instructions } : {}),
    ...(body.session?.tools ? { tools: body.session.tools } : {}),
    ...(body.session?.output_modalities ? { output_modalities: body.session.output_modalities } : {}),
    expires_at: expiresAt,
  };

  const sessionConfig = {
    type: sessionType,
    model: session.model,
    ...(body.session?.audio ? { audio: body.session.audio } : {}),
    ...(body.session?.instructions ? { instructions: body.session.instructions } : {}),
    ...(body.session?.tools ? { tools: body.session.tools } : {}),
    ...(body.session?.output_modalities ? { output_modalities: body.session.output_modalities } : {}),
  };

  const [inserted] = await db
    .insert(clientSecretsTable)
    .values({
      value,
      expiresAt,
      sessionConfig,
    })
    .returning();

  console.log(`[client-secrets] Created secret ${value} (id=${inserted?.id}) expires at ${expiresAt}`);

  return c.json({
    value,
    expires_at: expiresAt,
    session,
  });
});

/**
 * DELETE /realtime/client_secrets/:secret_id
 * Revoke a client secret.
 */
clientSecrets.delete("/:secret_id", async (c) => {
  const secretId = c.req.param("secret_id");
  const db = getDB();

  const [existing] = await db
    .select()
    .from(clientSecretsTable)
    .where(eq(clientSecretsTable.id, secretId))
    .limit(1);

  if (!existing) {
    return c.json({ error: `Client secret ${secretId} not found` }, 404);
  }

  await db
    .update(clientSecretsTable)
    .set({ revokedAt: new Date() })
    .where(eq(clientSecretsTable.id, secretId));

  console.log(`[client-secrets] Revoked secret ${secretId}`);

  return c.json({ id: secretId, revoked: true });
});

export { clientSecrets };
