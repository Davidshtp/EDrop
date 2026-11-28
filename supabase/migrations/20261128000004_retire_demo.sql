-- Retira únicamente los registros identificados por el antiguo seed.
-- Nunca elimina pedidos ni productos/landings distintos de los de demostración.
begin;

update public.landings
set published = false
where id = '22222222-2222-4222-8222-222222222222'
  and slug = 'ejemplo';

delete from public.landings l
where l.id = '22222222-2222-4222-8222-222222222222'
  and l.slug = 'ejemplo'
  and not exists (select 1 from public.orders o where o.landing_id = l.id);

update public.products
set status = 'archived'
where id = '11111111-1111-4111-8111-111111111111'
  and slug = 'ejemplo'
  and name = 'Reloj Atlas Steel';

delete from public.products p
where p.id = '11111111-1111-4111-8111-111111111111'
  and p.slug = 'ejemplo'
  and p.name = 'Reloj Atlas Steel'
  and not exists (select 1 from public.orders o where o.product_id = p.id)
  and not exists (select 1 from public.landings l where l.product_id = p.id);

commit;
