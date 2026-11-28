-- EDrop · datos de demostración
-- Ejecutar después de la migración inicial si quieres probar /ejemplo/.
-- El producto queda activo y la landing publicada. Puedes despublicarla desde el panel.

insert into public.products (
  id,
  name,
  slug,
  description,
  price_cop,
  compare_at_price_cop,
  images,
  status
)
values (
  '11111111-1111-4111-8111-111111111111',
  'Reloj Atlas Steel',
  'ejemplo',
  'Un reloj de acero 316L con acabado mate, caja de 40 mm y correa ajustable. Resistente al agua 3 ATM, movimiento de cuarzo japonés y cristal mineral antirrayas. Liviano, versátil y pensado para el día a día.',
  89900,
  129900,
  '[
    {
      "url": "https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1200&q=80",
      "alt": "Reloj Atlas Steel sobre fondo neutro"
    },
    {
      "url": "https://images.unsplash.com/photo-1524805444758-089113d48a6d?auto=format&fit=crop&w=1200&q=80",
      "alt": "Detalle de la correa y la caja del reloj"
    }
  ]'::jsonb,
  'active'
)
on conflict (slug) do update set
  name = excluded.name,
  description = excluded.description,
  price_cop = excluded.price_cop,
  compare_at_price_cop = excluded.compare_at_price_cop,
  images = excluded.images,
  status = excluded.status;

insert into public.landings (id, product_id, slug, published)
select
  '22222222-2222-4222-8222-222222222222',
  p.id,
  'ejemplo',
  true
from public.products p
where p.slug = 'ejemplo'
on conflict (slug) do update set
  product_id = excluded.product_id,
  published = excluded.published;
