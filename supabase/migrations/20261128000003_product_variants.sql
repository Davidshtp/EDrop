-- Variantes opcionales. Aplicar antes de desplegar la nueva aplicación.
-- Los productos existentes quedan con [] y los pedidos históricos con NULL.
begin;

create or replace function public.valid_product_variants(value jsonb)
returns boolean
language plpgsql
immutable
set search_path = public
as $$
declare
  item jsonb;
  seen_ids text[] := '{}';
  seen_names text[] := '{}';
  variant_id text;
  variant_name text;
begin
  if value is null or jsonb_typeof(value) <> 'array' then return false; end if;
  if jsonb_array_length(value) > 50 then return false; end if;
  for item in select * from jsonb_array_elements(value) loop
    if jsonb_typeof(item) <> 'object'
       or jsonb_typeof(item->'id') is distinct from 'string'
       or jsonb_typeof(item->'name') is distinct from 'string'
       or jsonb_typeof(item->'available') is distinct from 'boolean' then
      return false;
    end if;
    variant_id := lower(item->>'id');
    variant_name := lower(btrim(item->>'name'));
    if variant_id !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
       or char_length(variant_name) not between 1 and 100
       or variant_id = any(seen_ids)
       or variant_name = any(seen_names) then
      return false;
    end if;
    seen_ids := array_append(seen_ids, variant_id);
    seen_names := array_append(seen_names, variant_name);
  end loop;
  return true;
end;
$$;

alter table public.products
  add column if not exists variants jsonb not null default '[]'::jsonb
    constraint products_variants_valid check (public.valid_product_variants(variants));

alter table public.orders
  add column if not exists product_variant_id uuid,
  add column if not exists product_variant_name_snapshot text;

-- Validate inside the INSERT transaction too: a catalog edit between the API
-- lookup and INSERT must not create an order for an unavailable variant.
create or replace function public.snapshot_order_variant()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  options jsonb;
  selected jsonb;
begin
  select variants into options from public.products
    where id = new.product_id for share;
  if not found then
    raise exception 'VARIANT_PRODUCT_MISSING' using errcode = '23514';
  end if;
  if jsonb_array_length(options) = 0 then
    if new.product_variant_id is not null then
      raise exception 'VARIANT_NO_LONGER_EXISTS' using errcode = '23514';
    end if;
    new.product_variant_name_snapshot := null;
    return new;
  end if;
  if new.product_variant_id is null then
    raise exception 'VARIANT_REQUIRED' using errcode = '23514';
  end if;
  select item into selected from jsonb_array_elements(options) as entries(item)
    where (item->>'id')::uuid = new.product_variant_id;
  if selected is null or (selected->>'available')::boolean is not true then
    raise exception 'VARIANT_UNAVAILABLE' using errcode = '23514';
  end if;
  -- The name is always copied from the catalog, never trusted from the client.
  new.product_variant_name_snapshot := btrim(selected->>'name');
  return new;
end;
$$;

drop trigger if exists orders_snapshot_variant on public.orders;
create trigger orders_snapshot_variant
  before insert on public.orders
  for each row execute function public.snapshot_order_variant();

comment on column public.products.variants is 'Opciones {id, name, available}. [] significa producto sin variantes. Comparten el precio del producto.';
comment on column public.orders.product_variant_name_snapshot is 'Nombre al comprar; se conserva aunque la variante se renombre o elimine.';

notify pgrst, 'reload schema';
commit;
