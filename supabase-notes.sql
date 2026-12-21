-- نوتة التذكير في «مشاريعي» (خاصة بالمالك فقط، مثل جدول المشاريع)
-- الصق الملف كاملاً في Supabase: SQL Editor ثم New query ثم Run (يمكن تشغيله أكثر من مرة)

create extension if not exists pgcrypto;

create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  body text not null default '',
  kind text not null default 'new',            -- project = تابع لمشروع، new = شغل جديد
  project_id uuid references public.projects(id) on delete set null,
  due date,                                     -- تاريخ التذكير (اختياري)
  done boolean not null default false,
  done_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reminders enable row level security;

drop policy if exists "owner all reminders" on public.reminders;
create policy "owner all reminders" on public.reminders for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');

-- بدون أي صلاحية للزوار (anon)
revoke all on public.reminders from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.reminders to authenticated;

-- تحديث كاش Supabase عشان الجدول يبان فوراً
notify pgrst, 'reload schema';
