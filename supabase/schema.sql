begin;

create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade
);
create table public.products (
  id text primary key,
  body jsonb not null,
  created_at timestamptz not null default now(),
  check (body->>'id' is not distinct from id)
);
create table public.crm_leads (
  id uuid primary key, name text not null, phone text, email text, interest text,
  stage text not null check (stage in ('New','Contacted','Negotiating','Won','Lost')),
  value numeric(14,2) not null default 0, follow_up date, notes text,
  created_at timestamptz not null default now()
);
create table public.shop_posts (
  id uuid primary key, title text not null, message text not null,
  kind text not null check (kind in ('Update','Promotion')),
  published boolean not null default false, image text,
  created_at timestamptz not null default now()
);
create table public.appearance (
  id integer primary key check (id=1),
  settings jsonb not null
);
insert into public.appearance values (1,'{"enabled":true,"mode":"manual","start":"","end":""}');
create table public.studio_images (
  id text primary key check (id ~ '^[0-9a-f]{32}$'),
  data text not null check (length(data) between 24 and 4000000),
  created_at timestamptz not null default now()
);
create table public.daily_views (
  day date not null, page text not null, hits bigint not null default 1,
  primary key (day,page)
);

alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.crm_leads enable row level security;
alter table public.shop_posts enable row level security;
alter table public.appearance enable row level security;
alter table public.studio_images enable row level security;
alter table public.daily_views enable row level security;

revoke all on public.admin_users, public.products, public.crm_leads, public.shop_posts,
  public.appearance, public.studio_images, public.daily_views from public, anon, authenticated;
grant select on public.products, public.shop_posts, public.appearance, public.studio_images to anon, authenticated;
grant select on public.admin_users, public.daily_views to authenticated;
grant select, insert, update, delete on public.crm_leads to authenticated;
grant insert, update, delete on public.products, public.shop_posts to authenticated;
grant update on public.appearance to authenticated;
grant insert, delete on public.studio_images to authenticated;

create policy admin_membership on public.admin_users for select to authenticated using (user_id = (select auth.uid()));
create policy public_products on public.products for select to anon,authenticated using (true);
create policy manage_products on public.products for all to authenticated
  using (exists (select 1 from public.admin_users))
  with check (exists (select 1 from public.admin_users));
create policy manage_leads on public.crm_leads for all to authenticated
  using (exists (select 1 from public.admin_users))
  with check (exists (select 1 from public.admin_users));
create policy published_posts on public.shop_posts for select to anon,authenticated using (published);
create policy manage_posts on public.shop_posts for all to authenticated
  using (exists (select 1 from public.admin_users))
  with check (exists (select 1 from public.admin_users));
create policy public_appearance on public.appearance for select to anon,authenticated using (true);
create policy update_appearance on public.appearance for update to authenticated
  using (exists (select 1 from public.admin_users))
  with check (exists (select 1 from public.admin_users));
create policy admin_insights on public.daily_views for select to authenticated
  using (exists (select 1 from public.admin_users));

create policy published_photos on public.studio_images for select to anon,authenticated using (
  exists (select 1 from public.products p where p.body->>'image' = '/media/' || studio_images.id || '.webp'
    or (p.body->'media') @> jsonb_build_array(jsonb_build_object('id',studio_images.id)))
  or exists (select 1 from public.shop_posts s where s.published and s.image = '/media/' || studio_images.id || '.webp')
);
create policy admin_photos on public.studio_images for select to authenticated
  using (exists (select 1 from public.admin_users));
create policy add_photos on public.studio_images for insert to authenticated
  with check (exists (select 1 from public.admin_users));
create policy delete_unused_photos on public.studio_images for delete to authenticated using (
  exists (select 1 from public.admin_users)
  and not exists (select 1 from public.products p where p.body->>'image' = '/media/' || studio_images.id || '.webp'
    or (p.body->'media') @> jsonb_build_array(jsonb_build_object('id',studio_images.id)))
  and not exists (select 1 from public.shop_posts s where s.image = '/media/' || studio_images.id || '.webp')
);

create index products_image_idx on public.products ((body->>'image'));
create index products_media_idx on public.products using gin ((body->'media') jsonb_path_ops);
create index posts_image_idx on public.shop_posts (image);

create function public.record_digimode_view(page_name text) returns void
language sql security definer set search_path = '' as $$
  insert into public.daily_views(day,page)
  select (now() at time zone 'Asia/Colombo')::date,page_name
  where page_name in ('Home','Catalogue','About','Contact','Privacy','Product')
  on conflict (day,page) do update set hits = daily_views.hits + 1;
$$;
revoke all on function public.record_digimode_view(text) from public, anon, authenticated;
grant execute on function public.record_digimode_view(text) to anon,authenticated;
commit;
