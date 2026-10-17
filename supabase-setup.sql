-- Jalankan di Supabase Dashboard > SQL Editor > New query.
-- Tabel ini menyimpan seluruh data kelas sebagai satu dokumen JSON.
create table if not exists public.class_data (
  id text primary key check (id = 'main'),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

-- Jangan membuka tabel ke publik. Backend Vercel menggunakan service role key
-- hanya dari Environment Variables server-side, sehingga dapat melewati RLS.
alter table public.class_data enable row level security;
revoke all on table public.class_data from anon, authenticated;
grant all on table public.class_data to service_role;

-- Bucket publik agar foto dan audio dapat diputar/dilihat lewat URL.
-- Upload/hapus dilakukan oleh backend menggunakan service role key.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'class-assets', 'class-assets', true, 15728640,
  array['image/jpeg','image/png','image/gif','image/webp','audio/mpeg','audio/ogg','audio/wav','audio/mp4','audio/aac','audio/x-wav']
)
on conflict (id) do update set public = true, file_size_limit = 15728640,
  allowed_mime_types = excluded.allowed_mime_types;
