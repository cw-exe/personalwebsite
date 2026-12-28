import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextRequest, NextResponse } from "next/server";

/* The shared word guests get with their invite. It opens the invitation letter
   and the party world. Set it as PARTY_PASSWORD in .env.local and on the host,
   never in the code: this repo is public. Changing it signs everyone out. */
function partyPassword(): string {
  const word = process.env.PARTY_PASSWORD?.trim().toLowerCase();
  if (!word) throw new Error("PARTY_PASSWORD missing");
  return word;
}

const COOKIE = "chinwei_party";

function sign(value: string): Buffer {
  const secret = process.env.ADMIN_SESSION_SECRET;
  if (!secret) throw new Error("ADMIN_SESSION_SECRET missing");
  return createHmac("sha256", secret).update(value).digest();
}
/* The prefix keeps this token from ever being valid as an admin session. */
const token = () => sign(`party-access:${partyPassword()}`).toString("hex");

export function isPartyPassword(attempt: string): boolean {
  return timingSafeEqual(sign(attempt.trim().toLowerCase()), sign(partyPassword()));
}

export function hasPartyAccess(req: NextRequest): boolean {
  const given = req.cookies.get(COOKIE)?.value;
  return !!given && timingSafeEqual(sign(given), sign(token()));
}

export function grantPartyAccess(res: NextResponse) {
  res.cookies.set(COOKIE, token(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });
}
