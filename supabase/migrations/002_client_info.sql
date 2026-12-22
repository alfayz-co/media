-- بيانات العملاء الخاصة (الجوال، الإيميل، المدينة، الملاحظات): خاصة بالمالك فقط
-- الشعار والاسم بس هما اللي بيظهروا في الموقع (من site_settings)، والجدول ده مايوصلوش أي زائر.
-- الصق الملف كاملاً في Supabase: SQL Editor ثم New query ثم Run (يمكن تشغيله أكثر من مرة)

create table if not exists public.client_info (
  id text primary key check (length(id) between 8 and 60),
  name text not null default '',
  phone text not null default '',
  email text not null default '',
  city text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.client_info enable row level security;

drop policy if exists "owner all client_info" on public.client_info;
create policy "owner all client_info" on public.client_info for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');

-- بدون أي صلاحية للزوار (anon)
revoke all on public.client_info from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.client_info to authenticated;

-- تحديث كاش Supabase عشان الجدول يبان فوراً
notify pgrst, 'reload schema';
