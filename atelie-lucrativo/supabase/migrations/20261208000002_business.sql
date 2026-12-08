-- =====================================================================
-- Ateliê Lucrativo — 0002: dados do ateliê
-- Toda linha privada tem user_id. Chaves estrangeiras compostas
-- (user_id, id) impedem ligar registros de contas diferentes.
-- =====================================================================

-- Clientes ------------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  whatsapp text check (char_length(whatsapp) <= 20),
  email text check (char_length(email) <= 160),
  city text check (char_length(city) <= 80),
  address text check (char_length(address) <= 300),
  notes text check (char_length(notes) <= 2000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);
create index customers_user_name_idx on public.customers(user_id, lower(name));

-- Materiais e estoque -------------------------------------------------
create table public.materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null default 'outros' check (category in ('fios','enchimentos','tecidos','bastidores','agulhas_ferramentas','embalagens','etiquetas','acessorios','outros')),
  color text check (char_length(color) <= 60),
  brand text check (char_length(brand) <= 60),
  unit text not null check (unit in ('g','kg','m','cm','ml','l','un')),
  quantity numeric(14,3) not null default 0,
  min_quantity numeric(14,3) not null default 0 check (min_quantity >= 0),
  package_quantity numeric(14,3) not null default 1 check (package_quantity > 0),
  package_price_cents bigint not null default 0 check (package_price_cents >= 0),
  supplier text check (char_length(supplier) <= 120),
  purchase_date date,
  notes text check (char_length(notes) <= 1000),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);
create index materials_user_idx on public.materials(user_id, lower(name));

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  material_id uuid not null,
  kind text not null check (kind in ('entrada','saida','ajuste','consumo')),
  delta numeric(14,3) not null,
  balance_after numeric(14,3) not null,
  reason text check (char_length(reason) <= 300),
  order_id uuid,
  created_at timestamptz not null default now(),
  foreign key (user_id, material_id) references public.materials(user_id, id) on delete cascade
);
create index stock_movements_material_idx on public.stock_movements(material_id, created_at desc);

-- Produtos ------------------------------------------------------------
create table public.product_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  position int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, name)
);

create table public.pricing_calculations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  mode text not null check (mode in ('simples','avancado')),
  inputs jsonb not null default '{}'::jsonb,
  material_cost_cents bigint not null default 0,
  labor_cost_cents bigint not null default 0,
  indirect_cost_cents bigint not null default 0,
  total_cost_cents bigint not null default 0,
  minimum_price_cents bigint not null default 0,
  suggested_price_cents bigint not null default 0,
  final_price_cents bigint not null default 0,
  profit_cents bigint not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id)
);
create index pricing_calculations_user_idx on public.pricing_calculations(user_id, created_at desc);

create table public.pricing_calculation_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  calculation_id uuid not null,
  material_id uuid,
  name text not null check (char_length(name) between 1 and 120),
  category text,
  package_unit text not null check (package_unit in ('g','kg','m','cm','ml','l','un')),
  package_quantity numeric(14,3) not null check (package_quantity > 0),
  package_price_cents bigint not null check (package_price_cents >= 0),
  used_unit text not null check (used_unit in ('g','kg','m','cm','ml','l','un')),
  used_quantity numeric(14,3) not null check (used_quantity >= 0),
  cost_cents bigint not null default 0,
  position int not null default 0,
  foreign key (user_id, calculation_id) references public.pricing_calculations(user_id, id) on delete cascade,
  foreign key (user_id, material_id) references public.materials(user_id, id) on delete set null (material_id)
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  category_id uuid,
  pricing_calculation_id uuid,
  name text not null check (char_length(name) between 1 and 120),
  description text check (char_length(description) <= 3000),
  price_cents bigint not null default 0 check (price_cents >= 0),
  promo_price_cents bigint check (promo_price_cents >= 0),
  cost_cents bigint not null default 0 check (cost_cents >= 0),
  hide_price boolean not null default false,
  production_days int check (production_days between 0 and 365),
  dimensions text check (char_length(dimensions) <= 120),
  materials_text text check (char_length(materials_text) <= 500),
  availability text not null default 'sob_encomenda' check (availability in ('pronta_entrega','sob_encomenda','indisponivel')),
  customization text check (char_length(customization) <= 1000),
  visible_in_catalog boolean not null default false,
  position int not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, category_id) references public.product_categories(user_id, id) on delete set null (category_id),
  foreign key (user_id, pricing_calculation_id) references public.pricing_calculations(user_id, id) on delete set null (pricing_calculation_id)
);
create index products_user_idx on public.products(user_id, position, created_at);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id uuid not null,
  path text not null check (char_length(path) <= 300),
  url text not null check (char_length(url) <= 600),
  position int not null default 0,
  created_at timestamptz not null default now(),
  foreign key (user_id, product_id) references public.products(user_id, id) on delete cascade
);
create index product_images_product_idx on public.product_images(product_id, position);

