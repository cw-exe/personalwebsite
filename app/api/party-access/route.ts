import { NextResponse } from "next/server";
import { grantPartyAccess, isPartyPassword } from "@/app/lib/party-access";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const password = typeof body?.password === "string" ? body.password : "";
  try {
    if (!isPartyPassword(password)) {
      return NextResponse.json({ error: "wrong password" }, { status: 401 });
    }
    const res = NextResponse.json({ ok: true });
    grantPartyAccess(res);
    return res;
  } catch (err) {
    console.error("party access failed", err);
    return NextResponse.json({ error: "could not check password" }, { status: 500 });
  }
}
