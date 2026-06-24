import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function apiSuccess<T>(data: T, status = 200) {
  return NextResponse.json(data, { status });
}

export function apiError(
  error: string,
  code: string,
  status = 400,
  details?: unknown
) {
  return NextResponse.json({ error, code, details }, { status });
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    return apiError("Validation failed", "VALIDATION_ERROR", 400, err.issues);
  }

  if (err instanceof Error) {
    if (err.message.includes("OPENAI_API_KEY")) {
      return apiError(err.message, "MISSING_OPENAI_KEY", 500);
    }
    if (err.message.includes("YOUTUBE_API_KEY")) {
      return apiError(err.message, "MISSING_YOUTUBE_KEY", 500);
    }
    return apiError(err.message, "INTERNAL_ERROR", 500);
  }

  return apiError("An unexpected error occurred", "UNKNOWN_ERROR", 500);
}