create or replace function private.limit_product_images() returns trigger
language plpgsql as $$
begin
  if (select count(*) from public.product_images where product_id = new.product_id) >= 5 then
    raise exception 'Cada produto pode ter no máximo 5 imagens.' using errcode = 'check_violation';
  end if;
  return new;
end $$;
create trigger product_images_limit before insert on public.product_images
  for each row execute function private.limit_product_images();

create table public.product_materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  product_id uuid not null,
  material_id uuid not null,
  quantity numeric(14,3) not null check (quantity > 0),
  created_at timestamptz not null default now(),
  unique (product_id, material_id),
  foreign key (user_id, product_id) references public.products(user_id, id) on delete cascade,
  foreign key (user_id, material_id) references public.materials(user_id, id) on delete cascade
);

-- Orçamentos ----------------------------------------------------------
create table public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  number int not null default 0,
  customer_id uuid,
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_phone text check (char_length(customer_phone) <= 20),
  status text not null default 'rascunho' check (status in ('rascunho','enviado','aprovado','recusado','expirado')),
  issue_date date not null default current_date,
  valid_until date,
  production_days int check (production_days between 0 and 365),
  payment_terms text check (char_length(payment_terms) <= 500),
  notes text check (char_length(notes) <= 2000),
  subtotal_cents bigint not null default 0,
  discount_cents bigint not null default 0 check (discount_cents >= 0),
  shipping_cents bigint not null default 0 check (shipping_cents >= 0),
  total_cents bigint not null default 0,
  deposit_cents bigint not null default 0 check (deposit_cents >= 0),
  order_id uuid,
  sent_at timestamptz,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, number),
  foreign key (user_id, customer_id) references public.customers(user_id, id) on delete set null (customer_id)
);
create index budgets_user_idx on public.budgets(user_id, created_at desc);

create table public.budget_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  budget_id uuid not null,
  product_id uuid,
  name text not null check (char_length(name) between 1 and 160),
  quantity int not null check (quantity between 1 and 10000),
  unit_price_cents bigint not null check (unit_price_cents >= 0),
  unit_cost_cents bigint not null default 0 check (unit_cost_cents >= 0),
  position int not null default 0,
  foreign key (user_id, budget_id) references public.budgets(user_id, id) on delete cascade,
  foreign key (user_id, product_id) references public.products(user_id, id) on delete set null (product_id)
);

-- Encomendas ----------------------------------------------------------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  number int not null default 0,
  customer_id uuid,
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  customer_phone text check (char_length(customer_phone) <= 20),
  theme text check (char_length(theme) <= 120),
  colors text check (char_length(colors) <= 200),
  custom_name text check (char_length(custom_name) <= 120),
  description text check (char_length(description) <= 3000),
  notes text check (char_length(notes) <= 3000),
  palette_key text check (char_length(palette_key) <= 80),
  reference_paths text[] not null default '{}' check (cardinality(reference_paths) <= 5),
  order_date date not null default current_date,
  due_date date,
  production_status text not null default 'aguardando_confirmacao' check (production_status in ('aguardando_confirmacao','confirmado','em_producao','finalizado','pronto_entrega','entregue','cancelado')),
  payment_status text not null default 'aguardando_pagamento' check (payment_status in ('aguardando_pagamento','parcialmente_pago','pago','reembolsado')),
  payment_method text check (char_length(payment_method) <= 40),
  subtotal_cents bigint not null default 0,
  discount_cents bigint not null default 0 check (discount_cents >= 0),
  shipping_cents bigint not null default 0 check (shipping_cents >= 0),
  total_cents bigint not null default 0,
  deposit_cents bigint not null default 0 check (deposit_cents >= 0),
  paid_cents bigint not null default 0,
  budget_id uuid unique,
  materials_consumed_at timestamptz,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, number),
  foreign key (user_id, customer_id) references public.customers(user_id, id) on delete set null (customer_id),
  foreign key (user_id, budget_id) references public.budgets(user_id, id) on delete set null (budget_id)
);
create index orders_user_due_idx on public.orders(user_id, due_date);
create index orders_user_date_idx on public.orders(user_id, order_date desc);
create index orders_customer_idx on public.orders(customer_id);

