import { v4 as uuidv4 } from "uuid";
import type { CreateKnowledgeBaseInput, KnowledgeBaseEntry } from "@/lib/types/knowledge-base";
import { getDb, isMongoConfigured } from "@/lib/db/mongo";

const COLLECTION = "knowledge_base";
const memoryKb = new Map<string, KnowledgeBaseEntry>();

function normalizeEntry(doc: KnowledgeBaseEntry): KnowledgeBaseEntry {
  return {
    ...doc,
    youtube_search_queries: doc.youtube_search_queries ?? [],
  };
}

export async function listKnowledgeBaseEntries(): Promise<KnowledgeBaseEntry[]> {
  if (isMongoConfigured()) {
    const db = await getDb();
    const docs = await db
      .collection<KnowledgeBaseEntry>(COLLECTION)
      .find({})
      .sort({ updated_at: -1 })
      .toArray();
    return docs.map(normalizeEntry);
  }
  return [...memoryKb.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
}

export async function getKnowledgeBaseEntry(kbId: string): Promise<KnowledgeBaseEntry | null> {
  if (isMongoConfigured()) {
    const db = await getDb();
    const doc = await db.collection<KnowledgeBaseEntry>(COLLECTION).findOne({ kb_id: kbId });
    return doc ? normalizeEntry(doc) : null;
  }
  return memoryKb.get(kbId) ?? null;
}

export async function createKnowledgeBaseEntry(
  input: CreateKnowledgeBaseInput
): Promise<KnowledgeBaseEntry> {
  const now = new Date().toISOString();
  const entry: KnowledgeBaseEntry = {
    kb_id: uuidv4(),
    name: input.name,
    description: input.description,
    entity_name: input.context.entity_name,
    context: input.context,
    ad_schedule: input.ad_schedule,
    raw_input: input.raw_input,
    youtube_search_queries:
      input.youtube_search_queries ??
      (Array.isArray(input.context.youtube_search_queries)
        ? input.context.youtube_search_queries
        : []),
    created_at: now,
    updated_at: now,
  };

  if (isMongoConfigured()) {
    const db = await getDb();
    await db.collection(COLLECTION).insertOne(entry);
  } else {
    memoryKb.set(entry.kb_id, entry);
  }

  return entry;
}

export async function updateKnowledgeBaseEntry(
  kbId: string,
  patch: Partial<CreateKnowledgeBaseInput>
): Promise<KnowledgeBaseEntry | null> {
  const existing = await getKnowledgeBaseEntry(kbId);
  if (!existing) return null;

  const updated: KnowledgeBaseEntry = {
    ...existing,
    ...patch,
    name: patch.name ?? existing.name,
    description: patch.description ?? existing.description,
    context: patch.context ?? existing.context,
    entity_name: patch.context?.entity_name ?? existing.entity_name,
    ad_schedule: patch.ad_schedule ?? existing.ad_schedule,
    raw_input: patch.raw_input ?? existing.raw_input,
    youtube_search_queries: patch.youtube_search_queries ?? existing.youtube_search_queries,
    updated_at: new Date().toISOString(),
  };

  if (isMongoConfigured()) {
    const db = await getDb();
    await db.collection(COLLECTION).updateOne({ kb_id: kbId }, { $set: updated });
  } else {
    memoryKb.set(kbId, updated);
  }

  return updated;
}

export async function deleteKnowledgeBaseEntry(kbId: string): Promise<boolean> {
  if (isMongoConfigured()) {
    const db = await getDb();
    const result = await db.collection(COLLECTION).deleteOne({ kb_id: kbId });
    return result.deletedCount > 0;
  }
  return memoryKb.delete(kbId);
}
