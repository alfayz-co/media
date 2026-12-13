-- جداول المشاريع والدفعات والمصروفات (خاصة بالمالك فقط)
-- الصق الملف كاملاً في Supabase: SQL Editor ثم New query ثم Run (يمكن تشغيله أكثر من مرة)
-- بيانات العملاء لا يقرأها أحد غير حسابك: لا توجد أي صلاحية للزوار (anon).

create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner text not null default '',
  company text not null default '',
  phone text not null default '',
  city text not null default '',
  district text not null default '',
  location text not null default '',          -- رابط خرائط جوجل
  lat double precision,
  lng double precision,
  image text not null default '',              -- مسار الصورة داخل الحاوية الخاصة private
  price numeric not null default 0,
  installments jsonb not null default '[]'::jsonb,  -- [{title, amount, due, paid, paidAt}]
  expenses jsonb not null default '[]'::jsonb,      -- [{id, type, desc, amount, date, receipt}]
  notes text not null default '',
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- إعدادات خاصة: بيانات البنك، قوالب الرسائل والخطابات، أنواع المصروفات
create table if not exists public.app_private (
  id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.projects enable row level security;
alter table public.app_private enable row level security;

drop policy if exists "owner all projects" on public.projects;
create policy "owner all projects" on public.projects for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');

drop policy if exists "owner all private" on public.app_private;
create policy "owner all private" on public.app_private for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');

-- صلاحيات الجداول: المسجّل فقط (بدون anon إطلاقاً)
revoke all on public.projects, public.app_private from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.projects, public.app_private to authenticated;

-- حاوية خاصة لصور المشاريع وإيصالات المصروفات (غير عامة)
insert into storage.buckets (id, name, public, file_size_limit)
values ('private', 'private', false, 10485760)
on conflict (id) do update set public = false;

drop policy if exists "owner private files" on storage.objects;
create policy "owner private files" on storage.objects for all to authenticated
  using (bucket_id = 'private' and (auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com')
  with check (bucket_id = 'private' and (auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');