alter table public.budgets
  add constraint budgets_order_fk foreign key (user_id, order_id) references public.orders(user_id, id) on delete set null (order_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  order_id uuid not null,
  product_id uuid,
  name text not null check (char_length(name) between 1 and 160),
  quantity int not null check (quantity between 1 and 10000),
  unit_price_cents bigint not null check (unit_price_cents >= 0),
  unit_cost_cents bigint not null default 0 check (unit_cost_cents >= 0),
  position int not null default 0,
  foreign key (user_id, order_id) references public.orders(user_id, id) on delete cascade,
  foreign key (user_id, product_id) references public.products(user_id, id) on delete set null (product_id)
);
create index order_items_order_idx on public.order_items(order_id);

create table public.order_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  order_id uuid not null,
  kind text not null default 'pagamento' check (kind in ('pagamento','estorno')),
  amount_cents bigint not null check (amount_cents > 0),
  paid_at date not null default current_date,
  method text check (char_length(method) <= 40),
  notes text check (char_length(notes) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, id),
  foreign key (user_id, order_id) references public.orders(user_id, id) on delete cascade
);
create index order_payments_order_idx on public.order_payments(order_id);

create table public.order_status_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  order_id uuid not null,
  field text not null,
  from_value text,
  to_value text,
  changed_at timestamptz not null default now(),
  foreign key (user_id, order_id) references public.orders(user_id, id) on delete cascade
);
create index order_status_history_order_idx on public.order_status_history(order_id, changed_at);

alter table public.stock_movements
  add constraint stock_movements_order_fk foreign key (user_id, order_id) references public.orders(user_id, id) on delete set null (order_id);

-- Financeiro ----------------------------------------------------------
create table public.financial_categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  kind text not null check (kind in ('receita','despesa')),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, id),
  unique (user_id, kind, name)
);

create table public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null check (kind in ('receita','despesa','estorno')),
  description text not null check (char_length(description) between 1 and 200),
  amount_cents bigint not null check (amount_cents > 0),
  occurred_on date not null default current_date,
  category_id uuid,
  payment_method text check (char_length(payment_method) <= 40),
  order_id uuid,
  order_payment_id uuid unique,
  source text not null default 'manual' check (source in ('manual','encomenda')),
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, category_id) references public.financial_categories(user_id, id) on delete set null (category_id),
  foreign key (user_id, order_id) references public.orders(user_id, id) on delete set null (order_id),
  foreign key (user_id, order_payment_id) references public.order_payments(user_id, id) on delete cascade
);
create index financial_transactions_user_date_idx on public.financial_transactions(user_id, occurred_on desc);

-- Catálogo ------------------------------------------------------------
create table public.catalogs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique default auth.uid() references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,48}[a-z0-9])$'),
  published boolean not null default false,
  title text not null check (char_length(title) between 1 and 120),
  description text check (char_length(description) <= 1500),
  artisan_bio text check (char_length(artisan_bio) <= 1500),
  whatsapp text check (char_length(whatsapp) <= 20),
  instagram text check (char_length(instagram) <= 60),
  logo_url text,
  cover_url text,
  primary_color text not null default '#9A5C65' check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  background_color text not null default '#FFFAF7' check (background_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Metas, ideias, paletas, divulgação, agenda --------------------------
create table public.sales_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  month date not null check (extract(day from month) = 1),
  revenue_goal_cents bigint not null default 0 check (revenue_goal_cents >= 0),
  profit_goal_cents bigint not null default 0 check (profit_goal_cents >= 0),
  avg_price_cents bigint not null default 0 check (avg_price_cents >= 0),
  avg_cost_cents bigint not null default 0 check (avg_cost_cents >= 0),
  avg_hours_per_piece numeric(6,2) not null default 0 check (avg_hours_per_piece >= 0),
  work_days int not null default 0 check (work_days between 0 and 31),
  hours_per_day numeric(4,1) not null default 0 check (hours_per_day between 0 and 24),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, month)
);

create table public.creative_ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  data jsonb not null default '{}'::jsonb,
  product_id uuid,
  created_at timestamptz not null default now(),
  foreign key (user_id, product_id) references public.products(user_id, id) on delete set null (product_id)
);

-- Paletas e modelos criados pela administração (somam-se aos modelos locais)
create table public.color_palettes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  category text not null check (char_length(category) between 1 and 40),
  colors text[] not null check (cardinality(colors) = 5),
  theme text check (char_length(theme) <= 200),
  tips text check (char_length(tips) <= 500),
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.favorite_palettes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  palette_key text not null check (char_length(palette_key) <= 80),
  created_at timestamptz not null default now(),
  primary key (user_id, palette_key)
);

