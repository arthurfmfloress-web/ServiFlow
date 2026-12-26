import { NextResponse } from "next/server";
import { findReferrerByCode, normalizeReferralCode, recordReferralClick } from "@/lib/referrals";

const REF_COOKIE = "sf_ref";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const clean = normalizeReferralCode(decodeURIComponent(code));
  const origin = new URL(request.url).origin;
  const referrer = clean ? await findReferrerByCode(clean) : null;

  if (!referrer) {
    return NextResponse.redirect(new URL("/cadastro", origin));
  }

  await recordReferralClick(referrer.id, clean).catch(() => undefined);

  const response = NextResponse.redirect(new URL(`/cadastro?ref=${clean}`, origin));
  response.cookies.set(REF_COOKIE, clean, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return response;
}
