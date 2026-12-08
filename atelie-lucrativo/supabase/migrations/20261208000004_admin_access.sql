-- =====================================================================
-- Ateliê Lucrativo — 0004: acesso comercial, webhooks e administração
-- =====================================================================

-- Processa um evento da Cakto de forma idempotente.
-- Chamado SOMENTE pela função de backend (service_role) depois de validar a assinatura.
create or replace function public.apply_cakto_event(p_event_key text, p_event text, p_payload jsonb, p_allowed_products text[])
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_id uuid;
  v_existing text;
  d jsonb := coalesce(p_payload -> 'data', '{}'::jsonb);
  v_order text := d ->> 'id';
  v_email text := lower(trim(d -> 'customer' ->> 'email'));
  v_product text := d -> 'product' ->> 'id';
  v_product_short text := d -> 'product' ->> 'short_id';
  v_amount bigint := case when (d ->> 'amount') ~ '^-?[0-9]+(\.[0-9]+)?$' then round((d ->> 'amount')::numeric * 100) end;
  v_action text := 'none';
  v_ent public.access_entitlements%rowtype;
  v_new_grant boolean := false;
begin
  insert into public.webhook_events(provider, event_key, event, payload)
    values ('cakto', p_event_key, p_event, p_payload)
    on conflict (provider, event_key) do nothing
    returning id into v_id;

  if v_id is null then
    select status into v_existing from public.webhook_events where provider = 'cakto' and event_key = p_event_key;
    if v_existing in ('processed','ignored') then
      return jsonb_build_object('result', 'duplicate', 'status', v_existing);
    end if;
    -- reprocessa um evento que falhou antes
    select id into v_id from public.webhook_events where provider = 'cakto' and event_key = p_event_key;
    update public.webhook_events set payload = p_payload, error = null, status = 'received' where id = v_id;
  end if;

  if p_event not in ('purchase_approved','refund','chargeback','refund_requested') then
    update public.webhook_events set status = 'ignored', processed_at = now(), error = 'Evento não utilizado pelo app' where id = v_id;
    return jsonb_build_object('result', 'ignored', 'reason', 'event');
  end if;

  if cardinality(coalesce(p_allowed_products, '{}')) = 0
     or not (coalesce(v_product, '') = any(p_allowed_products) or coalesce(v_product_short, '') = any(p_allowed_products)) then
    update public.webhook_events set status = 'ignored', processed_at = now(), error = 'Produto não configurado' where id = v_id;
    return jsonb_build_object('result', 'ignored', 'reason', 'product');
  end if;

  if v_order is null or v_email is null or position('@' in v_email) < 2 then
    update public.webhook_events set status = 'error', processed_at = now(), error = 'Pedido sem id ou e-mail' where id = v_id;
    return jsonb_build_object('result', 'error', 'reason', 'payload');
  end if;

  insert into public.payment_transactions(provider, provider_order_id, event, status, email, product_id, amount_cents, payment_method, occurred_at)
    values ('cakto', v_order, p_event, d ->> 'status', v_email, coalesce(v_product, v_product_short), v_amount, d ->> 'paymentMethod',
            coalesce(nullif(d ->> 'paidAt','')::timestamptz, nullif(d ->> 'createdAt','')::timestamptz, now()))
    on conflict (provider, provider_order_id, event) do nothing;

  select * into v_ent from public.access_entitlements where email = v_email for update;

  if p_event = 'purchase_approved' then
    if not found then
      insert into public.access_entitlements(email, status, source, product_id, provider_order_id)
        values (v_email, 'active', 'cakto', coalesce(v_product, v_product_short), v_order);
      v_new_grant := true; v_action := 'granted';
    elsif v_ent.status = 'revoked' then
      update public.access_entitlements set status = 'active', source = 'cakto', provider_order_id = v_order,
        product_id = coalesce(v_product, v_product_short), revoked_at = null, revoke_reason = null, granted_at = now()
        where id = v_ent.id;
      v_new_grant := true; v_action := 'reactivated';
    else
      v_action := 'already_active';
    end if;
  elsif p_event in ('refund','chargeback') then
    -- Regra comercial: revoga o acesso concedido por este mesmo pedido.
    -- Acesso liberado manualmente ou por outro pedido não é revogado automaticamente.
    if found and v_ent.status = 'active' and v_ent.source = 'cakto' and v_ent.provider_order_id = v_order then
      update public.access_entitlements set status = 'revoked', revoked_at = now(),
        revoke_reason = case when p_event = 'refund' then 'Reembolso' else 'Chargeback' end
        where id = v_ent.id;
      v_action := 'revoked';
    else
      v_action := 'not_revoked';
    end if;
  else
    v_action := 'recorded';
  end if;

  insert into public.audit_logs(actor_id, action, target, details)
    values (null, 'cakto.' || p_event, v_email, jsonb_build_object('order', v_order, 'action', v_action));

  update public.webhook_events set status = 'processed', processed_at = now() where id = v_id;
  return jsonb_build_object('result', 'processed', 'action', v_action, 'email', v_email, 'send_access_email', v_new_grant);
