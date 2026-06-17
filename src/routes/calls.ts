import { Hono } from "hono";
import { eq } from "drizzle-orm";
import { getDB } from "@/db";
import { config } from "@/config";
import { calls as callsTable } from "@/db/schema";

const calls = new Hono();

/**
 * GET /realtime/calls/:call_id
 * Retrieve a call by ID.
 */
calls.get("/:call_id", async (c) => {
  const callId = c.req.param("call_id");
  const db = getDB();

  const [call] = await db
    .select()
    .from(callsTable)
    .where(eq(callsTable.id, callId))
    .limit(1);

  if (!call) {
    return c.json({ error: `Call ${callId} not found` }, 404);
  }

  return c.json({
    call_id: call.id,
    status: call.status,
    model: call.model,
    audio: call.audioConfig,
    session_id: call.sessionId,
    sip_status_code: call.sipStatusCode,
    target_uri: call.targetUri,
    started_at: call.startedAt?.toISOString(),
    ended_at: call.endedAt?.toISOString(),
    created_at: call.createdAt.toISOString(),
  });
});

/**
 * POST /v1/realtime/calls/:call_id/accept
 * Accept an incoming SIP call and configure the realtime session.
 */
calls.post("/:call_id/accept", async (c) => {
  const callId = c.req.param("call_id");
  const body = await c.req.json().catch(() => ({}));
  const db = getDB();

  const model = body.model ?? config.DEFAULT_MODEL;
  const sessionId = `sess_${Date.now()}`;

  // Upsert the call record
  const [existing] = await db
    .select()
    .from(callsTable)
    .where(eq(callsTable.id, callId))
    .limit(1);

  if (existing) {
    await db
      .update(callsTable)
      .set({
        status: "accepted",
        model,
        audioConfig: body.audio ?? null,
        startedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(callsTable.id, callId));
  } else {
    await db.insert(callsTable).values({
      id: callId,
      status: "accepted",
      model,
      audioConfig: body.audio ?? null,
      startedAt: new Date(),
    });
  }

  console.log(`[calls] Accept call ${callId}`);

  return c.json({
    call_id: callId,
    status: "accepted",
    session: {
      type: "realtime",
      id: sessionId,
      model,
    },
  });
});

/**
 * POST /v1/realtime/calls/:call_id/hangup
 * End an active Realtime API call.
 */
calls.post("/:call_id/hangup", async (c) => {
  const callId = c.req.param("call_id");
  const db = getDB();

  const [existing] = await db
    .select()
    .from(callsTable)
    .where(eq(callsTable.id, callId))
    .limit(1);

  if (!existing) {
    return c.json({ error: `Call ${callId} not found` }, 404);
  }

  await db
    .update(callsTable)
    .set({
      status: "ended",
      endedAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(callsTable.id, callId));

  console.log(`[calls] Hangup call ${callId}`);

  return c.json({
    call_id: callId,
    status: "ended",
  });
});

/**
 * POST /v1/realtime/calls/:call_id/reject
 * Decline an incoming SIP call.
 */
calls.post("/:call_id/reject", async (c) => {
  const callId = c.req.param("call_id");
  const body = await c.req.json().catch(() => ({}));
  const db = getDB();

  const statusCode = body.status_code ?? 603;

  const [existing] = await db
    .select()
    .from(callsTable)
    .where(eq(callsTable.id, callId))
    .limit(1);

  if (existing) {
    await db
      .update(callsTable)
      .set({
        status: "rejected",
        sipStatusCode: statusCode,
        endedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(callsTable.id, callId));
  } else {
    await db.insert(callsTable).values({
      id: callId,
      status: "rejected",
      sipStatusCode: statusCode,
      endedAt: new Date(),
    });
  }

  console.log(`[calls] Reject call ${callId} with SIP status ${statusCode}`);

  return c.json({
    call_id: callId,
    status: "rejected",
    status_code: statusCode,
  });
});

/**
 * POST /v1/realtime/calls/:call_id/refer
 * Transfer an active SIP call using SIP REFER.
 */
calls.post("/:call_id/refer", async (c) => {
  const callId = c.req.param("call_id");
  const body = await c.req.json().catch(() => ({}));
  const db = getDB();

  if (!body.target_uri) {
    return c.json({ error: "target_uri is required" }, 400);
  }

  const [existing] = await db
    .select()
    .from(callsTable)
    .where(eq(callsTable.id, callId))
    .limit(1);

  if (!existing) {
    return c.json({ error: `Call ${callId} not found` }, 404);
  }

  await db
    .update(callsTable)
    .set({
      status: "transferring",
      targetUri: body.target_uri,
      updatedAt: new Date(),
    })
    .where(eq(callsTable.id, callId));

  console.log(`[calls] Refer call ${callId} to ${body.target_uri}`);

  return c.json({
    call_id: callId,
    status: "transferring",
    target_uri: body.target_uri,
  });
});

export { calls };
