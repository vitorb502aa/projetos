-- Fluxo completo + controle de acesso. Falha com erro em qualquer divergência.
\set ON_ERROR_STOP 1
reset role;
insert into auth.users(id, email, email_confirmed_at) values
  ('00000000-0000-0000-0000-00000000000a', 'ana@exemplo.com', now()),
  ('00000000-0000-0000-0000-00000000000b', 'bia@exemplo.com', now()),
  ('00000000-0000-0000-0000-00000000000c', 'semacesso@exemplo.com', now()),
  ('00000000-0000-0000-0000-00000000000d', 'naoconfirmada@exemplo.com', null);

create or replace function pg_temp.as_user(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, false);
$$;

-- Perfis e categorias padrão criados automaticamente
do $$ begin
  assert (select count(*) from public.profiles) = 4, 'perfis não criados';
  assert (select count(*) from public.financial_categories where user_id = '00000000-0000-0000-0000-00000000000a') = 11, 'categorias padrão';
end $$;

-- 1) Sem direito de acesso: nada pode ser lido/gravado -------------------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  assert not public.has_access(), 'sem compra não deveria ter acesso';
  begin
    insert into public.customers(name) values ('Teste');
    raise exception 'deveria ter bloqueado';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Usuária comum não consegue se promover a administradora
set role authenticated;
do $$ begin
  begin
    insert into public.user_roles(user_id, role) values ('00000000-0000-0000-0000-00000000000a', 'admin');
    raise exception 'auto-promoção permitida!';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.access_entitlements(email, source) values ('ana@exemplo.com', 'manual');
    raise exception 'auto-liberação permitida!';
  exception when insufficient_privilege then null; end;
  begin
    perform public.admin_grant_access('ana@exemplo.com', 'tentativa');
    raise exception 'admin_grant_access sem ser admin!';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- 2) Compra confirmada pelo webhook (idempotente) -------------------------
do $$
declare r jsonb; payload jsonb := jsonb_build_object('event','purchase_approved','data', jsonb_build_object(
  'id','ord-1','status','paid','amount', 47.9,'paymentMethod','pix',
  'customer', jsonb_build_object('email','Ana@Exemplo.com','name','Ana'),
  'product', jsonb_build_object('id','prod-atelie','short_id','abc')));
begin
  r := public.apply_cakto_event('purchase_approved:ord-1', 'purchase_approved', payload, array['prod-atelie']);
  assert r->>'action' = 'granted', 'grant: ' || r::text;
  assert (r->>'send_access_email')::boolean, 'deveria enviar e-mail';
  r := public.apply_cakto_event('purchase_approved:ord-1', 'purchase_approved', payload, array['prod-atelie']);
  assert r->>'result' = 'duplicate', 'duplicado: ' || r::text;
  assert (select count(*) from public.payment_transactions) = 1, 'transação duplicada';
  -- produto não configurado é ignorado
  r := public.apply_cakto_event('purchase_approved:ord-x', 'purchase_approved',
    jsonb_set(payload, '{data,product,id}', '"outro"') #- '{data,product,short_id}', array['prod-atelie']);
  assert r->>'result' = 'ignored', 'produto alheio';
  -- e-mail não confirmado não ganha acesso mesmo com compra
  r := public.apply_cakto_event('purchase_approved:ord-2', 'purchase_approved',
    jsonb_set(jsonb_set(payload, '{data,customer,email}', '"naoconfirmada@exemplo.com"'), '{data,id}', '"ord-2"'), array['prod-atelie']);
  assert r->>'action' = 'granted';
end $$;


-- Ana (confirmada) agora tem acesso; a não confirmada não
select pg_temp.as_user('00000000-0000-0000-0000-00000000000d');
set role authenticated;
do $$ begin assert not public.has_access(), 'e-mail não confirmado com acesso'; end $$;
reset role;

-- 3) Administradora libera Bia manualmente ---------------------------------
insert into auth.users(id, email, email_confirmed_at) values ('00000000-0000-0000-0000-0000000000ad', 'admin@exemplo.com', now());
insert into public.user_roles(user_id, role) values ('00000000-0000-0000-0000-0000000000ad', 'admin');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad');
set role authenticated;
do $$ declare s jsonb; begin
  perform public.admin_grant_access('BIA@exemplo.com', 'cortesia');
  s := public.admin_stats(current_date - 30, current_date);
  assert (s->>'active_access')::int = 3, 'acessos ativos: ' || s::text;
  assert (s->>'accounts')::int = 5;
  assert (select count(*) from public.admin_search_users('bia')) = 1;
  assert (select count(*) from public.audit_logs where action = 'access.grant') = 1, 'auditoria';
