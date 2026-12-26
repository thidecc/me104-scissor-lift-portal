import { NextResponse } from "next/server";
import { readLocalDb } from "@/lib/localStore";
import { getPartByCode } from "@/data/parts";

export const dynamic = "force-dynamic";

export async function GET() {
  const db = readLocalDb();
  const submissions: Record<string, unknown> = {};
  for (const [code, rec] of Object.entries(db.submissions)) {
    const standardFileName = getPartByCode(code)?.f3dFileName || rec.file_name;
    submissions[code] = {
      ...rec,
      file_name: standardFileName,
      download_url: `/api/download/${encodeURIComponent(code)}`,
      raw_url: `/api/download/${encodeURIComponent(code)}`,
    };
  }
  return NextResponse.json({
    mode: "local",
    submissions,
    checklist: db.checklist,
  });
}
