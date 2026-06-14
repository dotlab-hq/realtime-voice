import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { randomBytes } from "crypto";
import { getDB } from "@/db";
import { translationClientSecrets as translationClientSecretsTable } from "@/db/schema";

const translations = new Hono();

/**
 * GET /realtime/translations/client_secrets/:secret_id
 * Retrieve a translation client secret by ID.
 */
translations.get("/client_secrets/:secret_id", async (c) => {
  const secretId = c.req.param("secret_id");
  const db = getDB();

  const [secret] = await db
    .select()
    .from(translationClientSecretsTable)
    .where(eq(translationClientSecretsTable.id, secretId))
    .limit(1);

  if (!secret) {
    return c.json({ error: `Translation client secret ${secretId} not found` }, 404);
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
 * POST /v1/realtime/translations/client_secrets
 * POST /realtime/translations/client_secrets
 * Create a translation client secret with session config.
 */
translations.post("/client_secrets", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const db = getDB();

  if (!body.session?.model) {
    return c.json({ error: "session.model is required" }, 400);
  }

  const expiresAfter = body.expires_after ?? { anchor: "created_at", seconds: 600 };
  const seconds = Math.max(10, Math.min(7200, expiresAfter.seconds ?? 600));

  const value = `ek_${randomBytes(24).toString("hex")}`;
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + seconds;

  const session = {
    id: `sess_${Date.now()}_${randomBytes(4).toString("hex")}`,
    type: "translation" as const,
    model: body.session.model,
    audio: body.session.audio ?? {},
    expires_at: expiresAt,
  };

  const sessionConfig = {
    type: "translation" as const,
    model: body.session.model,
    audio: body.session.audio ?? {},
  };

  const [inserted] = await db
    .insert(translationClientSecretsTable)
    .values({
      value,
      expiresAt,
      sessionConfig,
    })
    .returning();

  console.log(`[translations] Created secret ${value} (id=${inserted?.id}) expires at ${expiresAt}`);

  return c.json({
    value,
    expires_at: expiresAt,
    session,
  });
});

/**
 * DELETE /realtime/translations/client_secrets/:secret_id
 * Revoke a translation client secret.
 */
translations.delete("/client_secrets/:secret_id", async (c) => {
  const secretId = c.req.param("secret_id");
  const db = getDB();

  const [existing] = await db
    .select()
    .from(translationClientSecretsTable)
    .where(eq(translationClientSecretsTable.id, secretId))
    .limit(1);

  if (!existing) {
    return c.json({ error: `Translation client secret ${secretId} not found` }, 404);
  }

  await db
    .update(translationClientSecretsTable)
    .set({ revokedAt: new Date() })
    .where(eq(translationClientSecretsTable.id, secretId));

  console.log(`[translations] Revoked secret ${secretId}`);

  return c.json({ id: secretId, revoked: true });
});

export { translations };
