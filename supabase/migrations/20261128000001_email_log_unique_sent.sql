-- Evita correos duplicados por pedido (la Edge Function ya verifica email_log).
create unique index if not exists email_log_order_sent_key
  on public.email_log (order_id)
  where status = 'sent';