end $$;
reset role;

-- 4) Fluxo completo da Ana ----------------------------------------------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$
declare
  v_mat uuid; v_calc uuid; v_prod uuid; v_cust uuid; v_budget uuid; v_order uuid; v_order2 uuid;
  v_pay1 uuid; v_pay2 uuid; d jsonb; c jsonb; n int;
begin
  assert public.has_access(), 'Ana deveria ter acesso';
  update public.profiles set full_name = 'Ana', atelier_name = 'Ateliê da Ana', hourly_rate_cents = 2000,
    monthly_goal_cents = 100000, onboarding_done = true, next_order_number = 999 where id = auth.uid();
  assert (select next_order_number from public.profiles where id = auth.uid()) = 1, 'contador alterado pela API';

  -- material
  insert into public.materials(name, category, unit, package_quantity, package_price_cents, quantity, min_quantity)
    values ('Fio algodão rosa', 'fios', 'g', 100, 2000, 500, 100) returning id into v_mat;
  perform public.move_stock(v_mat, 'entrada', 200, 'Compra');
  assert (select quantity from public.materials where id = v_mat) = 700, 'entrada';
  perform public.move_stock(v_mat, 'ajuste', 650, 'Contagem');
  assert (select quantity from public.materials where id = v_mat) = 650, 'ajuste';
  begin
    insert into public.stock_movements(material_id, kind, delta, balance_after) values (v_mat, 'entrada', 1, 1);
    raise exception 'inserção direta de movimentação permitida';
  exception when insufficient_privilege then null; end;

  -- cálculo -> produto
  insert into public.pricing_calculations(name, mode, material_cost_cents, labor_cost_cents, total_cost_cents,
      suggested_price_cents, final_price_cents, profit_cents)
    values ('Porta-maternidade ursinho', 'avancado', 700, 6000, 7200, 12000, 12000, 3360) returning id into v_calc;
  insert into public.pricing_calculation_items(calculation_id, material_id, name, package_unit, package_quantity,
      package_price_cents, used_unit, used_quantity, cost_cents)
    values (v_calc, v_mat, 'Fio algodão rosa', 'g', 100, 2000, 'g', 35, 700);
  insert into public.products(name, price_cents, cost_cents, pricing_calculation_id, visible_in_catalog)
    values ('Porta-maternidade ursinho', 12000, 7200, v_calc, true) returning id into v_prod;
  insert into public.product_materials(product_id, material_id, quantity) values (v_prod, v_mat, 35);

  -- catálogo
  insert into public.catalogs(slug, title, published, whatsapp) values ('atelie-da-ana', 'Ateliê da Ana', true, '11999990000');

  -- cliente + orçamento
  insert into public.customers(name, whatsapp) values ('Carla', '11988887777') returning id into v_cust;
  insert into public.budgets(customer_id, customer_name, valid_until, production_days, shipping_cents, discount_cents, deposit_cents, subtotal_cents, total_cents)
    values (v_cust, 'Carla', current_date + 7, 15, 1500, 500, 6000, 999999, 999999) returning id into v_budget;
  insert into public.budget_items(budget_id, product_id, name, quantity, unit_price_cents, unit_cost_cents)
    values (v_budget, v_prod, 'Porta-maternidade ursinho', 2, 12000, 7200);
  select total_cents, number into d from (select jsonb_build_object('t', total_cents, 'n', number) d, total_cents, number from public.budgets where id = v_budget) s;
  assert (select total_cents from public.budgets where id = v_budget) = 25000, 'total orçamento = 24000 - 500 + 1500';
  assert (select number from public.budgets where id = v_budget) = 1, 'numeração orçamento';

  -- converter antes de aprovar falha
  begin perform public.convert_budget_to_order(v_budget); raise exception 'converteu sem aprovar';
  exception when raise_exception then
    if sqlerrm = 'converteu sem aprovar' then raise; end if;
  end;
  update public.budgets set status = 'enviado' where id = v_budget;
  update public.budgets set status = 'aprovado' where id = v_budget;
  v_order := public.convert_budget_to_order(v_budget);
  assert v_order is not null;
  begin perform public.convert_budget_to_order(v_budget); raise exception 'duplicou encomenda';
  exception when unique_violation then null; end;
  assert (select count(*) from public.orders where budget_id = v_budget) = 1;
  assert (select total_cents from public.orders where id = v_order) = 25000, 'total encomenda';
  assert (select number from public.orders where id = v_order) = 1;
  assert (select customer_id from public.orders where id = v_order) = v_cust;
  assert (select count(*) from public.order_items where order_id = v_order) = 2 - 1, 'itens copiados';
  assert (select due_date from public.orders where id = v_order) = current_date + 15;

  -- pagamento parcial
  insert into public.order_payments(order_id, amount_cents, method) values (v_order, 10000, 'pix') returning id into v_pay1;
  assert (select payment_status from public.orders where id = v_order) = 'parcialmente_pago';
  assert (select paid_cents from public.orders where id = v_order) = 10000;
  assert (select count(*) from public.financial_transactions where order_payment_id = v_pay1) = 1, 'lançamento criado';
  -- a API não consegue forçar status financeiro
  update public.orders set payment_status = 'pago', paid_cents = 99999 where id = v_order;
  assert (select payment_status from public.orders where id = v_order) = 'parcialmente_pago', 'status forçado';
  -- correção do pagamento atualiza lançamento (sem duplicar)
  update public.order_payments set amount_cents = 12000 where id = v_pay1;
  assert (select amount_cents from public.financial_transactions where order_payment_id = v_pay1) = 12000;
  assert (select count(*) from public.financial_transactions where order_id = v_order) = 1, 'duplicou lançamento';
  -- lançamento de encomenda não pode ser editado manualmente
  update public.financial_transactions set amount_cents = 1 where order_payment_id = v_pay1;
  assert (select amount_cents from public.financial_transactions where order_payment_id = v_pay1) = 12000, 'editou lançamento automático';

  d := public.dashboard_summary(date_trunc('month', current_date)::date, current_date);
  assert (d->>'received_cents')::bigint = 12000, 'recebido parcial: ' || d::text;
  assert (d->>'receivable_cents')::bigint = 13000, 'a receber: ' || d::text;

  -- pagamento restante
  insert into public.order_payments(order_id, amount_cents, method) values (v_order, 13000, 'pix') returning id into v_pay2;
  assert (select payment_status from public.orders where id = v_order) = 'pago';

  -- despesa manual
  insert into public.financial_transactions(kind, description, amount_cents) values ('despesa', 'Fios', 3000);
  begin
    insert into public.financial_transactions(kind, description, amount_cents, source) values ('receita', 'falso', 100, 'encomenda');
    raise exception 'lançamento automático forjado';
  exception when insufficient_privilege then null; end;

  d := public.dashboard_summary(date_trunc('month', current_date)::date, current_date);
  assert (d->>'sold_cents')::bigint = 25000, 'vendido';
  assert (d->>'received_cents')::bigint = 25000, 'recebido';
  assert (d->>'receivable_cents')::bigint = 0, 'a receber zerado';
  assert (d->>'expenses_cents')::bigint = 3000, 'despesas';
  assert (d->>'production_cost_cents')::bigint = 14400, 'custo produção (2 peças)';
  assert (d->>'estimated_profit_cents')::bigint = 25000 - 14400, 'lucro estimado';
  assert (d->>'cash_result_cents')::bigint = 22000, 'resultado caixa';

  -- estorno parcial
  begin
    insert into public.order_payments(order_id, kind, amount_cents) values (v_order, 'estorno', 999999);
    raise exception 'estorno maior que pago';
  exception when check_violation then null; end;
  insert into public.order_payments(order_id, kind, amount_cents) values (v_order, 'estorno', 5000);
  assert (select payment_status from public.orders where id = v_order) = 'parcialmente_pago';
  d := public.dashboard_summary(date_trunc('month', current_date)::date, current_date);
  assert (d->>'received_cents')::bigint = 20000, 'recebido após estorno';

  -- baixa de materiais uma única vez
  n := public.consume_order_materials(v_order);
  assert n = 1;
  assert (select quantity from public.materials where id = v_mat) = 650 - 70, 'consumo (2 peças x 35 g)';
  begin perform public.consume_order_materials(v_order); raise exception 'baixa duplicada';
  exception when raise_exception then
    if sqlerrm = 'baixa duplicada' then raise; end if;
  end;
  assert (select quantity from public.materials where id = v_mat) = 580;

  -- histórico
  update public.orders set production_status = 'em_producao' where id = v_order;
  assert (select count(*) from public.order_status_history where order_id = v_order and field = 'producao') >= 2;

  -- segunda encomenda manual: número 2, sem herdar valores falsos
  insert into public.orders(customer_name, total_cents, paid_cents, payment_status) values ('Dani', 500000, 500000, 'pago') returning id into v_order2;
  assert (select number from public.orders where id = v_order2) = 2;
  assert (select payment_status from public.orders where id = v_order2) = 'aguardando_pagamento', 'status forjado na criação';
  assert (select total_cents from public.orders where id = v_order2) = 0;

  -- meta
  insert into public.sales_goals(month, revenue_goal_cents) values (date_trunc('month', current_date)::date, 100000);

  -- limite de 5 imagens
  for n in 1..5 loop
    insert into public.product_images(product_id, path, url) values (v_prod, 'x/' || n, 'https://x/' || n);
  end loop;
  begin insert into public.product_images(product_id, path, url) values (v_prod, 'x/6', 'https://x/6'); raise exception '6 imagens';
  exception when check_violation then null; end;
