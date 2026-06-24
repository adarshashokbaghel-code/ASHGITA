import type { DiscoveryCampaignRecord } from "@/lib/pipeline/types";
import type { AdScheduleRecommendation } from "@/lib/types/context";
import { getCampaign, saveCampaignRecord, type CampaignStatus } from "@/lib/db/campaigns";
import { isMongoConfigured } from "@/lib/db/mongo";

const memoryDiscovery = new Map<string, DiscoveryCampaignRecord>();

export async function saveDiscoveryCampaign(
  record: DiscoveryCampaignRecord & {
    campaign_name?: string;
    ad_schedule?: AdScheduleRecommendation;
    knowledge_base_id?: string;
    raw_input?: { raw_text?: string; website_url?: string; input_type?: string };
    status?: CampaignStatus;
  }
): Promise<void> {
  if (isMongoConfigured()) {
    try {
      await saveCampaignRecord({ ...record, status: record.status ?? "completed" });
      return;
    } catch (err) {
      console.warn("[ASHGITA] MongoDB save failed, using memory:", err);
    }
  }

  if (process.env.DATABASE_URL) {
    try {
      const { getDb } = await import("@/lib/db");
      const database = getDb();
      const { campaigns } = await import("@/lib/db/schema");
      const { eq } = await import("drizzle-orm");

      const existing = await database
        .select()
        .from(campaigns)
        .where(eq(campaigns.id, record.campaign_id))
        .limit(1);

      const payload = {
        campaign_name: record.campaign_name,
        context: record.context,
        config: record.config,
        results: record.results,
        queries_used: record.queries_used,
        created_at: record.created_at,
        ad_schedule: record.ad_schedule,
        knowledge_base_id: record.knowledge_base_id,
        raw_input: record.raw_input,
      };

      if (existing.length > 0) {
        await database
          .update(campaigns)
          .set({ result: payload, status: "completed" })
          .where(eq(campaigns.id, record.campaign_id));
      } else {
        await database.insert(campaigns).values({
          id: record.campaign_id,
          input: { type: "discovery", config: record.config, name: record.campaign_name },
          result: payload,
          status: "completed",
        });
      }
      return;
    } catch (err) {
      console.warn("[ASHGITA] Postgres save failed, using memory:", err);
    }
  }

  memoryDiscovery.set(record.campaign_id, record);
}

export async function getDiscoveryCampaign(
  campaignId: string
): Promise<(DiscoveryCampaignRecord & { campaign_name?: string }) | null> {
  if (isMongoConfigured()) {
    try {
      const doc = await getCampaign(campaignId);
      if (!doc) return null;
      return {
        campaign_id: doc.campaign_id,
        campaign_name: doc.campaign_name,
        context: doc.context,
        config: doc.config,
        results: doc.results,
        queries_used: doc.queries_used,
        created_at: doc.created_at,
      };
    } catch {
      // fall through
    }
  }

  if (process.env.DATABASE_URL) {
    try {
      const { getDb } = await import("@/lib/db");
      const database = getDb();
      const { campaigns } = await import("@/lib/db/schema");
      const { eq } = await import("drizzle-orm");

      const rows = await database
        .select()
        .from(campaigns)
        .where(eq(campaigns.id, campaignId))
        .limit(1);

      const row = rows[0];
      if (!row?.result) return null;

      const result = row.result as Record<string, unknown>;
      if (!result.results) return null;

      return {
        campaign_id: campaignId,
        campaign_name: result.campaign_name as string | undefined,
        context: result.context as DiscoveryCampaignRecord["context"],
        config: result.config as DiscoveryCampaignRecord["config"],
        results: result.results as DiscoveryCampaignRecord["results"],
        queries_used: (result.queries_used as string[]) ?? [],
        created_at: (result.created_at as string) ?? new Date().toISOString(),
      };
    } catch {
      // fall through
    }
  }

  return memoryDiscovery.get(campaignId) ?? null;
}
