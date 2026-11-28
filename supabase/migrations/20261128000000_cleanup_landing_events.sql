-- Limpieza de eventos antiguos. Ejecutar periódicamente (cron/manual).
create or replace function public.cleanup_landing_events(p_days integer default 90)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted integer;
begin
  delete from public.landing_events
  where created_at < now() - (greatest(coalesce(p_days, 90), 1) || ' days')::interval;
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

revoke all on function public.cleanup_landing_events(integer) from public;
revoke all on function public.cleanup_landing_events(integer) from anon, authenticated;
grant execute on function public.cleanup_landing_events(integer) to service_role;