end $$;
reset role;

-- 5) Catálogo público: somente campos autorizados ------------------------
set role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', false);
do $$ declare c jsonb; begin
  c := public.get_public_catalog('atelie-da-ana');
  assert c is not null, 'catálogo público';
  assert jsonb_array_length(c->'products') = 1;
  assert (c->'products'->0) ? 'price_cents';
  assert not ((c->'products'->0) ? 'cost_cents'), 'custo exposto!';
  assert c::text not like '%Carla%', 'cliente exposta!';
  assert c::text not like '%7200%', 'custo exposto no texto!';
  assert public.get_public_catalog('nao-existe') is null;
  assert (select count(*) from public.products) = 0, 'anon leu produtos direto';
  assert (select count(*) from public.orders) = 0, 'anon leu encomendas';
  begin perform public.dashboard_summary(current_date, current_date); raise exception 'anon no painel';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- 6) Isolamento entre contas: Bia não vê nem altera dados da Ana --------------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000b');
set role authenticated;
do $$ declare v_ana_order uuid; v_ana_cust uuid; v_bia_order uuid; d jsonb; begin
  assert public.has_access(), 'Bia liberada manualmente';
  assert (select count(*) from public.orders) = 0, 'Bia vê encomendas da Ana';
  assert (select count(*) from public.customers) = 0, 'Bia vê clientes';
  assert (select count(*) from public.financial_transactions) = 0, 'Bia vê financeiro';
  assert (select count(*) from public.profiles) = 1, 'Bia vê perfis alheios';
  assert (select count(*) from public.access_entitlements) = 0, 'Bia vê direitos de acesso';
  -- ids conhecidos da Ana (obtidos com privilégio só para o teste)
  reset role;
  select id into v_ana_order from public.orders where user_id = '00000000-0000-0000-0000-00000000000a' and number = 1;
  select id into v_ana_cust from public.customers where user_id = '00000000-0000-0000-0000-00000000000a' limit 1;
  set role authenticated;
  update public.orders set customer_name = 'hack' where id = v_ana_order;
  delete from public.orders where id = v_ana_order;
  -- tentar gravar com user_id da Ana
  begin
    insert into public.customers(user_id, name) values ('00000000-0000-0000-0000-00000000000a', 'invasão');
    raise exception 'gravou na conta da Ana';
  exception when insufficient_privilege then null; end;
  -- tentar ligar pagamento à encomenda da Ana
  begin
    insert into public.order_payments(order_id, amount_cents) values (v_ana_order, 100);
    raise exception 'pagamento na encomenda da Ana';
  exception when foreign_key_violation then null; end;
  -- encomenda própria apontando para cliente da Ana
  begin
    insert into public.orders(customer_id, customer_name) values (v_ana_cust, 'x');
    raise exception 'referenciou cliente da Ana';
  exception when foreign_key_violation then null; end;
  begin perform public.convert_budget_to_order((select id from public.budgets limit 1)); exception when others then null; end;
  begin perform public.move_stock((select gen_random_uuid()), 'entrada', 1); raise exception 'x';
  exception when no_data_found then null; end;
  begin perform public.consume_order_materials(v_ana_order); raise exception 'baixou estoque da Ana';
  exception when no_data_found then null; end;
  d := public.dashboard_summary('2000-01-01', current_date);
  assert (d->>'sold_cents')::bigint = 0, 'painel vazou dados';
  begin perform public.admin_stats(current_date, current_date); raise exception 'Bia acessou admin';
  exception when insufficient_privilege then null; end;
  assert (public.export_my_data()->'orders') = '[]'::jsonb, 'exportação vazou';
