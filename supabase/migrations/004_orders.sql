-- الطلبات: كل باقة أو خدمة يطلبها زائر من الموقع بتتسجل هنا وتظهر لصاحب الموقع في «المحادثات والطلبات»
-- الزائر مالوش أي قراءة على الجدول. بيضيف طلبه بس عن طريق الدالة order_submit.
-- يمكن تشغيله أكثر من مرة.

create table if not exists public.orders (
  id bigint generated always as identity primary key,
  thread_id text references public.chat_threads(id) on delete set null,
  name text not null default '',
  phone text not null default '',
  kind text not null default 'service' check (kind in ('package','service')),
  title text not null default '',
  lines text not null default '',
  price numeric,
  currency text not null default 'SAR',
  months int not null default 1,
  data jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new','contracted','rejected')),
  items jsonb not null default '[]'::jsonb,   -- إضافات بعد التعاقد: [{at, title, price}]
  total numeric,
  created_at timestamptz not null default now(),
  confirmed_at timestamptz,
  wa_sent_at timestamptz,
  seen boolean not null default false
);
create index if not exists orders_created_idx on public.orders (created_at desc);
create index if not exists orders_thread_idx on public.orders (thread_id);

alter table public.orders enable row level security;
drop policy if exists "owner all orders" on public.orders;
create policy "owner all orders" on public.orders for all to authenticated
  using ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com')
  with check ((auth.jwt() ->> 'email') = 'kemo.alfayz@gmail.com');
revoke all on public.orders from anon;
grant select, insert, update, delete on public.orders to authenticated;

-- تسجيل طلب من الزائر. لو جاي من المحادثة المباشرة لازم رقم المحادثة وسرها يكونوا صح.
create or replace function public.order_submit(p_tid text, p_secret text, p_name text, p_phone text, p_kind text,
  p_title text, p_lines text, p_price numeric, p_currency text, p_months int, p_data jsonb)
returns bigint language plpgsql security definer set search_path = public as $$
declare t chat_threads; oid bigint; nm text := left(btrim(coalesce(p_name,'')), 60); ph text := left(btrim(coalesce(p_phone,'')), 20);
begin
  if coalesce(p_tid,'') <> '' then
    select * into t from chat_threads where id = p_tid;
    if not found or t.secret <> coalesce(p_secret,'') then raise exception 'denied'; end if;
    if nm = '' then nm := t.name; end if;
    if ph = '' then ph := t.phone; end if;
  else
    p_tid := null;
  end if;
  if nm = '' or length(regexp_replace(ph, '\D', '', 'g')) < 8 then raise exception 'bad'; end if;
  if (select count(*) from orders where phone = ph and created_at > now() - interval '10 minutes') >= 6 then raise exception 'slow'; end if;
  insert into orders (thread_id, name, phone, kind, title, lines, price, currency, months, data, total)
  values (p_tid, nm, ph,
    case when p_kind = 'package' then 'package' else 'service' end,
    left(coalesce(p_title,''), 160), left(coalesce(p_lines,''), 1500),
    case when p_price is null or p_price < 0 or p_price > 100000000 then null else p_price end,
    left(upper(coalesce(nullif(p_currency,''),'SAR')), 6),
    greatest(1, least(coalesce(p_months, 1), 60)),
    case when p_data is null or pg_column_size(p_data) > 4000 then '{}'::jsonb else p_data end,
    case when p_price is null or p_price < 0 or p_price > 100000000 then null else p_price end)
  returning id into oid;
  return oid;
end $$;
revoke all on function public.order_submit(text,text,text,text,text,text,text,numeric,text,int,jsonb) from public;
grant execute on function public.order_submit(text,text,text,text,text,text,text,numeric,text,int,jsonb) to anon, authenticated;

notify pgrst, 'reload schema';
