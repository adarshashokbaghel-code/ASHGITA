import { v4 as uuidv4 } from "uuid";
import type { DiscoveryCampaignRecord } from "@/lib/pipeline/types";
import type { AdScheduleRecommendation } from "@/lib/types/context";
import { getDb, isMongoConfigured } from "@/lib/db/mongo";

export type CampaignStatus = "pending" | "running" | "completed" | "failed";

export interface CampaignDocument extends DiscoveryCampaignRecord {
  campaign_name: string;
  status: CampaignStatus;
  ad_schedule?: AdScheduleRecommendation;
  knowledge_base_id?: string;
  raw_input?: {
    raw_text?: string;
    website_url?: string;
    input_type?: string;
  };
  updated_at: string;
}

const COLLECTION = "campaigns";
const memoryCampaigns = new Map<string, CampaignDocument>();

function warnMongoFailed(operation: string, err: unknown) {
  console.warn(`[ASHGITA] MongoDB ${operation} failed, using memory:`, err);
}

export async function listCampaigns(limit = 50): Promise<CampaignDocument[]> {
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      const docs = await db
        .collection<CampaignDocument>(COLLECTION)
        .find({})
        .sort({ created_at: -1 })
        .limit(limit)
        .toArray();
      return docs;
    } catch (err) {
      warnMongoFailed("list", err);
    }
  }
  return [...memoryCampaigns.values()]
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, limit);
}

export async function getCampaign(campaignId: string): Promise<CampaignDocument | null> {
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      return db.collection<CampaignDocument>(COLLECTION).findOne({ campaign_id: campaignId });
    } catch (err) {
      warnMongoFailed("get", err);
    }
  }
  return memoryCampaigns.get(campaignId) ?? null;
}

export async function createCampaignDraft(input: {
  campaign_name: string;
  knowledge_base_id?: string;
  context?: DiscoveryCampaignRecord["context"];
  config?: DiscoveryCampaignRecord["config"];
  raw_input?: CampaignDocument["raw_input"];
}): Promise<CampaignDocument> {
  const now = new Date().toISOString();
  const doc: CampaignDocument = {
    campaign_id: uuidv4(),
    campaign_name: input.campaign_name,
    status: "pending",
    context: input.context ?? ({} as CampaignDocument["context"]),
    config: input.config ?? ({
      goal: "Lead Generation",
      market: "India",
      budget: 500000,
      age_range: "18-34",
      gender: "All",
      interests: [],
      selected_personas: [],
      videos_to_search: 40,
      videos_to_analyze: 10,
    } as CampaignDocument["config"]),
    results: [],
    queries_used: [],
    knowledge_base_id: input.knowledge_base_id,
    raw_input: input.raw_input,
    created_at: now,
    updated_at: now,
  };

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      await db.collection(COLLECTION).insertOne(doc);
      return doc;
    } catch (err) {
      warnMongoFailed("create", err);
    }
  }

  memoryCampaigns.set(doc.campaign_id, doc);
  return doc;
}

export async function saveCampaignRecord(
  record: DiscoveryCampaignRecord & {
    campaign_name?: string;
    status?: CampaignStatus;
    ad_schedule?: AdScheduleRecommendation;
    knowledge_base_id?: string;
    raw_input?: CampaignDocument["raw_input"];
  }
): Promise<void> {
  const now = new Date().toISOString();
  const existing = await getCampaign(record.campaign_id);

  const doc: CampaignDocument = {
    campaign_id: record.campaign_id,
    campaign_name:
      record.campaign_name ??
      existing?.campaign_name ??
      record.context.entity_name ??
      "Untitled Campaign",
    status: record.status ?? "completed",
    context: record.context,
    config: record.config,
    results: record.results,
    queries_used: record.queries_used,
    ad_schedule: record.ad_schedule ?? existing?.ad_schedule,
    knowledge_base_id: record.knowledge_base_id ?? existing?.knowledge_base_id,
    raw_input: record.raw_input ?? existing?.raw_input,
    created_at: existing?.created_at ?? record.created_at ?? now,
    updated_at: now,
  };

  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      await db.collection(COLLECTION).updateOne(
        { campaign_id: record.campaign_id },
        { $set: doc },
        { upsert: true }
      );
      return;
    } catch (err) {
      warnMongoFailed("save", err);
    }
  }

  memoryCampaigns.set(record.campaign_id, doc);
}

export async function updateCampaignStatus(
  campaignId: string,
  status: CampaignStatus
): Promise<void> {
  const patch = { status, updated_at: new Date().toISOString() };
  if (isMongoConfigured()) {
    try {
      const db = await getDb();
      await db.collection(COLLECTION).updateOne({ campaign_id: campaignId }, { $set: patch });
      return;
    } catch (err) {
      warnMongoFailed("update status", err);
    }
  }

  const existing = memoryCampaigns.get(campaignId);
  if (existing) memoryCampaigns.set(campaignId, { ...existing, ...patch });
}
