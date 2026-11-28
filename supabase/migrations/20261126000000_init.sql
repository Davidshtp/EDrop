-- EDrop · esquema inicial
-- Ejecutar en el SQL Editor de Supabase o con `supabase db push`.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Administradores (crear antes de is_admin: la función SQL valida el cuerpo)
-- ---------------------------------------------------------------------------

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

drop policy if exists "admin_users_read_own" on public.admin_users;
create policy "admin_users_read_own"
  on public.admin_users for select
  to authenticated
  using (user_id = auth.uid());

grant select on public.admin_users to authenticated;

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admin_users where user_id = auth.uid()
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------------------
-- Ajustes globales (fila única)
-- ---------------------------------------------------------------------------

create table if not exists public.settings (
  id smallint primary key default 1 check (id = 1),
  notification_email text not null default '',
  whatsapp_number text not null default '',
  brand_name text not null default 'EDrop',
  updated_at timestamptz not null default now()
);

insert into public.settings (id) values (1) on conflict (id) do nothing;

alter table public.settings enable row level security;

drop policy if exists "settings_admin_read" on public.settings;
create policy "settings_admin_read"
  on public.settings for select
  to authenticated
  using (public.is_admin());

drop policy if exists "settings_admin_update" on public.settings;
create policy "settings_admin_update"
  on public.settings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, update on public.settings to authenticated;

-- ---------------------------------------------------------------------------
-- Productos
-- ---------------------------------------------------------------------------

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  description text not null default '',
  price_cop integer not null check (price_cop >= 0),
  compare_at_price_cop integer
    check (compare_at_price_cop is null or compare_at_price_cop >= 0),
  images jsonb not null default '[]'::jsonb
    check (jsonb_typeof(images) = 'array'),
  status text not null default 'draft'
    check (status in ('draft', 'active', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_status_idx on public.products (status);

alter table public.products enable row level security;

drop policy if exists "products_public_read_active" on public.products;
create policy "products_public_read_active"
  on public.products for select
  to anon, authenticated
  using (status = 'active');

drop policy if exists "products_admin_read" on public.products;
create policy "products_admin_read"
  on public.products for select
  to authenticated
  using (public.is_admin());

drop policy if exists "products_admin_insert" on public.products;
create policy "products_admin_insert"
  on public.products for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "products_admin_update" on public.products;
create policy "products_admin_update"
  on public.products for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "products_admin_delete" on public.products;
create policy "products_admin_delete"
  on public.products for delete
  to authenticated
  using (public.is_admin());

grant select on public.products to anon;
grant select, insert, update, delete on public.products to authenticated;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Landings (1 producto = 1 landing)
-- ---------------------------------------------------------------------------

create table if not exists public.landings (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products(id) on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists landings_published_idx on public.landings (published);

alter table public.landings enable row level security;

drop policy if exists "landings_public_read_published" on public.landings;
create policy "landings_public_read_published"
  on public.landings for select
  to anon, authenticated
  using (published = true);

drop policy if exists "landings_admin_read" on public.landings;
create policy "landings_admin_read"
  on public.landings for select
  to authenticated
  using (public.is_admin());

drop policy if exists "landings_admin_insert" on public.landings;
create policy "landings_admin_insert"
  on public.landings for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "landings_admin_update" on public.landings;
create policy "landings_admin_update"
  on public.landings for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "landings_admin_delete" on public.landings;
create policy "landings_admin_delete"
  on public.landings for delete
  to authenticated
  using (public.is_admin());

grant select on public.landings to anon;
grant select, insert, update, delete on public.landings to authenticated;

drop trigger if exists landings_set_updated_at on public.landings;
create trigger landings_set_updated_at
  before update on public.landings
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Pedidos
-- ---------------------------------------------------------------------------

create sequence if not exists public.order_number_seq start 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique default (
    'ED-' || to_char(now(), 'YYMMDD') || '-' ||
    lpad(nextval('public.order_number_seq')::text, 4, '0')
  ),
  product_id uuid not null references public.products(id) on delete restrict,
  landing_id uuid not null references public.landings(id) on delete restrict,
  customer_first_name text not null,
  customer_last_name text not null,
  customer_phone text not null,
  customer_city text not null,
  customer_department text not null,
  customer_address text not null,
  customer_complement text,
  product_name_snapshot text not null,
  product_price_snapshot integer not null check (product_price_snapshot >= 0),
  quantity integer not null default 1 check (quantity between 1 and 5),
  total_cop integer not null check (total_cop >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'returned')),
  dropi_guide text,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
create index if not exists orders_phone_idx on public.orders (customer_phone);

alter table public.orders enable row level security;

drop policy if exists "orders_admin_read" on public.orders;
create policy "orders_admin_read"
  on public.orders for select
  to authenticated
  using (public.is_admin());

drop policy if exists "orders_admin_update" on public.orders;
create policy "orders_admin_update"
  on public.orders for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

grant select, update on public.orders to authenticated;
grant usage, select on sequence public.order_number_seq to service_role;

drop trigger if exists orders_set_updated_at on public.orders;
create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Eventos de landing
-- ---------------------------------------------------------------------------

create table if not exists public.landing_events (
  id bigint generated always as identity primary key,
  landing_id uuid not null references public.landings(id) on delete cascade,
  event_type text not null check (event_type in ('page_view', 'form_start', 'form_submit')),
  session_id text,
  path text,
  referrer text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  country text,
  device text,
  created_at timestamptz not null default now()
);

create index if not exists landing_events_landing_idx
  on public.landing_events (landing_id, created_at desc);
create index if not exists landing_events_created_at_idx
  on public.landing_events (created_at desc);
create index if not exists landing_events_type_idx
  on public.landing_events (event_type);

alter table public.landing_events enable row level security;

drop policy if exists "landing_events_admin_read" on public.landing_events;
create policy "landing_events_admin_read"
  on public.landing_events for select
  to authenticated
  using (public.is_admin());

grant select on public.landing_events to authenticated;

-- ---------------------------------------------------------------------------
-- Log de correos
-- ---------------------------------------------------------------------------

create table if not exists public.email_log (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete cascade,
  recipient text not null,
  subject text not null,
  status text not null check (status in ('sent', 'failed')),
  error text,
  created_at timestamptz not null default now()
);

create index if not exists email_log_order_idx on public.email_log (order_id);

alter table public.email_log enable row level security;

drop policy if exists "email_log_admin_read" on public.email_log;
create policy "email_log_admin_read"
  on public.email_log for select
  to authenticated
  using (public.is_admin());

grant select on public.email_log to authenticated;

-- ---------------------------------------------------------------------------
-- Permisos del service role (Pages Functions / Edge Functions)
-- ---------------------------------------------------------------------------

grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
