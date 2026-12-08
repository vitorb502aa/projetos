-- Módulos complementares: auditoria de conteúdo, metas, agenda, favoritos,
-- exclusão de orçamento ligado a encomenda e isolamento entre contas.
\set ON_ERROR_STOP 1
reset role;
create or replace function pg_temp.as_user(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, false);
$$;
insert into auth.users(id, email, email_confirmed_at) values ('00000000-0000-0000-0000-00000000000e', 'eva@exemplo.com', now());

-- 1) Conteúdo administrado: só admin grava, e fica registrado em log ---------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad');
set role authenticated;
do $$ declare v uuid; begin
  perform public.admin_grant_access('eva@exemplo.com', 'teste módulos');
  insert into public.marketing_templates(purpose, title, body) values ('Teste', 'Modelo admin', 'Oi {cliente}') returning id into v;
  assert (select created_by from public.marketing_templates where id = v) = '00000000-0000-0000-0000-0000000000ad', 'created_by padrão';
  update public.marketing_templates set active = false where id = v;
  insert into public.color_palettes(name, category, colors) values ('Paleta admin', 'Teste', array['#111111','#222222','#333333','#444444','#555555']);
  insert into public.announcements(title, body) values ('Aviso', 'Texto do aviso');
  insert into public.help_articles(title, body) values ('Artigo', 'Corpo');
end $$;
reset role;
do $$ begin
  assert (select count(*) from public.audit_logs where action like 'content.%' and actor_id = '00000000-0000-0000-0000-0000000000ad') = 5, 'auditoria de conteúdo';
  assert exists (select 1 from public.audit_logs where action = 'content.marketing_templates.update');
end $$;

select pg_temp.as_user('00000000-0000-0000-0000-00000000000a');
set role authenticated;
do $$ begin
  assert public.has_access(), 'ana deveria ter acesso';
  -- usuária comum não cria conteúdo global e não vê templates inativos
  begin
    insert into public.marketing_templates(purpose, title, body) values ('x', 'x', 'x');
    raise exception 'usuária comum criou template';
  exception when insufficient_privilege then null; end;
  assert (select count(*) from public.marketing_templates) = 0, 'template inativo visível';
  assert (select count(*) from public.color_palettes) = 1;
  assert (select count(*) from public.announcements) = 1;
  -- logs de auditoria não são visíveis
  assert (select count(*) from public.audit_logs) = 0, 'audit_logs visível para usuária';
end $$;

-- 2) Metas: uma por mês, sempre no dia 1 ----------------------------------
do $$ begin
  insert into public.sales_goals(month, revenue_goal_cents, avg_price_cents) values (date_trunc('month', current_date)::date, 300000, 15000)
    on conflict (user_id, month) do update set revenue_goal_cents = excluded.revenue_goal_cents;
  insert into public.sales_goals(month, revenue_goal_cents, avg_price_cents) values (date_trunc('month', current_date)::date, 400000, 15000)
    on conflict (user_id, month) do update set revenue_goal_cents = excluded.revenue_goal_cents;
  assert (select count(*) from public.sales_goals) = 1, 'meta duplicada';
  assert (select revenue_goal_cents from public.sales_goals) = 400000, 'upsert da meta';
  begin
    insert into public.sales_goals(month) values (date_trunc('month', current_date)::date + 14);
    raise exception 'aceitou mês fora do dia 1';
  exception when check_violation then null; end;
end $$;

-- 3) Agenda, conteúdo e favoritos da Ana ---------------------------------
do $$ declare v_order uuid; begin
  select id into v_order from public.orders order by number limit 1;
  insert into public.calendar_tasks(title, kind, scheduled_on, order_id) values ('Comprar fio', 'comprar_materiais', current_date, v_order);
  insert into public.content_calendar_items(scheduled_on, title) values (current_date, 'Apresente-se');
  insert into public.favorite_palettes(palette_key) values ('infantil-fazendinha');
  begin
    insert into public.favorite_palettes(palette_key) values ('infantil-fazendinha');
    raise exception 'favorito duplicado';
  exception when unique_violation then null; end;
  begin
    insert into public.calendar_tasks(title, kind, scheduled_on) values ('x', 'tipo_inexistente', current_date);
    raise exception 'tipo inválido aceito';
  exception when check_violation then null; end;
  insert into public.saved_designs(template_key, format, data) values ('natal', 'stories', '{"title":"Feliz Natal"}');
  insert into public.saved_marketing_contents(content_type, body) values ('legenda', 'Texto salvo');
  insert into public.creative_ideas(title, data) values ('Ideia', '{"tema":"Safári"}');