end $$;
reset role;
do $$ begin
  assert (select customer_name from public.orders where number = 1 and user_id = '00000000-0000-0000-0000-00000000000a') = 'Carla', 'Bia alterou a encomenda da Ana';
end $$;

-- 7) Reembolso revoga acesso da compra; acesso some do RLS -------------------
do $$ declare r jsonb; begin
  r := public.apply_cakto_event('refund:ord-1', 'refund',
    '{"event":"refund","data":{"id":"ord-1","status":"refunded","customer":{"email":"ana@exemplo.com"},"product":{"id":"prod-atelie"}}}', array['prod-atelie']);
  assert r->>'action' = 'revoked', 'reembolso: ' || r::text;
  r := public.apply_cakto_event('refund:ord-1', 'refund', '{}'::jsonb, array['prod-atelie']);
  assert r->>'result' = 'duplicate';
  -- chargeback de pedido de outro e-mail liberado manualmente não revoga
  r := public.apply_cakto_event('chargeback:ord-bia', 'chargeback',
    '{"event":"chargeback","data":{"id":"ord-bia","customer":{"email":"bia@exemplo.com"},"product":{"id":"prod-atelie"}}}', array['prod-atelie']);
  assert r->>'action' = 'not_revoked';
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  assert not public.has_access(), 'acesso continuou após reembolso';
  assert (select count(*) from public.orders) = 0, 'dados visíveis sem acesso';
  assert (public.my_access()->>'entitlement_status') = 'revoked';
end $$;
reset role;
-- nova compra reativa e os dados voltam
do $$ declare r jsonb; begin
  r := public.apply_cakto_event('purchase_approved:ord-9', 'purchase_approved',
    '{"event":"purchase_approved","data":{"id":"ord-9","status":"paid","customer":{"email":"ana@exemplo.com"},"product":{"short_id":"abc"}}}', array['prod-atelie','abc']);
  assert r->>'action' = 'reactivated', r::text;
end $$;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  assert public.has_access();
  assert (select count(*) from public.orders) = 2, 'dados preservados após reativação';
end $$;
reset role;

-- 8) Admin revoga manualmente
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad');
set role authenticated;
do $$ begin
  perform public.admin_revoke_access('bia@exemplo.com', 'Teste de revogação');
  assert (select status from public.access_entitlements where email = 'bia@exemplo.com') = 'revoked';
  assert jsonb_array_length(public.admin_access_history('bia@exemplo.com')->'logs') = 3, 'grant + chargeback registrado + revoke';
end $$;
reset role;
select 'test_010 ok' as resultado;
