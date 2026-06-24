import { NextRequest } from "next/server";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { createKnowledgeBaseSchema } from "@/lib/types/knowledge-base";
import {
  createKnowledgeBaseEntry,
  listKnowledgeBaseEntries,
} from "@/lib/db/knowledge-base";

export async function GET() {
  try {
    const entries = await listKnowledgeBaseEntries();
    return apiSuccess({ entries });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input = createKnowledgeBaseSchema.parse(body);
    const entry = await createKnowledgeBaseEntry(input);
    return apiSuccess({ entry });
  } catch (err) {
    return handleApiError(err);
  }
}
