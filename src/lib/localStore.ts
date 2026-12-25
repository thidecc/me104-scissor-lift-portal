import fs from "fs";
import path from "path";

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
  download_url?: string;
}

interface LocalDb {
  submissions: Record<string, SubmissionRecord>;
  checklist: Record<string, boolean>;
}

const DATA_DIR = path.join(process.cwd(), ".local-data");
const UPLOADS_DIR = path.join(DATA_DIR, "uploads");
const DB_FILE = path.join(DATA_DIR, "db.json");

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

export function readLocalDb(): LocalDb {
  ensureDirs();
  if (!fs.existsSync(DB_FILE)) {
    return { submissions: {}, checklist: {} };
  }
  try {
    const raw = fs.readFileSync(DB_FILE, "utf-8");
    const parsed = JSON.parse(raw);
    return {
      submissions: parsed.submissions || {},
      checklist: parsed.checklist || {},
    };
  } catch {
    return { submissions: {}, checklist: {} };
  }
}

export function writeLocalDb(db: LocalDb) {
  ensureDirs();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
}

export function getLocalUploadPath(safeFileName: string): string {
  ensureDirs();
  return path.join(UPLOADS_DIR, path.basename(safeFileName));
}
