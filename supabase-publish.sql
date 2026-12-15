-- ربط المشروع بشريط أعمال الموقع (يمكن تشغيله أكثر من مرة)
alter table public.projects add column if not exists published boolean not null default false;
alter table public.projects add column if not exists work_id text not null default '';
alter table public.projects add column if not exists pub_title text not null default '';
alter table public.projects add column if not exists pub_cat text not null default '';
