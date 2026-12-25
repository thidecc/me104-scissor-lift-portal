import fs from "fs";
import { NextRequest, NextResponse } from "next/server";
import { getLocalUploadPath, readLocalDb, writeLocalDb } from "@/lib/localStore";
import { getPartByCode } from "@/data/parts";

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const partCode = String(form.get("partCode") || "").trim();
    const uploadedBy = String(form.get("uploadedBy") || "").trim();
    const notes = String(form.get("notes") || "").trim();
    const file = form.get("file");

    const part = getPartByCode(partCode);
    if (!part) {
      return NextResponse.json({ error: "Geçersiz parça kodu" }, { status: 400 });
    }
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Dosya bulunamadı" }, { status: 400 });
    }

    const safeName = `${part.code}__${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const fullPath = getLocalUploadPath(safeName);
    const buffer = Buffer.from(await file.arrayBuffer());
    fs.writeFileSync(fullPath, buffer);

    const db = readLocalDb();
    // Remove older file if filename changed
    const prev = db.submissions[part.code];
    if (prev && prev.storage_path !== safeName) {
      const oldPath = getLocalUploadPath(prev.storage_path);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const record = {
      part_code: part.code,
      file_name: file.name,
      storage_path: safeName,
      file_size: buffer.length,
      uploaded_by: uploadedBy || part.assignee,
      notes,
      review_status: "uploaded" as const,
      review_comment: "",
      updated_at: new Date().toISOString(),
    };
    db.submissions[part.code] = record;
    writeLocalDb(db);

    return NextResponse.json({
      submission: {
        ...record,
        download_url: `/api/download/${encodeURIComponent(part.code)}`,
      },
    });
  } catch (err) {
    console.error("Upload error:", err);
    return NextResponse.json({ error: "Dosya kaydedilemedi" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const partCode = req.nextUrl.searchParams.get("partCode") || "";
  const db = readLocalDb();
  const prev = db.submissions[partCode];
  if (prev) {
    const p = getLocalUploadPath(prev.storage_path);
    if (fs.existsSync(p)) fs.unlinkSync(p);
    delete db.submissions[partCode];
    writeLocalDb(db);
  }
  return NextResponse.json({ ok: true });
}