exception when others then
  -- registra a falha sem perder o evento
  update public.webhook_events set status = 'error', error = left(sqlerrm, 500), processed_at = now()
    where provider = 'cakto' and event_key = p_event_key;
  return jsonb_build_object('result', 'error', 'reason', 'exception');
end $$;

revoke execute on function public.apply_cakto_event(text, text, jsonb, text[]) from public, anon, authenticated;
grant execute on function public.apply_cakto_event(text, text, jsonb, text[]) to service_role;

-- ---------------------------------------------------------------------
-- Funções administrativas (verificam is_admin e registram auditoria)
-- ---------------------------------------------------------------------
create or replace function private.require_admin() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then
    raise exception 'Somente administradoras podem fazer isso.' using errcode = '42501';
  end if;
end $$;

create or replace function public.admin_grant_access(p_email text, p_notes text default null)
returns public.access_entitlements
language plpgsql security definer set search_path = public, private as $$
declare v_email text := lower(trim(p_email)); r public.access_entitlements%rowtype; v_was text;
begin
  perform private.require_admin();
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'E-mail inválido.'; end if;
  select status into v_was from public.access_entitlements where email = v_email;
  insert into public.access_entitlements(email, status, source, notes)
    values (v_email, 'active', 'manual', left(p_notes, 500))
  on conflict (email) do update set status = 'active', revoked_at = null, revoke_reason = null,
    notes = coalesce(left(p_notes, 500), public.access_entitlements.notes),
    source = case when public.access_entitlements.status = 'revoked' then 'manual' else public.access_entitlements.source end,
    granted_at = case when public.access_entitlements.status = 'revoked' then now() else public.access_entitlements.granted_at end
  returning * into r;
  insert into public.audit_logs(actor_id, action, target, details)
    values (auth.uid(), case when v_was = 'revoked' then 'access.reactivate' else 'access.grant' end, v_email, jsonb_build_object('notes', p_notes));
  return r;
end $$;

create or replace function public.admin_revoke_access(p_email text, p_reason text)
returns public.access_entitlements
language plpgsql security definer set search_path = public, private as $$
declare v_email text := lower(trim(p_email)); r public.access_entitlements%rowtype;
begin
  perform private.require_admin();
  if coalesce(trim(p_reason), '') = '' then raise exception 'Informe o motivo da revogação.'; end if;
  update public.access_entitlements set status = 'revoked', revoked_at = now(), revoke_reason = left(p_reason, 300)
    where email = v_email returning * into r;
  if not found then raise exception 'Nenhum acesso encontrado para este e-mail.'; end if;
  insert into public.audit_logs(actor_id, action, target, details)
    values (auth.uid(), 'access.revoke', v_email, jsonb_build_object('reason', p_reason));
  return r;
end $$;

create or replace function public.admin_search_users(p_query text default '')
returns table(email text, full_name text, atelier_name text, account_created_at timestamptz,
              has_account boolean, entitlement_status text, entitlement_source text, granted_at timestamptz,
              revoked_at timestamptz, revoke_reason text, is_admin boolean)
language plpgsql stable security definer set search_path = public, private as $$
begin
  perform private.require_admin();
  return query
  select coalesce(p.email, e.email), p.full_name, p.atelier_name, p.created_at,
         p.id is not null, e.status, e.source, e.granted_at, e.revoked_at, e.revoke_reason,
         exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = 'admin')
  from public.profiles p
  full outer join public.access_entitlements e on e.email = p.email
  where coalesce(p.email, e.email) ilike '%' || coalesce(p_query, '') || '%'
  order by coalesce(p.created_at, e.created_at) desc
  limit 50;
end $$;

create or replace function public.admin_access_history(p_email text)
returns jsonb
language plpgsql stable security definer set search_path = public, private as $$
declare v_email text := lower(trim(p_email));
begin
  perform private.require_admin();
  return jsonb_build_object(
    'logs', coalesce((select jsonb_agg(jsonb_build_object('action', a.action, 'details', a.details, 'created_at', a.created_at,
        'actor', (select p.email from public.profiles p where p.id = a.actor_id)) order by a.created_at desc)
      from public.audit_logs a where a.target = v_email), '[]'::jsonb),
    'transactions', coalesce((select jsonb_agg(jsonb_build_object('order', t.provider_order_id, 'event', t.event, 'status', t.status,
        'amount_cents', t.amount_cents, 'occurred_at', t.occurred_at) order by t.created_at desc)
      from public.payment_transactions t where t.email = v_email), '[]'::jsonb)
  );
end $$;

