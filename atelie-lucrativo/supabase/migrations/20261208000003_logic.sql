-- =====================================================================
-- Ateliê Lucrativo — 0003: regras de negócio no banco
-- (numeração, totais, status financeiro, integração com o financeiro,
--  estoque, conversão de orçamento, painel, catálogo público)
-- =====================================================================

-- Categorias financeiras padrão ---------------------------------------
create or replace function private.seed_defaults() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.financial_categories (user_id, name, kind, is_default)
  select new.id, c.name, c.kind, true
  from (values
    ('Materiais','despesa'),('Embalagens','despesa'),('Ferramentas','despesa'),('Transporte','despesa'),
    ('Divulgação','despesa'),('Energia','despesa'),('Taxas','despesa'),('Outros','despesa'),
    ('Vendas','receita'),('Encomendas','receita'),('Outros','receita')
  ) as c(name, kind)
  on conflict do nothing;
  return new;
end $$;
create trigger profiles_seed_defaults after insert on public.profiles
  for each row execute function private.seed_defaults();

-- Numeração automática por ateliê -------------------------------------
create or replace function private.assign_number() returns trigger
language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if tg_table_name = 'orders' then
    update public.profiles set next_order_number = next_order_number + 1
      where id = new.user_id returning next_order_number - 1 into n;
  else
    update public.profiles set next_budget_number = next_budget_number + 1
      where id = new.user_id returning next_budget_number - 1 into n;
  end if;
  if n is null then
    raise exception 'Perfil não encontrado para numeração.';
  end if;
  new.number := n;
  return new;
end $$;
create trigger orders_number before insert on public.orders
  for each row execute function private.assign_number();
create trigger budgets_number before insert on public.budgets
  for each row execute function private.assign_number();

-- Número não muda depois de criado
create or replace function private.keep_number() returns trigger
language plpgsql as $$
begin
  new.number := old.number;
  return new;
end $$;
create trigger orders_keep_number before update on public.orders
  for each row execute function private.keep_number();
create trigger budgets_keep_number before update on public.budgets
  for each row execute function private.keep_number();

-- Totais e status financeiro da encomenda -----------------------------
create or replace function private.payment_status_for(p_total bigint, p_paid bigint, p_refunded bigint) returns text
language sql immutable as $$
  select case
    when p_refunded > 0 and p_paid <= 0 then 'reembolsado'
    when p_paid > 0 and p_paid >= p_total then 'pago'
    when p_paid > 0 then 'parcialmente_pago'
    else 'aguardando_pagamento'
  end;
$$;

