import { NextResponse } from "next/server";
import { readLocalDb } from "@/lib/localStore";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = readLocalDb();
  const submissions: Record<string, unknown> = {};
  for (const [code, rec] of Object.entries(db.submissions)) {
    submissions[code] = {
      ...rec,
      download_url: `/api/download/${encodeURIComponent(code)}`,
    };
  }
  return NextResponse.json({
    mode: "local",
    submissions,
    checklist: db.checklist,
  });
}
