import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@/db/schema";

let client: ReturnType<typeof postgres> | null = null;
let db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function getDB() {
  if (!db) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is required");
    client = postgres(url);
    db = drizzle(client, { schema });
  }
  return db;
}

export async function closeDB(): Promise<void> {
  if (client) {
    await client.end();
    client = null;
    db = null;
  }
}