end $$;

-- 4) Excluir orçamento que virou encomenda não altera a encomenda ---------
do $$ declare v_budget uuid; v_order uuid; v_total bigint; v_paid bigint; begin
  select id, budget_id, total_cents, paid_cents into v_order, v_budget, v_total, v_paid from public.orders where budget_id is not null limit 1;
  assert v_budget is not null, 'encomenda vinda de orçamento esperada';
  delete from public.budgets where id = v_budget;
  assert (select budget_id from public.orders where id = v_order) is null, 'budget_id deveria ficar nulo';
  assert (select total_cents from public.orders where id = v_order) = v_total, 'total mudou ao excluir orçamento';
  assert (select paid_cents from public.orders where id = v_order) = v_paid, 'pago mudou ao excluir orçamento';
end $$;

-- 5) Exportação LGPD contém os módulos novos ------------------------------
do $$ declare e jsonb := public.export_my_data(); begin
  assert jsonb_array_length(e->'sales_goals') = 1;
  assert jsonb_array_length(e->'calendar_tasks') = 1;
  assert jsonb_array_length(e->'content_calendar_items') = 1;
  assert jsonb_array_length(e->'favorite_palettes') = 1;
  assert jsonb_array_length(e->'creative_ideas') = 1;
  assert (e->'profile') ? 'email' and not (e->'profile') ? 'next_order_number';
end $$;
reset role;

-- 6) Outra conta com acesso não vê nem usa dados da Ana -------------------
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
set role authenticated;
do $$ declare v_order uuid; n int; begin
  assert public.has_access(), 'eva deveria ter acesso';
  assert (select count(*) from public.sales_goals) = 0;
  assert (select count(*) from public.calendar_tasks) = 0;
  assert (select count(*) from public.content_calendar_items) = 0;
  assert (select count(*) from public.favorite_palettes) = 0;
  assert (select count(*) from public.saved_designs) = 0;
  assert (select count(*) from public.saved_marketing_contents) = 0;
  assert (select count(*) from public.creative_ideas) = 0;
  -- tentar ligar uma tarefa a uma encomenda de outra conta (id conhecido) falha
  reset role;
  select id into v_order from public.orders where user_id = '00000000-0000-0000-0000-00000000000a' limit 1;
  set role authenticated;
  begin
    insert into public.calendar_tasks(title, scheduled_on, order_id) values ('invasão', current_date, v_order);
    raise exception 'tarefa ligada a encomenda alheia';
  exception when foreign_key_violation then null; end;
  -- update/delete em linhas alheias não afeta nada
  update public.sales_goals set revenue_goal_cents = 1 where true;
  get diagnostics n = row_count; assert n = 0, 'alterou meta alheia';
  delete from public.calendar_tasks where true;
  get diagnostics n = row_count; assert n = 0, 'apagou tarefa alheia';
  -- não consegue gravar com user_id de outra pessoa
  begin
    insert into public.content_calendar_items(user_id, scheduled_on, title) values ('00000000-0000-0000-0000-00000000000a', current_date, 'x');
    raise exception 'gravou com user_id alheio';
  exception when insufficient_privilege then null; end;
  -- não lê nem altera configurações de suporte
  begin
    perform public.admin_set_support('{"email":"x@y.z"}');
    raise exception 'usuária alterou suporte';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
  assert (select count(*) from public.calendar_tasks where user_id = '00000000-0000-0000-0000-00000000000a') = 1, 'tarefa da Ana sumiu';
  assert (select revenue_goal_cents from public.sales_goals where user_id = '00000000-0000-0000-0000-00000000000a') = 400000;
end $$;

-- 7) Admin configura o suporte e qualquer usuária autenticada lê ----------
select pg_temp.as_user('00000000-0000-0000-0000-0000000000ad');
set role authenticated;
select public.admin_set_support('{"email":"suporte@exemplo.com","hours":"seg-sex"}');
reset role;
select pg_temp.as_user('00000000-0000-0000-0000-00000000000e');
set role authenticated;
do $$ begin
  assert (select value->>'email' from public.app_settings where key = 'support') = 'suporte@exemplo.com';
  begin
    update public.app_settings set value = '{}' where key = 'support';
    if found then raise exception 'usuária alterou app_settings'; end if;
  exception when insufficient_privilege then null; end;
end $$;
reset role;
select 'test_020 ok' as resultado;