-- Indicadores agregados (sem dados financeiros individuais das artesãs)
create or replace function public.admin_stats(p_from date, p_to date)
returns jsonb
language plpgsql stable security definer set search_path = public, private as $$
begin
  perform private.require_admin();
  return jsonb_build_object(
    'accounts', (select count(*) from public.profiles),
    'new_accounts', (select count(*) from public.profiles where created_at::date between p_from and p_to),
    'active_access', (select count(*) from public.access_entitlements where status = 'active'),
    'purchases', (select count(*) from public.payment_transactions where event = 'purchase_approved' and occurred_at::date between p_from and p_to),
    'refunds', (select count(*) from public.payment_transactions where event in ('refund','chargeback') and occurred_at::date between p_from and p_to),
    'onboarded', (select count(*) from public.profiles where onboarding_done),
    'published_catalogs', (select count(*) from public.catalogs where published),
    'orders_total', (select count(*) from public.orders),
    'calculations_total', (select count(*) from public.pricing_calculations),
    'webhook_errors', (select count(*) from public.webhook_events where status = 'error'),
    'last_webhook_at', (select max(received_at) from public.webhook_events),
    'signups_by_day', coalesce((select jsonb_agg(jsonb_build_object('day', d, 'count', c) order by d)
       from (select created_at::date d, count(*) c from public.profiles where created_at::date between p_from and p_to group by 1) s), '[]'::jsonb)
  );
end $$;

create or replace function public.admin_set_support(p_value jsonb)
returns void
language plpgsql security definer set search_path = public, private as $$
begin
  perform private.require_admin();
  update public.app_settings set value = p_value, updated_at = now() where key = 'support';
  insert into public.audit_logs(actor_id, action, target, details) values (auth.uid(), 'settings.support', 'support', p_value);
end $$;

-- Exportação de dados da própria conta (LGPD)
create or replace function public.export_my_data()
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare u uuid := auth.uid();
begin
  if u is null then raise exception 'Faça login para exportar seus dados.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'exported_at', now(),
    'profile', (select to_jsonb(p) - 'next_order_number' - 'next_budget_number' from public.profiles p where id = u),
    'customers', coalesce((select jsonb_agg(to_jsonb(x)) from public.customers x where user_id = u), '[]'),
    'materials', coalesce((select jsonb_agg(to_jsonb(x)) from public.materials x where user_id = u), '[]'),
    'stock_movements', coalesce((select jsonb_agg(to_jsonb(x)) from public.stock_movements x where user_id = u), '[]'),
    'products', coalesce((select jsonb_agg(to_jsonb(x)) from public.products x where user_id = u), '[]'),
    'product_categories', coalesce((select jsonb_agg(to_jsonb(x)) from public.product_categories x where user_id = u), '[]'),
    'pricing_calculations', coalesce((select jsonb_agg(to_jsonb(x)) from public.pricing_calculations x where user_id = u), '[]'),
    'orders', coalesce((select jsonb_agg(to_jsonb(x)) from public.orders x where user_id = u), '[]'),
    'order_items', coalesce((select jsonb_agg(to_jsonb(x)) from public.order_items x where user_id = u), '[]'),
    'order_payments', coalesce((select jsonb_agg(to_jsonb(x)) from public.order_payments x where user_id = u), '[]'),
    'budgets', coalesce((select jsonb_agg(to_jsonb(x)) from public.budgets x where user_id = u), '[]'),
    'budget_items', coalesce((select jsonb_agg(to_jsonb(x)) from public.budget_items x where user_id = u), '[]'),
    'financial_transactions', coalesce((select jsonb_agg(to_jsonb(x)) from public.financial_transactions x where user_id = u), '[]'),
    'financial_categories', coalesce((select jsonb_agg(to_jsonb(x)) from public.financial_categories x where user_id = u), '[]'),
    'catalog', (select to_jsonb(x) from public.catalogs x where user_id = u),
    'sales_goals', coalesce((select jsonb_agg(to_jsonb(x)) from public.sales_goals x where user_id = u), '[]'),
    'calendar_tasks', coalesce((select jsonb_agg(to_jsonb(x)) from public.calendar_tasks x where user_id = u), '[]'),
    'content_calendar_items', coalesce((select jsonb_agg(to_jsonb(x)) from public.content_calendar_items x where user_id = u), '[]'),
    'saved_marketing_contents', coalesce((select jsonb_agg(to_jsonb(x)) from public.saved_marketing_contents x where user_id = u), '[]'),
    'creative_ideas', coalesce((select jsonb_agg(to_jsonb(x)) from public.creative_ideas x where user_id = u), '[]'),
    'favorite_palettes', coalesce((select jsonb_agg(to_jsonb(x)) from public.favorite_palettes x where user_id = u), '[]')
  );
end $$;

revoke execute on function private.require_admin() from public, anon, authenticated;
revoke execute on function public.admin_grant_access(text, text), public.admin_revoke_access(text, text),
  public.admin_search_users(text), public.admin_access_history(text), public.admin_stats(date, date),
  public.admin_set_support(jsonb), public.export_my_data() from public, anon;
grant execute on function public.admin_grant_access(text, text), public.admin_revoke_access(text, text),
  public.admin_search_users(text), public.admin_access_history(text), public.admin_stats(date, date),
  public.admin_set_support(jsonb), public.export_my_data() to authenticated;
