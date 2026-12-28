import { NextResponse, type NextRequest } from "next/server";
import { hasPartyAccess } from "@/app/lib/party-access";
import { listGuests } from "@/app/lib/party-guests";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    if (!hasPartyAccess(req)) {
      return NextResponse.json({ error: "locked" }, { status: 401 });
    }
    return NextResponse.json(
      { guests: await listGuests() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    console.error("party guests load failed", err);
    return NextResponse.json({ error: "could not load guests" }, { status: 500 });
  }
}
