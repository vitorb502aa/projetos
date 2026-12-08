-- =====================================================================
-- Ateliê Lucrativo — 0006: auditoria de conteúdo administrado
-- Registra quem criou, alterou ou removeu templates, paletas, artigos e avisos.
-- =====================================================================
create or replace function private.audit_admin_content()
returns trigger language plpgsql security definer set search_path = public as $$
declare r record := coalesce(new, old);
begin
  insert into public.audit_logs(actor_id, action, target, details)
  values (auth.uid(), 'content.' || tg_table_name || '.' || lower(tg_op), r.id::text,
          jsonb_build_object('title', coalesce(to_jsonb(r) ->> 'title', to_jsonb(r) ->> 'name')));
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['color_palettes','marketing_templates','help_articles','announcements']
  loop
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function private.audit_admin_content()', t || '_audit', t);
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = t and column_name = 'created_by') then
      execute format('alter table public.%I alter column created_by set default auth.uid()', t);
    end if;
  end loop;
end $$;
