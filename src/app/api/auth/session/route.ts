import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_VALUE } from "@/lib/auth/constants";

export async function GET() {
  const cookieStore = await cookies();
  const authenticated = cookieStore.get(SESSION_COOKIE)?.value === SESSION_VALUE;
  return NextResponse.json({ authenticated });
}
