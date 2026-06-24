import { NextRequest } from "next/server";
import { z } from "zod";
import { apiSuccess, handleApiError } from "@/lib/api/response";
import { createKnowledgeBaseSchema } from "@/lib/types/knowledge-base";
import {
  deleteKnowledgeBaseEntry,
  getKnowledgeBaseEntry,
  updateKnowledgeBaseEntry,
} from "@/lib/db/knowledge-base";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const entry = await getKnowledgeBaseEntry(id);
    if (!entry) {
      return handleApiError(new Error("Knowledge base entry not found"));
    }
    return apiSuccess({ entry });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchSchema = createKnowledgeBaseSchema.partial();

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const patch = patchSchema.parse(body);
    const entry = await updateKnowledgeBaseEntry(id, patch);
    if (!entry) {
      return handleApiError(new Error("Knowledge base entry not found"));
    }
    return apiSuccess({ entry });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const deleted = await deleteKnowledgeBaseEntry(id);
    if (!deleted) {
      return handleApiError(new Error("Knowledge base entry not found"));
    }
    return apiSuccess({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