create or replace function private.recalc_order(p_order uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_sub bigint; v_paid bigint; v_ref bigint;
begin
  select coalesce(sum(quantity * unit_price_cents), 0) into v_sub from public.order_items where order_id = p_order;
  select coalesce(sum(amount_cents) filter (where kind = 'pagamento'), 0),
         coalesce(sum(amount_cents) filter (where kind = 'estorno'), 0)
    into v_paid, v_ref from public.order_payments where order_id = p_order;
  update public.orders o set
    subtotal_cents = v_sub,
    total_cents = greatest(v_sub - o.discount_cents + o.shipping_cents, 0),
    paid_cents = v_paid - v_ref,
    payment_status = private.payment_status_for(greatest(v_sub - o.discount_cents + o.shipping_cents, 0), v_paid - v_ref, v_ref)
  where o.id = p_order;
end $$;

create or replace function private.order_items_changed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE','DELETE') then perform private.recalc_order(old.order_id); end if;
  if tg_op in ('INSERT','UPDATE') then perform private.recalc_order(new.order_id); end if;
  return null;
end $$;
create trigger order_items_recalc after insert or update or delete on public.order_items
  for each row execute function private.order_items_changed();

create or replace function private.order_totals_guard() returns trigger
language plpgsql as $$
begin
  -- Totais e status financeiro são sempre derivados: nunca aceitos da requisição.
  if tg_op = 'INSERT' then
    new.subtotal_cents := 0; new.total_cents := greatest(new.shipping_cents - new.discount_cents, 0);
    new.paid_cents := 0; new.payment_status := 'aguardando_pagamento';
    new.materials_consumed_at := null;
  elsif current_user in ('authenticated','anon') then
    new.subtotal_cents := old.subtotal_cents;
    new.paid_cents := old.paid_cents;
    new.payment_status := old.payment_status;
    new.materials_consumed_at := old.materials_consumed_at;
    new.budget_id := old.budget_id;
    new.total_cents := greatest(old.subtotal_cents - new.discount_cents + new.shipping_cents, 0);
    new.payment_status := private.payment_status_for(new.total_cents, old.paid_cents,
      (select coalesce(sum(amount_cents),0)::bigint from public.order_payments where order_id = old.id and kind = 'estorno'));
  end if;
  return new;
end $$;
create trigger orders_totals_guard before insert or update on public.orders
  for each row execute function private.order_totals_guard();

-- Totais do orçamento
create or replace function private.recalc_budget(p_budget uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_sub bigint;
begin
  select coalesce(sum(quantity * unit_price_cents), 0) into v_sub from public.budget_items where budget_id = p_budget;
  update public.budgets b set subtotal_cents = v_sub,
    total_cents = greatest(v_sub - b.discount_cents + b.shipping_cents, 0)
  where b.id = p_budget;
end $$;

create or replace function private.budget_items_changed() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op in ('UPDATE','DELETE') then perform private.recalc_budget(old.budget_id); end if;
  if tg_op in ('INSERT','UPDATE') then perform private.recalc_budget(new.budget_id); end if;
  return null;
end $$;
create trigger budget_items_recalc after insert or update or delete on public.budget_items
  for each row execute function private.budget_items_changed();

create or replace function private.budget_totals_guard() returns trigger
language plpgsql as $$
begin
  if tg_op = 'INSERT' then
    new.subtotal_cents := 0; new.total_cents := greatest(new.shipping_cents - new.discount_cents, 0); new.order_id := null;
  elsif current_user in ('authenticated','anon') then
    new.subtotal_cents := old.subtotal_cents;
    new.order_id := old.order_id;
    new.total_cents := greatest(old.subtotal_cents - new.discount_cents + new.shipping_cents, 0);
    if old.order_id is not null and new.status <> 'aprovado' then
      raise exception 'Este orçamento já virou encomenda e continua aprovado.';
    end if;
  end if;
  if new.status = 'enviado' and (tg_op = 'INSERT' or old.status <> 'enviado') then new.sent_at := now(); end if;
  if new.status in ('aprovado','recusado') and (tg_op = 'INSERT' or old.status <> new.status) then new.decided_at := now(); end if;
  return new;
end $$;
create trigger budgets_totals_guard before insert or update on public.budgets
  for each row execute function private.budget_totals_guard();

-- Pagamentos -> status da encomenda e lançamento financeiro ------------
create or replace function private.order_payment_changed() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders%rowtype;
  v_cat uuid;
begin
  if tg_op = 'DELETE' then
    -- o lançamento vinculado é removido em cascata
    perform private.recalc_order(old.order_id);
    return null;
  end if;

  select * into v_order from public.orders where id = new.order_id;

  if new.kind = 'pagamento' then
    select id into v_cat from public.financial_categories
      where user_id = new.user_id and kind = 'receita' and name = 'Encomendas' limit 1;
  end if;

  insert into public.financial_transactions as ft
    (user_id, kind, description, amount_cents, occurred_on, category_id, payment_method, order_id, order_payment_id, source, notes)
  values (
    new.user_id,
    case when new.kind = 'pagamento' then 'receita' else 'estorno' end,
    case when new.kind = 'pagamento' then 'Pagamento da encomenda #' || v_order.number || ' — ' || v_order.customer_name
         else 'Estorno da encomenda #' || v_order.number || ' — ' || v_order.customer_name end,
    new.amount_cents, new.paid_at, v_cat, new.method, new.order_id, new.id, 'encomenda', new.notes)
  on conflict (order_payment_id) do update set
    kind = excluded.kind, description = excluded.description, amount_cents = excluded.amount_cents,
    occurred_on = excluded.occurred_on, payment_method = excluded.payment_method, notes = excluded.notes;

  if tg_op = 'UPDATE' and old.order_id <> new.order_id then
    perform private.recalc_order(old.order_id);
  end if;
  perform private.recalc_order(new.order_id);
  return null;
end $$;
create trigger order_payments_sync after insert or update or delete on public.order_payments
  for each row execute function private.order_payment_changed();

-- Estorno não pode ultrapassar o valor pago
create or replace function private.order_payment_guard() returns trigger
language plpgsql as $$
declare v_paid bigint;
begin
  if new.kind = 'estorno' then
    select coalesce(sum(case when kind = 'pagamento' then amount_cents else -amount_cents end), 0)
      into v_paid from public.order_payments
      where order_id = new.order_id and (tg_op = 'INSERT' or id <> new.id);
    if new.amount_cents > v_paid then
      raise exception 'O estorno (% centavos) é maior que o valor pago (% centavos).', new.amount_cents, v_paid
        using errcode = 'check_violation';
    end if;
  end if;
  return new;
end $$;
create trigger order_payments_guard before insert or update on public.order_payments
  for each row execute function private.order_payment_guard();

-- Histórico de alterações da encomenda --------------------------------
create or replace function private.order_history() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.order_status_history(user_id, order_id, field, from_value, to_value)
      values (new.user_id, new.id, 'criada', null, new.production_status);
    return null;
  end if;
  if new.production_status is distinct from old.production_status then
    insert into public.order_status_history(user_id, order_id, field, from_value, to_value)
      values (new.user_id, new.id, 'producao', old.production_status, new.production_status);
  end if;
  if new.payment_status is distinct from old.payment_status then
    insert into public.order_status_history(user_id, order_id, field, from_value, to_value)
      values (new.user_id, new.id, 'pagamento', old.payment_status, new.payment_status);
  end if;
  if new.due_date is distinct from old.due_date then
    insert into public.order_status_history(user_id, order_id, field, from_value, to_value)
      values (new.user_id, new.id, 'prazo', old.due_date::text, new.due_date::text);
  end if;
  if new.total_cents is distinct from old.total_cents then
    insert into public.order_status_history(user_id, order_id, field, from_value, to_value)
      values (new.user_id, new.id, 'total', old.total_cents::text, new.total_cents::text);
  end if;
  if new.archived_at is distinct from old.archived_at then
    insert into public.order_status_history(user_id, order_id, field, from_value, to_value)
      values (new.user_id, new.id, 'arquivo', case when old.archived_at is null then 'ativa' else 'arquivada' end,
              case when new.archived_at is null then 'ativa' else 'arquivada' end);
  end if;
  return null;
end $$;
create trigger orders_history after insert or update on public.orders
  for each row execute function private.order_history();

-- Estoque: movimentação atômica ----------------------------------------
create or replace function public.move_stock(p_material uuid, p_kind text, p_quantity numeric, p_reason text default null)
returns public.stock_movements
language plpgsql security definer set search_path = public as $$
declare
  m public.materials%rowtype;
  v_delta numeric; v_new numeric;
  r public.stock_movements%rowtype;
begin
  if not public.has_access() then raise exception 'Acesso não autorizado.' using errcode = '42501'; end if;
  select * into m from public.materials where id = p_material and user_id = auth.uid() for update;
  if not found then raise exception 'Material não encontrado.' using errcode = 'P0002'; end if;
  if p_quantity is null or p_quantity < 0 then raise exception 'Informe uma quantidade válida.'; end if;
  if p_kind = 'entrada' then v_delta := p_quantity;
  elsif p_kind = 'saida' then v_delta := -p_quantity;
  elsif p_kind = 'ajuste' then v_delta := p_quantity - m.quantity;
  else raise exception 'Tipo de movimentação inválido.';
  end if;
  if p_kind <> 'ajuste' and p_quantity = 0 then raise exception 'A quantidade precisa ser maior que zero.'; end if;
  v_new := m.quantity + v_delta;
  update public.materials set quantity = v_new where id = m.id;
  insert into public.stock_movements(user_id, material_id, kind, delta, balance_after, reason)
    values (m.user_id, m.id, p_kind, v_delta, v_new, left(p_reason, 300))
    returning * into r;
  return r;
end $$;

-- Baixa de materiais de uma encomenda (uma única vez por encomenda)
create or replace function public.consume_order_materials(p_order uuid)
returns int
language plpgsql security definer set search_path = public as $$
declare
  o public.orders%rowtype;
  rec record;
  n int := 0;
begin
  if not public.has_access() then raise exception 'Acesso não autorizado.' using errcode = '42501'; end if;
  select * into o from public.orders where id = p_order and user_id = auth.uid() for update;
  if not found then raise exception 'Encomenda não encontrada.' using errcode = 'P0002'; end if;
  if o.materials_consumed_at is not null then
    raise exception 'Os materiais desta encomenda já foram baixados em %.', to_char(o.materials_consumed_at, 'DD/MM/YYYY');
  end if;
  for rec in
    select pm.material_id, sum(pm.quantity * oi.quantity) as qty
    from public.order_items oi
    join public.product_materials pm on pm.product_id = oi.product_id
    where oi.order_id = o.id
    group by pm.material_id
  loop
    update public.materials set quantity = quantity - rec.qty where id = rec.material_id and user_id = o.user_id;
    insert into public.stock_movements(user_id, material_id, kind, delta, balance_after, reason, order_id)
      select o.user_id, rec.material_id, 'consumo', -rec.qty, quantity, 'Encomenda #' || o.number, o.id
      from public.materials where id = rec.material_id;
    n := n + 1;
  end loop;
  update public.orders set materials_consumed_at = now() where id = o.id;
  return n;
end $$;

-- Orçamento aprovado -> encomenda (sem duplicar) -----------------------
create or replace function public.convert_budget_to_order(p_budget uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  b public.budgets%rowtype;
  v_order uuid;
begin
  if not public.has_access() then raise exception 'Acesso não autorizado.' using errcode = '42501'; end if;
  select * into b from public.budgets where id = p_budget and user_id = auth.uid() for update;
  if not found then raise exception 'Orçamento não encontrado.' using errcode = 'P0002'; end if;
  if b.order_id is not null then
    raise exception 'Este orçamento já foi convertido na encomenda.' using errcode = '23505';
  end if;
  if b.status <> 'aprovado' then
    raise exception 'Marque o orçamento como aprovado antes de converter.';
  end if;

  insert into public.orders(user_id, customer_id, customer_name, customer_phone, order_date, due_date,
      discount_cents, shipping_cents, deposit_cents, notes, payment_method)
  values (b.user_id, b.customer_id, b.customer_name, b.customer_phone, current_date,
      case when b.production_days is not null then current_date + b.production_days end,
      b.discount_cents, b.shipping_cents, b.deposit_cents,
      nullif(concat_ws(E'\n', b.notes, case when b.payment_terms is not null then 'Condições: ' || b.payment_terms end), ''),
      null)
  returning id into v_order;

  update public.orders set budget_id = b.id, production_status = 'confirmado' where id = v_order;

  insert into public.order_items(user_id, order_id, product_id, name, quantity, unit_price_cents, unit_cost_cents, position)
    select b.user_id, v_order, product_id, name, quantity, unit_price_cents, unit_cost_cents, position
    from public.budget_items where budget_id = b.id;

  update public.budgets set order_id = v_order where id = b.id;
  return v_order;
end $$;

-- Painel: indicadores do período --------------------------------------
-- vendido   = soma das encomendas (não canceladas) feitas no período
-- recebido  = pagamentos/receitas lançados no período menos estornos
-- a receber = saldo em aberto de todas as encomendas ativas
-- lucro est.= vendido - custo estimado das peças vendidas
-- resultado = recebido - despesas do período
create or replace function public.dashboard_summary(p_from date, p_to date)
returns jsonb
language sql stable security invoker set search_path = public as $$
  with o as (
    select * from public.orders
    where user_id = auth.uid() and production_status <> 'cancelado'
  ),
  sold as (
    select coalesce(sum(total_cents),0) as total, count(*) as n from o
    where order_date between p_from and p_to
  ),
  cost as (
    select coalesce(sum(oi.quantity * oi.unit_cost_cents),0) as total
    from public.order_items oi join o on o.id = oi.order_id
    where o.order_date between p_from and p_to
  ),
  ft as (
    select
      coalesce(sum(amount_cents) filter (where kind = 'receita'),0) as income,
      coalesce(sum(amount_cents) filter (where kind = 'estorno'),0) as refunds,
      coalesce(sum(amount_cents) filter (where kind = 'despesa'),0) as expenses
    from public.financial_transactions
    where user_id = auth.uid() and occurred_on between p_from and p_to
  )
  select jsonb_build_object(
    'sold_cents', sold.total,
    'orders_count', sold.n,
    'received_cents', ft.income - ft.refunds,
    'refunds_cents', ft.refunds,
    'expenses_cents', ft.expenses,
    'production_cost_cents', cost.total,
    'estimated_profit_cents', sold.total - cost.total,
    'cash_result_cents', ft.income - ft.refunds - ft.expenses,
    'receivable_cents', (select coalesce(sum(greatest(total_cents - paid_cents, 0)),0) from o where archived_at is null and payment_status <> 'reembolsado'),
    'in_progress_count', (select count(*) from o where archived_at is null and production_status in ('aguardando_confirmacao','confirmado','em_producao','finalizado','pronto_entrega')),
    'completed_count', (select count(*) from o where production_status = 'entregue' and order_date between p_from and p_to),
    'late_count', (select count(*) from o where archived_at is null and due_date < current_date and production_status not in ('entregue')),
    'avg_ticket_cents', case when sold.n > 0 then round(sold.total::numeric / sold.n) else 0 end
  )
  from sold, cost, ft;
$$;

-- Catálogo público: apenas campos autorizados -------------------------
create or replace function private.catalog_json(p_catalog uuid)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'slug', c.slug,
    'title', c.title,
    'description', c.description,
    'artisan_bio', c.artisan_bio,
    'whatsapp', c.whatsapp,
    'instagram', c.instagram,
    'logo_url', c.logo_url,
    'cover_url', c.cover_url,
    'primary_color', c.primary_color,
    'background_color', c.background_color,
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('id', pc.id, 'name', pc.name) order by pc.position, pc.name)
      from public.product_categories pc
      where pc.user_id = c.user_id and exists (
        select 1 from public.products p where p.category_id = pc.id and p.visible_in_catalog and p.archived_at is null)
    ), '[]'::jsonb),
    'products', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', p.id,
        'name', p.name,
        'description', p.description,
        'category_id', p.category_id,
        'price_cents', case when p.hide_price then null else p.price_cents end,
        'promo_price_cents', case when p.hide_price then null else p.promo_price_cents end,
        'production_days', p.production_days,
        'dimensions', p.dimensions,
        'materials_text', p.materials_text,
        'availability', p.availability,
        'customization', p.customization,
        'images', coalesce((select jsonb_agg(pi.url order by pi.position) from public.product_images pi where pi.product_id = p.id), '[]'::jsonb)
      ) order by p.position, p.created_at)
      from public.products p
      where p.user_id = c.user_id and p.visible_in_catalog and p.archived_at is null
    ), '[]'::jsonb)
  )
  from public.catalogs c
  where c.id = p_catalog;