create table public.marketing_templates (
  id uuid primary key default gen_random_uuid(),
  purpose text not null check (char_length(purpose) between 1 and 40),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body) between 1 and 3000),
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.saved_marketing_contents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  content_type text not null check (char_length(content_type) <= 40),
  title text check (char_length(title) <= 160),
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table public.content_calendar_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  scheduled_on date not null,
  title text not null check (char_length(title) between 1 and 160),
  idea text check (char_length(idea) <= 1000),
  format text check (char_length(format) <= 40),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index content_calendar_user_idx on public.content_calendar_items(user_id, scheduled_on);

create table public.saved_designs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  template_key text not null check (char_length(template_key) <= 60),
  format text not null check (format in ('quadrado','vertical','stories')),
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.calendar_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  kind text not null default 'outro' check (kind in ('comprar_materiais','iniciar_peca','acabamento','embalar','entregar','publicar','producao','outro')),
  scheduled_on date not null,
  done boolean not null default false,
  order_id uuid,
  notes text check (char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (user_id, order_id) references public.orders(user_id, id) on delete cascade
);
create index calendar_tasks_user_idx on public.calendar_tasks(user_id, scheduled_on);

-- Conteúdo geral administrado (ajuda, avisos, suporte)
create table public.help_articles (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 8000),
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 2000),
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.app_settings (
  key text primary key check (key in ('support')),
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.app_settings(key, value) values ('support', '{}'::jsonb) on conflict do nothing;

-- updated_at ----------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['customers','materials','product_categories','pricing_calculations','products',
    'budgets','orders','order_payments','financial_transactions','catalogs','sales_goals',
    'content_calendar_items','saved_designs','calendar_tasks']
  loop
    execute format('create trigger %I before update on public.%I for each row execute function private.touch_updated_at()', t || '_touch', t);
  end loop;
end $$;

-- RLS padrão: dona + acesso ativo ---------------------------------------
do $$
declare t text;
begin
  foreach t in array array['customers','materials','product_categories','pricing_calculations',
    'pricing_calculation_items','products','product_images','product_materials','budgets','budget_items',
    'orders','order_items','order_payments','financial_categories','catalogs','sales_goals','creative_ideas',
    'favorite_palettes','saved_marketing_contents','content_calendar_items','saved_designs','calendar_tasks']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy %I on public.%I for select to authenticated using (user_id = auth.uid() and public.has_access())', t || '_select', t);
    execute format('create policy %I on public.%I for insert to authenticated with check (user_id = auth.uid() and public.has_access())', t || '_insert', t);
    execute format('create policy %I on public.%I for update to authenticated using (user_id = auth.uid() and public.has_access()) with check (user_id = auth.uid())', t || '_update', t);
    execute format('create policy %I on public.%I for delete to authenticated using (user_id = auth.uid() and public.has_access())', t || '_delete', t);
  end loop;
end $$;

-- Movimentações de estoque e histórico: somente leitura (escritos por funções)
alter table public.stock_movements enable row level security;
create policy stock_movements_select on public.stock_movements for select to authenticated
  using (user_id = auth.uid() and public.has_access());
alter table public.order_status_history enable row level security;
create policy order_status_history_select on public.order_status_history for select to authenticated
  using (user_id = auth.uid() and public.has_access());

-- Financeiro: lançamentos vindos de encomendas são mantidos pelo sistema
alter table public.financial_transactions enable row level security;
create policy financial_transactions_select on public.financial_transactions for select to authenticated
  using (user_id = auth.uid() and public.has_access());
create policy financial_transactions_insert on public.financial_transactions for insert to authenticated
  with check (user_id = auth.uid() and public.has_access() and source = 'manual' and order_payment_id is null and kind <> 'estorno');
create policy financial_transactions_update on public.financial_transactions for update to authenticated
  using (user_id = auth.uid() and public.has_access() and source = 'manual')
  with check (user_id = auth.uid() and source = 'manual' and order_payment_id is null and kind <> 'estorno');
create policy financial_transactions_delete on public.financial_transactions for delete to authenticated
  using (user_id = auth.uid() and public.has_access() and source = 'manual');

-- Conteúdo global: leitura para quem tem acesso; escrita só administração
alter table public.color_palettes enable row level security;
alter table public.marketing_templates enable row level security;
alter table public.help_articles enable row level security;
alter table public.announcements enable row level security;
alter table public.app_settings enable row level security;
do $$
declare t text;
begin
  foreach t in array array['color_palettes','marketing_templates','help_articles','announcements']
  loop
    execute format('create policy %I on public.%I for select to authenticated using ((active and public.has_access()) or public.is_admin())', t || '_read', t);
    execute format('create policy %I on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())', t || '_admin', t);
  end loop;
end $$;
create policy app_settings_read on public.app_settings for select to authenticated using (true);
create policy app_settings_admin on public.app_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());
