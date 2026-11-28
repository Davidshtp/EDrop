-- Agregación de eventos para el dashboard (evita traer todos los eventos al cliente).
create or replace function public.dashboard_event_stats(p_days integer default 30)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
with params as (
  select least(greatest(coalesce(p_days, 30), 1), 365) as days
),
b as (
  select (
    date_trunc('day', now() at time zone 'America/Bogota')
    - ((days - 1) || ' days')::interval
  ) as start_local
  from params
),
ev as (
  select
    e.event_type,
    e.landing_id,
    e.created_at,
    coalesce(e.session_id, 'anon-' || e.landing_id::text || '-' || e.id::text) as sk
  from public.landing_events e, b
  where e.created_at >= (b.start_local at time zone 'America/Bogota')
),
days as (
  select (b.start_local + (g.i || ' days')::interval)::date as day
  from b, generate_series(0, (select days - 1 from params)) as g(i)
),
day_stats as (
  select
    d.day,
    count(distinct ev.sk) filter (where ev.event_type = 'page_view') as visits
  from days d
  left join ev
    on (ev.created_at at time zone 'America/Bogota')::date = d.day
  group by d.day
),
landing_stats as (
  select
    l.id as landing_id,
    count(distinct ev.sk) filter (where ev.event_type = 'page_view') as visits,
    count(distinct ev.sk) filter (where ev.event_type = 'form_start') as starts,
    count(distinct ev.sk) filter (where ev.event_type = 'form_submit') as submits
  from public.landings l
  left join ev on ev.landing_id = l.id
  group by l.id
)
select jsonb_build_object(
  'visits', (select count(distinct sk) from ev where event_type = 'page_view'),
  'formStarts', (select count(distinct sk) from ev where event_type = 'form_start'),
  'formSubmits', (select count(distinct sk) from ev where event_type = 'form_submit'),
  'byDay', (
    select coalesce(
      jsonb_agg(jsonb_build_object('date', day, 'visits', visits) order by day),
      '[]'::jsonb
    )
    from day_stats
  ),
  'landings', (
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'landingId', landing_id,
          'visits', visits,
          'starts', starts,
          'submits', submits
        )
      ),
      '[]'::jsonb
    )
    from landing_stats
  )
);
$$;

revoke all on function public.dashboard_event_stats(integer) from public;
revoke all on function public.dashboard_event_stats(integer) from anon;
grant execute on function public.dashboard_event_stats(integer) to authenticated;