-- المحادثة المباشرة + إحصاءات الزوار + بوابة العملاء
-- الصق الملف كاملاً في Supabase: SQL Editor ثم New query ثم Run (يمكن تشغيله أكثر من مرة).
-- لا يملك الزوار أي صلاحية قراءة على الجداول؛ الدخول لها عبر دوال محددة فقط. القراءة الكاملة لحسابك أنت فقط.

create extension if not exists pgcrypto;

-- ===================== 1) إحصاءات الزوار =====================
create table if not exists public.visits (
  sid text primary key,
  vid text not null default '',
  first_seen timestamptz not null default now(),
  last_seen timestamptz not null default now(),
  path text not null default '',
  country text not null default '',
  city text not null default '',
  region text not null default '',
  device text not null default '',
  ref text not null default '',
  hits int not null default 1
);
alter table public.visits enable row level security;
drop policy if exists "owner all visits" on public.visits;
create policy "owner all visits" on public.visits for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');
revoke all on public.visits from anon;
grant select, delete on public.visits to authenticated;

create or replace function public.track(p_sid text, p_vid text, p_path text, p_country text, p_city text, p_region text, p_device text, p_ref text)
returns void language plpgsql security definer set search_path = public as $$
begin
  if p_sid is null or length(p_sid) < 8 or length(p_sid) > 40 then return; end if;
  insert into visits (sid, vid, path, country, city, region, device, ref)
  values (p_sid, left(coalesce(p_vid,''),40), left(coalesce(p_path,''),120), left(coalesce(p_country,''),60), left(coalesce(p_city,''),80), left(coalesce(p_region,''),80), left(coalesce(p_device,''),20), left(coalesce(p_ref,''),120))
  on conflict (sid) do update set
    last_seen = now(), path = excluded.path, hits = visits.hits + 1,
    country = case when excluded.country <> '' then excluded.country else visits.country end,
    city = case when excluded.city <> '' then excluded.city else visits.city end,
    region = case when excluded.region <> '' then excluded.region else visits.region end;
end $$;
revoke all on function public.track(text,text,text,text,text,text,text,text) from public;
grant execute on function public.track(text,text,text,text,text,text,text,text) to anon, authenticated;

-- ===================== 2) المحادثة المباشرة =====================
create table if not exists public.chat_threads (
  id text primary key,
  secret text not null,
  name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  last_msg text not null default '',
  unread int not null default 0
);
create table if not exists public.chat_msgs (
  id bigint generated always as identity primary key,
  thread_id text not null references public.chat_threads(id) on delete cascade,
  sender text not null check (sender in ('v','o')),
  body text not null check (length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index if not exists chat_msgs_thread_idx on public.chat_msgs (thread_id, id);
alter table public.chat_threads enable row level security;
alter table public.chat_msgs enable row level security;
drop policy if exists "owner all threads" on public.chat_threads;
create policy "owner all threads" on public.chat_threads for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com') with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');
drop policy if exists "owner all msgs" on public.chat_msgs;
create policy "owner all msgs" on public.chat_msgs for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com') with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');
revoke all on public.chat_threads from anon; revoke all on public.chat_msgs from anon;
grant select, insert, update, delete on public.chat_threads to authenticated;
grant select, insert, update, delete on public.chat_msgs to authenticated;

-- إرسال رسالة من الزائر (ينشئ المحادثة عند أول رسالة)
create or replace function public.chat_send(p_tid text, p_secret text, p_name text, p_phone text, p_body text)
returns bigint language plpgsql security definer set search_path = public as $$
declare t chat_threads; mid bigint; b text := left(btrim(coalesce(p_body,'')), 1000);
begin
  if b = '' or p_tid is null or length(p_tid) < 12 or length(p_tid) > 40 or p_secret is null or length(p_secret) < 12 or length(p_secret) > 60 then raise exception 'bad'; end if;
  select * into t from chat_threads where id = p_tid;
  if not found then
    insert into chat_threads (id, secret, name, phone) values (p_tid, p_secret, left(coalesce(p_name,''),60), left(coalesce(p_phone,''),20)) returning * into t;
  elsif t.secret <> p_secret then raise exception 'denied';
  end if;
  if (select count(*) from chat_msgs where thread_id = p_tid and sender = 'v' and created_at > now() - interval '1 minute') >= 8 then raise exception 'slow'; end if;
  insert into chat_msgs (thread_id, sender, body) values (p_tid, 'v', b) returning id into mid;
  update chat_threads set last_at = now(), last_msg = left(b, 120), unread = unread + 1,
    name = case when name = '' then left(coalesce(p_name,''),60) else name end,
    phone = case when phone = '' then left(coalesce(p_phone,''),20) else phone end where id = p_tid;
  return mid;
end $$;
create or replace function public.chat_poll(p_tid text, p_secret text, p_after bigint)
returns table (id bigint, sender text, body text, created_at timestamptz) language sql security definer set search_path = public as $$
  select m.id, m.sender, m.body, m.created_at from chat_msgs m join chat_threads t on t.id = m.thread_id
  where t.id = p_tid and t.secret = p_secret and m.id > coalesce(p_after, 0) order by m.id limit 200;
$$;
revoke all on function public.chat_send(text,text,text,text,text) from public;
revoke all on function public.chat_poll(text,text,bigint) from public;
grant execute on function public.chat_send(text,text,text,text,text) to anon, authenticated;
grant execute on function public.chat_poll(text,text,bigint) to anon, authenticated;

-- ===================== 3) بوابة العملاء =====================
alter table public.projects add column if not exists client_code text;
alter table public.projects add column if not exists client_uid uuid;
alter table public.projects add column if not exists progress int not null default 0;
alter table public.projects add column if not exists stage text not null default '';
alter table public.projects add column if not exists drive_url text not null default '';

-- ربط حساب العميل بمشروعه بالكود السري الذي ترسله له
create or replace function public.claim_project(p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if auth.uid() is null or p_code is null or length(btrim(p_code)) < 6 then return false; end if;
  update projects set client_uid = auth.uid()
   where upper(client_code) = upper(btrim(p_code)) and client_code is not null and client_code <> '' and (client_uid is null or client_uid = auth.uid());
  get diagnostics n = row_count;
  return n > 0;
end $$;

-- مشاريع العميل: حقول آمنة فقط (بدون المصروفات والملاحظات الداخلية ورقم الجوال)
create or replace function public.my_projects()
returns jsonb language sql security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', id, 'name', name, 'owner', owner, 'city', city, 'district', district, 'price', price,
    'progress', progress, 'stage', stage, 'drive_url', drive_url,
    'installments', (select coalesce(jsonb_agg(jsonb_build_object('title', i->>'title', 'amount', i->'amount', 'due', i->>'due', 'paid', coalesce((i->>'paid')::boolean,false), 'paidAt', i->>'paidAt')), '[]'::jsonb) from jsonb_array_elements(installments) i)
  ) order by created_at desc), '[]'::jsonb)
  from projects where client_uid = auth.uid();
$$;
revoke all on function public.claim_project(text) from public;
revoke all on function public.my_projects() from public;
grant execute on function public.claim_project(text) to authenticated;
grant execute on function public.my_projects() to authenticated;
