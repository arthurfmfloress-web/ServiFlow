import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";

/**
 * Logout by fixed URL (POST /api/logout).
 * A fixed route keeps working even when the browser has an older page open
 * from a previous deployment, unlike hashed Server Action IDs.
 */
export async function POST(request: Request) {
  await destroySession();
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
