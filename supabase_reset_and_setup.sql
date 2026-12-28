-- ============================================================================
-- FINAL NOTLARIM — SUPABASE SIFIRLAMA & KURULUM SQL SCRİPTİ
-- Bu script eski ME 104 tablolarını/dosyalarını temizler ve Final Notlarım
-- veritabanı ile depolama alanını (Storage Bucket) tek seferde kurar.
--
-- Kullanım: Supabase Dashboard → SQL Editor → New Query → Yapıştır → RUN
-- ============================================================================

-- 1. Eski ME 104 tablolarını ve storage dosyalarını temizle
drop table if exists public.part_submissions cascade;
drop table if exists public.project_checklist cascade;

delete from storage.objects where bucket_id = 'me104-f3d';
delete from storage.buckets where id = 'me104-f3d';

-- 2. Yeni Final Notlarım tablolarını oluştur
create table if not exists public.courses (
  id text primary key,
  name text not null,
  code text default '',
  color text default '#2563eb',
  exam_tag text default 'Final',
  created_at bigint not null,
  updated_at bigint not null
);

create table if not exists public.note_blocks (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  sort_order integer not null default 0,
  type text not null check (type in ('image', 'text', 'drawing', 'page_break')),
  tag text not null default 'genel',
  title text default '',
  image_url text,
  aspect_ratio double precision,
  width_percent integer not null default 100,
  caption text default '',
  content text default '',
  bg_tone text default 'white',
  strokes jsonb not null default '[]'::jsonb,
  annotations jsonb not null default '[]'::jsonb,
  pinned boolean not null default false,
  pin_label text default '',
  canvas_bg text default 'white',
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists idx_note_blocks_course
  on public.note_blocks(course_id, sort_order);

create table if not exists public.course_pdfs (
  id text primary key,
  course_id text not null references public.courses(id) on delete cascade,
  sort_order integer not null default 0,
  name text not null,
  description text default '',
  size_bytes bigint not null default 0,
  page_count integer not null default 1,
  storage_path text not null,
  annotations_by_page jsonb not null default '{}'::jsonb,
  created_at bigint not null,
  updated_at bigint not null
);

create index if not exists idx_course_pdfs_course
  on public.course_pdfs(course_id, sort_order);

-- 3. Kişisel çalışma uygulaması için hızlı erişim (RLS kapalı)
alter table public.courses disable row level security;
alter table public.note_blocks disable row level security;
alter table public.course_pdfs disable row level security;

-- 4. Görseller (SS) ve PDF'ler için Storage Bucket oluştur (50 MB / dosya)
insert into storage.buckets (id, name, public, file_size_limit)
values ('study-assets', 'study-assets', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

-- 5. Storage okuma / yazma / güncelleme / silme izinleri
drop policy if exists "study_assets_read" on storage.objects;
create policy "study_assets_read" on storage.objects
  for select using (bucket_id = 'study-assets');

drop policy if exists "study_assets_insert" on storage.objects;
create policy "study_assets_insert" on storage.objects
  for insert with check (bucket_id = 'study-assets');

drop policy if exists "study_assets_update" on storage.objects;
create policy "study_assets_update" on storage.objects
  for update using (bucket_id = 'study-assets');

drop policy if exists "study_assets_delete" on storage.objects;
create policy "study_assets_delete" on storage.objects
  for delete using (bucket_id = 'study-assets');
