import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthCredentials } from "@/lib/auth/credentials";
import { SESSION_COOKIE, SESSION_VALUE } from "@/lib/auth/constants";

const inputSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { email, password } = inputSchema.parse(body);
  const creds = getAuthCredentials();

  if (email !== creds.email || password !== creds.password) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, SESSION_VALUE, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return response;
}