$$;

create or replace function public.get_public_catalog(p_slug text)
returns jsonb
language sql stable security definer set search_path = public, private as $$
  select private.catalog_json(c.id) from public.catalogs c
  where c.slug = lower(p_slug) and c.published;
$$;

-- Prévia do próprio catálogo, mesmo antes de publicar
create or replace function public.preview_my_catalog()
returns jsonb
language plpgsql stable security definer set search_path = public, private as $$
declare v_id uuid;
begin
  if not public.has_access() then raise exception 'Acesso não autorizado.' using errcode = '42501'; end if;
  select id into v_id from public.catalogs where user_id = auth.uid();
  if v_id is null then return null; end if;
  return private.catalog_json(v_id);
end $$;

-- Funções expostas ------------------------------------------------------
revoke execute on all functions in schema private from public, anon, authenticated;
revoke execute on function public.move_stock(uuid, text, numeric, text) from public, anon;
revoke execute on function public.consume_order_materials(uuid) from public, anon;
revoke execute on function public.convert_budget_to_order(uuid) from public, anon;
revoke execute on function public.dashboard_summary(date, date) from public, anon;
revoke execute on function public.preview_my_catalog() from public, anon;
grant execute on function public.move_stock(uuid, text, numeric, text), public.consume_order_materials(uuid),
  public.convert_budget_to_order(uuid), public.dashboard_summary(date, date), public.preview_my_catalog() to authenticated;
grant execute on function public.get_public_catalog(text) to anon, authenticated;
grant execute on function private.payment_status_for(bigint, bigint, bigint) to authenticated;
