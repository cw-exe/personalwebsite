import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "./supabase-server";

/* Public shape of a guest in /21stbirthdayparty. Emails and invite codes
   must never be added here: anyone with the shared party password can read this list. */
export type PartyGuest = { id: string; name: string };

export type RsvpRow = { id: string; name: string; email: string | null };

const emailKey = (r: RsvpRow) => r.email?.trim().toLowerCase() || r.id;
const publicId = (rowId: string) =>
  createHash("sha256").update(rowId).digest("hex").slice(0, 16);

/* One character per email, in join order. Someone who RSVPs twice keeps their
   first id (so the same character) but shows the name they typed last. */
export function toGuests(rows: RsvpRow[]): Map<string, PartyGuest> {
  const guests = new Map<string, PartyGuest>();
  for (const r of rows) {
    const key = emailKey(r);
    const name = r.name.replace(/\s+/g, " ").trim();
    const seen = guests.get(key);
    if (seen) seen.name = name;
    else guests.set(key, { id: publicId(r.id), name });
  }
  return guests;
}

async function loadGuestMap() {
  const { data, error } = await getSupabaseAdmin()
    .from("rsvps")
    .select("id, name, email")
    .order("submitted_at", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw error;
  return toGuests((data ?? []) as RsvpRow[]);
}

export async function listGuests(): Promise<PartyGuest[]> {
  return [...(await loadGuestMap()).values()];
}

export async function findGuestByEmail(email: string): Promise<PartyGuest | null> {
  return (await loadGuestMap()).get(email.trim().toLowerCase()) ?? null;
}
