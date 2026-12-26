import fs from "fs";
import { NextRequest, NextResponse } from "next/server";
import { getLocalUploadPath, readLocalDb } from "@/lib/localStore";
import { getPartByCode } from "@/data/parts";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code } = await context.params;
  const db = readLocalDb();
  const rec = db.submissions[code];
  if (!rec) {
    return NextResponse.json({ error: "Yükleme bulunamadı" }, { status: 404 });
  }
  const filePath = getLocalUploadPath(rec.storage_path);
  if (!fs.existsSync(filePath)) {
    return NextResponse.json({ error: "Dosya diskte bulunamadı" }, { status: 404 });
  }
  const buf = fs.readFileSync(filePath);
  const downloadName = getPartByCode(code)?.f3dFileName || rec.file_name;
  return new NextResponse(buf, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${downloadName}"`,
    },
  });
}
