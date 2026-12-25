import { NextRequest, NextResponse } from "next/server";
import { readLocalDb, writeLocalDb } from "@/lib/localStore";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const itemId = String(body.itemId || "");
  const checked = Boolean(body.checked);
  if (!itemId) {
    return NextResponse.json({ error: "Geçersiz itemId" }, { status: 400 });
  }
  const db = readLocalDb();
  db.checklist[itemId] = checked;
  writeLocalDb(db);
  return NextResponse.json({ ok: true });
}
