-- ============================================================================
-- ME 104 SCISSOR LIFT PORTAL — SUPABASE KURULUM SQL SCRİPTİ
-- Supabase Dashboard > SQL Editor > New Query içine yapıştırıp RUN'a basın!
-- ============================================================================

-- 1. Parça yükleme & durum tablosu (Gelecek kontrol/onay mekanizması sütunları hazır!)
create table if not exists public.part_submissions (
  part_code text primary key,
  file_name text not null,
  storage_path text not null,
  file_size bigint not null default 0,
  uploaded_by text not null,
  notes text default '',
  review_status text not null default 'uploaded', -- ileride: 'uploaded' | 'approved' | 'revision'
  review_comment text default '',
  updated_at timestamptz not null default now()
);

-- 2. ME 104 Teslim Checklist ortak durum tablosu
create table if not exists public.project_checklist (
  item_id text primary key,
  checked boolean not null default false,
  updated_by text default '',
  updated_at timestamptz not null default now()
);

-- 3. RLS kapat (4 kişilik özel okul projesi portalı — şifresiz hızlı erişim)
-- (İsterseniz sonradan auth ekleyebilirsiniz)
alter table public.part_submissions disable row level security;
alter table public.project_checklist disable row level security;

-- 4. .f3d dosyaları için Storage Bucket oluştur (Public download + serbest upload)
insert into storage.buckets (id, name, public, file_size_limit)
values ('me104-f3d', 'me104-f3d', true, 52428800) -- parça başı max 50 MB
on conflict (id) do nothing;

-- 5. Storage bucket okuma/yazma/silme izinleri
drop policy if exists "me104_public_read" on storage.objects;
create policy "me104_public_read" on storage.objects
  for select using (bucket_id = 'me104-f3d');

drop policy if exists "me104_public_insert" on storage.objects;
create policy "me104_public_insert" on storage.objects
  for insert with check (bucket_id = 'me104-f3d');

drop policy if exists "me104_public_update" on storage.objects;
create policy "me104_public_update" on storage.objects
  for update using (bucket_id = 'me104-f3d');

drop policy if exists "me104_public_delete" on storage.objects;
create policy "me104_public_delete" on storage.objects
  for delete using (bucket_id = 'me104-f3d');
