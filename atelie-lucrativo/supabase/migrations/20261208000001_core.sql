-- =====================================================================
-- Ateliê Lucrativo — 0001: núcleo (perfis, funções, controle de acesso)
-- Valores monetários: bigint em centavos (sufixo _cents).
-- Datas de negócio (pedido, entrega, pagamento): tipo date.
-- =====================================================================

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, anon, service_role;

-- Atualiza updated_at automaticamente
create or replace function private.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------
-- Perfil + configurações do ateliê (1 linha por usuária)
-- (agrupa "profiles", "ateliers" e "user_settings" da especificação)
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text check (char_length(full_name) <= 120),
  avatar_url text,
  atelier_name text check (char_length(atelier_name) <= 120),
  craft_type text check (char_length(craft_type) <= 80),
  whatsapp text check (char_length(whatsapp) <= 20),
  instagram text check (char_length(instagram) <= 60),
  city text check (char_length(city) <= 80),
  logo_url text,
  hourly_rate_cents bigint not null default 0 check (hourly_rate_cents >= 0),
  profit_margin_pct numeric(5,2) not null default 30 check (profit_margin_pct >= 0 and profit_margin_pct < 100),
  payment_fee_pct numeric(5,2) not null default 0 check (payment_fee_pct >= 0 and payment_fee_pct < 100),
  payment_fee_fixed_cents bigint not null default 0 check (payment_fee_fixed_cents >= 0),
  monthly_goal_cents bigint not null default 0 check (monthly_goal_cents >= 0),
  monthly_profit_goal_cents bigint not null default 0 check (monthly_profit_goal_cents >= 0),
  fixed_expenses_cents bigint not null default 0 check (fixed_expenses_cents >= 0),
  productive_hours_month numeric(6,1) not null default 0 check (productive_hours_month >= 0 and productive_hours_month <= 744),
  timezone text not null default 'America/Sao_Paulo',
  delivery_alert_days int not null default 3 check (delivery_alert_days between 0 and 60),
  notify_in_app boolean not null default true,
  onboarding_done boolean not null default false,
  next_order_number int not null default 1,
  next_budget_number int not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- Funções de administração (nunca editáveis pela própria usuária)
-- ---------------------------------------------------------------------
create table public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin')),
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- ---------------------------------------------------------------------
-- Direitos de acesso comercial (liberados por compra ou manualmente)
-- ---------------------------------------------------------------------
create table public.access_entitlements (
  id uuid primary key default gen_random_uuid(),
  email text not null unique check (email = lower(email) and position('@' in email) > 1),
  status text not null default 'active' check (status in ('active','revoked')),
  source text not null check (source in ('cakto','manual')),
  product_id text,
  provider_order_id text,
  granted_at timestamptz not null default now(),
  revoked_at timestamptz,
  revoke_reason text,
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger entitlements_touch before update on public.access_entitlements
  for each row execute function private.touch_updated_at();

create table public.payment_transactions (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'cakto',
  provider_order_id text not null,
  event text not null,
  status text,
  email text,
  product_id text,
  amount_cents bigint,
  payment_method text,
  occurred_at timestamptz,
  created_at timestamptz not null default now(),
  unique (provider, provider_order_id, event)
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'cakto',
  event_key text not null,
  event text not null,
  status text not null default 'received' check (status in ('received','processed','ignored','error')),
  error text,
  payload jsonb,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  unique (provider, event_key)
);
create index webhook_events_status_idx on public.webhook_events(status, received_at desc);

create table public.audit_logs (
  id bigint generated always as identity primary key,
  actor_id uuid,
  action text not null,
  target text,
  details jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs(created_at desc);

-- ---------------------------------------------------------------------
-- Funções de autorização
-- ---------------------------------------------------------------------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin');
$$;

-- Verdadeiro quando a usuária autenticada tem e-mail confirmado e direito de acesso ativo.
create or replace function public.has_access() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select auth.uid() is not null and (
    public.is_admin() or exists (
      select 1
      from auth.users u
      join public.access_entitlements e on e.email = lower(u.email)
      where u.id = auth.uid()
        and u.email_confirmed_at is not null
        and e.status = 'active'
    )
  );
$$;

-- Situação de acesso para o frontend decidir o que mostrar.
create or replace function public.my_access() returns jsonb
language sql stable security definer set search_path = public, auth as $$
  select jsonb_build_object(
    'has_access', public.has_access(),
    'is_admin', public.is_admin(),
    'email', u.email,
    'email_confirmed', u.email_confirmed_at is not null,
    'entitlement_status', (select e.status from public.access_entitlements e where e.email = lower(u.email))
  )
  from auth.users u where u.id = auth.uid();
$$;

revoke execute on function public.is_admin() from public, anon;
revoke execute on function public.has_access() from public, anon;
revoke execute on function public.my_access() from public, anon;
grant execute on function public.is_admin(), public.has_access(), public.my_access() to authenticated;

-- ---------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.access_entitlements enable row level security;
alter table public.payment_transactions enable row level security;
alter table public.webhook_events enable row level security;
alter table public.audit_logs enable row level security;

-- Perfil: a própria usuária pode ver (mesmo sem acesso, para a tela de "acesso pendente")
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid());
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid() and public.has_access())
  with check (id = auth.uid());

-- Contadores de numeração não podem ser alterados manualmente
create or replace function private.protect_profile_columns() returns trigger
language plpgsql as $$
begin
  -- Chamadas diretas da API (papel authenticated) não alteram contadores nem e-mail.
  -- Funções security definer rodam como o dono do banco e podem atualizar.
  if current_user in ('authenticated', 'anon') then
    new.next_order_number := old.next_order_number;
    new.next_budget_number := old.next_budget_number;
    new.email := old.email;
    new.id := old.id;
  end if;
  return new;
end $$;
create trigger profiles_guard before update on public.profiles
  for each row execute function private.protect_profile_columns();

create policy roles_select_own on public.user_roles for select to authenticated
  using (user_id = auth.uid());
-- Sem políticas de insert/update/delete: somente service_role (SQL/admin) altera funções.

create policy entitlements_admin_select on public.access_entitlements for select to authenticated
  using (public.is_admin());
create policy payments_admin_select on public.payment_transactions for select to authenticated
  using (public.is_admin());
create policy webhooks_admin_select on public.webhook_events for select to authenticated
  using (public.is_admin());
create policy audit_admin_select on public.audit_logs for select to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------
-- Cria o perfil e as categorias financeiras padrão ao criar a conta
-- ---------------------------------------------------------------------
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, lower(new.email), nullif(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.handle_user_email_change() returns trigger
language plpgsql security definer set search_path = public, auth as $$
begin
  update public.profiles set email = lower(new.email) where id = new.id;
  return new;
end $$;

create trigger on_auth_user_email_changed after update of email on auth.users
  for each row execute function private.handle_user_email_change();
