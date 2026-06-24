import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import type { CampaignAnalysisResponse, CampaignInput } from "@/lib/types/campaign";

let db: ReturnType<typeof drizzle<typeof schema>> | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getDb() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured");
  }

  if (!db) {
    const client = postgres(process.env.DATABASE_URL, { max: 10 });
    db = drizzle(client, { schema });
  }

  return db;
}

// In-memory fallback when DATABASE_URL is unset
const memoryCampaigns = new Map<string, CampaignAnalysisResponse>();
const memoryInputs = new Map<string, CampaignInput>();
const memoryEmbeddings = new Map<string, { entityType: string; entityId: string; vector: number[] }>();

export async function saveCampaign(
  campaignId: string,
  input: CampaignInput,
  result: CampaignAnalysisResponse
): Promise<void> {
  if (isDatabaseConfigured()) {
    const database = getDb();
    const { campaigns } = await import("./schema");
    const { eq } = await import("drizzle-orm");

    const existing = await database
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .limit(1);

    if (existing.length > 0) {
      await database
        .update(campaigns)
        .set({ result, status: "completed" })
        .where(eq(campaigns.id, campaignId));
    } else {
      await database.insert(campaigns).values({
        id: campaignId,
        input,
        result,
        status: "completed",
      });
    }
    return;
  }

  memoryInputs.set(campaignId, input);
  memoryCampaigns.set(campaignId, result);
}

export async function getCampaign(
  campaignId: string
): Promise<CampaignAnalysisResponse | null> {
  if (isDatabaseConfigured()) {
    const database = getDb();
    const { campaigns } = await import("./schema");
    const { eq } = await import("drizzle-orm");

    const rows = await database
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .limit(1);

    const row = rows[0];
    if (!row?.result) return null;
    return row.result as CampaignAnalysisResponse;
  }

  return memoryCampaigns.get(campaignId) ?? null;
}

export async function saveEmbedding(
  entityType: string,
  entityId: string,
  vector: number[]
): Promise<string> {
  const id = `${entityType}:${entityId}`;

  if (isDatabaseConfigured()) {
    const database = getDb();
    const { embeddings } = await import("./schema");
    await database.insert(embeddings).values({
      entityType,
      entityId,
      vector,
    });
    return id;
  }

  memoryEmbeddings.set(id, { entityType, entityId, vector });
  return id;
}

export function warnIfNoDatabase() {
  if (!isDatabaseConfigured()) {
    console.warn(
      "[ASHGITA] DATABASE_URL not set — using in-memory storage. Data will not persist across restarts."
    );
  }
}
