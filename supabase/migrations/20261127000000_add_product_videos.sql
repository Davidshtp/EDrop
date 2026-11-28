-- Videos cortos de producto (opcional). Array JSON de { url, alt?, publicId? }.
alter table public.products
  add column if not exists videos jsonb not null default '[]'::jsonb;