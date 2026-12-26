import { getSupabaseClient, isSupabaseConfigured, STORAGE_BUCKET } from "./supabase";
import { getPartByCode } from "@/data/parts";

export interface SubmissionRecord {
  part_code: string;
  file_name: string;
  storage_path: string;
  file_size: number;
  uploaded_by: string;
  notes: string;
  review_status: "uploaded" | "approved" | "revision";
  review_comment: string;
  updated_at: string;
  download_url: string;
  raw_url?: string;
}

export interface PortalState {
  mode: "supabase" | "local";
  submissions: Record<string, SubmissionRecord>;
  checklist: Record<string, boolean>;
}

export async function fetchPortalState(): Promise<PortalState> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const [subRes, chkRes] = await Promise.all([
      sb.from("part_submissions").select("*"),
      sb.from("project_checklist").select("*"),
    ]);
    const submissions: Record<string, SubmissionRecord> = {};
    for (const row of subRes.data || []) {
      const standardFileName =
        getPartByCode(row.part_code)?.f3dFileName || row.file_name;
      const { data: pubDownload } = sb.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(row.storage_path, { download: standardFileName });
      const { data: pubRaw } = sb.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(row.storage_path);
      submissions[row.part_code] = {
        ...row,
        file_name: standardFileName,
        download_url: pubDownload.publicUrl,
        raw_url: pubRaw.publicUrl,
      };
    }
    const checklist: Record<string, boolean> = {};
    for (const row of chkRes.data || []) {
      checklist[row.item_id] = Boolean(row.checked);
    }
    return { mode: "supabase", submissions, checklist };
  }

  const res = await fetch("/api/submissions", { cache: "no-store" });
  if (!res.ok) throw new Error("Veriler alınamadı");
  return res.json();
}

export async function uploadPartFile(params: {
  partCode: string;
  file: File;
  uploadedBy: string;
  notes: string;
  expectedFileName: string;
}): Promise<SubmissionRecord> {
  const { partCode, file, uploadedBy, notes, expectedFileName } = params;
  const finalFileName = file.name.toLowerCase().endsWith(".f3d")
    ? file.name
    : expectedFileName;

  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const storagePath = `${partCode}/${finalFileName}`;
    const { error: upErr } = await sb.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file, { upsert: true, contentType: "application/octet-stream" });
    if (upErr) throw new Error("Supabase yükleme hatası: " + upErr.message);

    const record = {
      part_code: partCode,
      file_name: finalFileName,
      storage_path: storagePath,
      file_size: file.size,
      uploaded_by: uploadedBy,
      notes: notes || "",
      review_status: "uploaded" as const,
      review_comment: "",
      updated_at: new Date().toISOString(),
    };

    const { error: dbErr } = await sb
      .from("part_submissions")
      .upsert(record, { onConflict: "part_code" });
    if (dbErr) throw new Error("Veritabanı kayıt hatası: " + dbErr.message);

    const { data: pubDownload } = sb.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath, { download: finalFileName });
    const { data: pubRaw } = sb.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(storagePath);
    return {
      ...record,
      download_url: pubDownload.publicUrl,
      raw_url: pubRaw.publicUrl,
    };
  }

  const fd = new FormData();
  fd.append("partCode", partCode);
  fd.append("uploadedBy", uploadedBy);
  fd.append("notes", notes || "");
  fd.append("file", file, finalFileName);

  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Yükleme başarısız");
  return data.submission;
}

export async function deletePartSubmission(partCode: string, storagePath?: string): Promise<void> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    if (storagePath) {
      await sb.storage.from(STORAGE_BUCKET).remove([storagePath]);
    }
    const { error } = await sb.from("part_submissions").delete().eq("part_code", partCode);
    if (error) throw new Error("Silme hatası: " + error.message);
    return;
  }

  const res = await fetch(`/api/upload?partCode=${encodeURIComponent(partCode)}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const d = await res.json().catch(() => ({}));
    throw new Error(d.error || "Silinemedi");
  }
}

export async function toggleChecklistItem(itemId: string, checked: boolean): Promise<void> {
  if (isSupabaseConfigured) {
    const sb = getSupabaseClient()!;
    const { error } = await sb
      .from("project_checklist")
      .upsert(
        { item_id: itemId, checked, updated_at: new Date().toISOString() },
        { onConflict: "item_id" }
      );
    if (error) throw new Error(error.message);
    return;
  }

  const res = await fetch("/api/checklist", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ itemId, checked }),
  });
  if (!res.ok) throw new Error("Checklist güncellenemedi");
}
