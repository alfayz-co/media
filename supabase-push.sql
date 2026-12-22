-- إشعارات المحادثة المباشرة والتطبيق مقفول (Web Push)
-- 1) push_subs: أجهزتك اللي سمحت فيها بالإشعارات (خاص بحسابك فقط)
-- 2) أول ما زائر يبعت رسالة، قاعدة البيانات تنادي دالة chat-push في Supabase (عن طريق pg_net المجانية) والدالة تبعت الإشعار
-- يمكن تشغيله أكثر من مرة. رابط الدالة والمفتاح السري بيتحطوا تلقائياً من GitHub Actions (خطوة «Supabase tables»).

create table if not exists public.push_subs (
  endpoint text primary key check (endpoint like 'https://%' and length(endpoint) < 1000),
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  ua text not null default '',
  created_at timestamptz not null default now()
);
alter table public.push_subs enable row level security;
drop policy if exists "owner all push_subs" on public.push_subs;
create policy "owner all push_subs" on public.push_subs for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');
revoke all on public.push_subs from anon;
grant select, insert, update, delete on public.push_subs to authenticated;

-- إعدادات داخلية (مش ظاهرة للموقع): رابط الدالة والمفتاح السري اللي بيأكد إن الطلب جاي من قاعدة البيانات
create schema if not exists alfayz_meta;
revoke all on schema alfayz_meta from anon, authenticated;
create table if not exists alfayz_meta.push_cfg (
  id int primary key default 1 check (id = 1),
  url text not null default '',
  secret text not null default ''
);

-- pg_net (مجانية في Supabase) لإرسال الطلب للدالة بدون ما تأخر رسالة الزائر
do $$ begin
  create extension if not exists pg_net;
exception when others then raise notice 'pg_net غير متاح هنا: %', sqlerrm;
end $$;

create or replace function public.chat_push_notify() returns trigger
language plpgsql security definer set search_path = public, alfayz_meta as $$
declare c record; nm text;
begin
  if new.sender <> 'v' then return new; end if;
  select url, secret into c from alfayz_meta.push_cfg where id = 1;
  if not found or c.url = '' or c.secret = '' then return new; end if;
  select name into nm from chat_threads where id = new.thread_id;
  begin
    perform net.http_post(
      url := c.url,
      body := jsonb_build_object('thread', new.thread_id, 'name', coalesce(nullif(nm, ''), 'زائر'), 'body', left(new.body, 200)),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', c.secret),
      timeout_milliseconds := 5000
    );
  exception when others then null; -- الإشعار مايوقفش رسالة الزائر أبداً
  end;
  return new;
end $$;
revoke all on function public.chat_push_notify() from public, anon, authenticated;

drop trigger if exists chat_push_notify on public.chat_msgs;
create trigger chat_push_notify after insert on public.chat_msgs
  for each row execute function public.chat_push_notify();

notify pgrst, 'reload schema';
