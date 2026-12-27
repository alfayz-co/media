-- إشعارات الجوال والتطبيق مقفول، من غير أي مفاتيح يدوية:
-- 1) المفتاح السري بين قاعدة البيانات ودالة chat-push بيتعمل هنا لوحده (عشوائي، ومحدش بيشوفه)
-- 2) مفاتيح VAPID الدالة بتعملها لوحدها أول مرة وتحفظها في push_keys (مقفول على الكل ما عدا الدالة)
-- 3) الطلبات الجديدة (orders) بتبعت إشعار زي رسائل المحادثة
-- يمكن تشغيله أكثر من مرة.

create table if not exists public.push_keys (
  id int primary key default 1 check (id = 1),
  vapid_pub text,
  vapid_priv text,
  hook text not null
);
alter table public.push_keys enable row level security; -- من غير أي policy: الزوار وحسابك مايقدروش يقروه، الدالة بس (service role)
revoke all on public.push_keys from anon, authenticated;

insert into public.push_keys (id, hook)
values (1, replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', ''))
on conflict (id) do nothing;

-- رابط الدالة والمفتاح السري في إعدادات قاعدة البيانات (لو اتحطوا قبل كده من GitHub Actions بيفضلوا زي ما هم)
insert into alfayz_meta.push_cfg (id, url, secret)
select 1, 'https://yjuntpcepvrveqoqfjxf.supabase.co/functions/v1/chat-push', k.hook from public.push_keys k where k.id = 1
on conflict (id) do update set
  url = case when alfayz_meta.push_cfg.url = '' then excluded.url else alfayz_meta.push_cfg.url end,
  secret = case when alfayz_meta.push_cfg.secret = '' then excluded.secret else alfayz_meta.push_cfg.secret end;
-- الدالة بتتأكد من نفس المفتاح اللي قاعدة البيانات بتبعته
update public.push_keys set hook = c.secret from alfayz_meta.push_cfg c where c.id = 1 and c.secret <> '' and public.push_keys.id = 1;

-- إشعار الطلب الجديد
create or replace function public.order_push_notify() returns trigger
language plpgsql security definer set search_path = public, alfayz_meta as $$
declare c record; v numeric; cur text;
begin
  select url, secret into c from alfayz_meta.push_cfg where id = 1;
  if not found or c.url = '' or c.secret = '' then return new; end if;
  v := coalesce(new.total, new.price);
  cur := case new.currency when 'SAR' then 'ر.س' when 'EGP' then 'ج.م' when 'USD' then '$' else new.currency end;
  begin
    perform net.http_post(
      url := c.url,
      body := jsonb_build_object('order', new.id, 'name', coalesce(nullif(new.name, ''), 'زائر'),
        'body', left(coalesce(new.title, '') || case when v is null then '' else ' · ' || trim(to_char(v, 'FM999,999,999')) || ' ' || cur end, 200)),
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', c.secret),
      timeout_milliseconds := 5000
    );
  exception when others then null; -- الإشعار مايوقفش الطلب أبداً
  end;
  return new;
end $$;
revoke all on function public.order_push_notify() from public, anon, authenticated;

do $$ begin
  if to_regclass('public.orders') is not null then
    drop trigger if exists order_push_notify on public.orders;
    create trigger order_push_notify after insert on public.orders for each row execute function public.order_push_notify();
  end if;
end $$;

notify pgrst, 'reload schema';
