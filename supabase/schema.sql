-- Esquema completo e idempotente para Burger Mood en Supabase
-- Podés borrar el editor, pegar este archivo entero y darle a Run en cada actualización
--
-- ⚠️ ORDEN DE DESPLIEGUE (importante):
--   1) Cargá SUPABASE_SERVICE_ROLE_KEY en Vercel (y en .env.local) y redeployá.
--      Es la clave "service_role" / "secret" de Supabase: SOLO del servidor, nunca con prefijo NEXT_PUBLIC.
--   2) Recién después corré este archivo. Cierra las tablas para el rol público (anon):
--      si lo corrés ANTES de cargar la clave, la app deja de poder leer y escribir.
--
-- Seguridad: las tablas quedan con RLS activo y SIN políticas para anon/authenticated. Solo el servidor
-- de la app (service_role) accede a los datos; el navegador nunca se conecta a Supabase.

create table if not exists public.store_settings (
  id integer primary key default 1,
  is_open boolean not null default true,
  auto_schedule boolean not null default false,
  weekly_schedule jsonb,
  manual_override_until timestamptz,
  delivery_fee integer not null default 2000,
  delivery_zones jsonb,
  whatsapp_number text not null default '543424674766',
  transfer_alias text not null default 'burgermood.alias',
  pickup_address text not null default 'Mateo Booz 1745, Santo Tomé',
  burgers_section_title text not null default 'Hamburguesas',
  categories jsonb,
  addons jsonb,
  schedule_label text not null default 'Todos los días · 18:00 a 23:30 hs',
  closed_message text not null default 'Abrimos todos los días de 18:00 a 23:30 hs. ¡Te esperamos!',
  admin_pin text not null default '2022',
  updated_at timestamptz not null default now()
);

-- Migraciones idempotentes sobre store_settings
alter table public.store_settings add column if not exists delivery_zones jsonb;
alter table public.store_settings add column if not exists burgers_section_title text not null default 'Hamburguesas';
alter table public.store_settings add column if not exists categories jsonb;
-- Agregados con precio (lista única: "+ Bacon", "+ Medallón"...)
alter table public.store_settings add column if not exists addons jsonb;
-- Mesas del salón (el orden del array es el orden en el panel) y PIN del mozo (hash scrypt)
alter table public.store_settings add column if not exists tables jsonb;
alter table public.store_settings add column if not exists waiter_pin text;
alter table public.store_settings add column if not exists auto_schedule boolean not null default false;
alter table public.store_settings add column if not exists weekly_schedule jsonb;
alter table public.store_settings add column if not exists manual_override_until timestamptz;
alter table public.store_settings drop column if exists estimated_time;

create table if not exists public.products (
  id text primary key,
  slug text unique not null,
  name text not null,
  category text not null,
  bread text,
  description text not null,
  image_url text not null,
  variants jsonb not null,
  includes_fries boolean,
  ingredients jsonb,
  combo_items jsonb,
  trays_per_unit integer,
  extra_supplies jsonb,
  is_available boolean not null default true,
  sort_order integer not null default 0
);

-- Habilita categorías dinámicas, receta modular, combos e insumos por producto
alter table public.products drop constraint if exists products_category_check;
alter table public.products add column if not exists includes_fries boolean;
alter table public.products add column if not exists ingredients jsonb;
alter table public.products add column if not exists combo_items jsonb;
alter table public.products add column if not exists trays_per_unit integer;
alter table public.products add column if not exists extra_supplies jsonb;
-- Tipo de medallón (carne, smash, blend, pollo, lentejas) y agregados que el producto no ofrece
alter table public.products add column if not exists patty_type text;
alter table public.products add column if not exists hidden_addons jsonb;
alter table public.products drop constraint if exists products_patty_type_check;
alter table public.products add constraint products_patty_type_check
  check (patty_type is null or patty_type in ('carne', 'smash', 'blend', 'pollo', 'lentejas'));

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  source text not null default 'web',
  customer_name text not null,
  customer_phone text not null,
  fulfillment_type text not null,
  delivery_zone_id text,
  delivery_zone_name text,
  address text,
  address_notes text,
  payment_method text not null,
  cash_tendered integer,
  items jsonb not null,
  subtotal integer not null,
  delivery_fee integer not null default 0,
  total integer not null,
  status text not null default 'pending_wsp',
  whatsapp_message text not null,
  wsp_confirmed boolean not null default false,
  wsp_requested boolean not null default false,
  closure_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Migraciones idempotentes sobre orders
alter table public.orders add column if not exists source text not null default 'web';
alter table public.orders add column if not exists delivery_zone_id text;
alter table public.orders add column if not exists delivery_zone_name text;
alter table public.orders add column if not exists wsp_confirmed boolean not null default false;
alter table public.orders add column if not exists wsp_requested boolean not null default false;
alter table public.orders add column if not exists closure_id text;
-- Historial de estados [{ status, at }] y rondas de mesa
alter table public.orders add column if not exists status_history jsonb;
alter table public.orders add column if not exists table_session_id uuid;
alter table public.orders add column if not exists table_source text;
alter table public.orders add column if not exists round_number integer;
create index if not exists orders_table_session_idx on public.orders (table_session_id);
-- Quién cargó cada ronda de mesa (copia del nombre: si se renombra el mozo, el historial no cambia)
alter table public.orders add column if not exists waiter_id text;
alter table public.orders add column if not exists waiter_name text;
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending_wsp', 'preparing', 'ready_pickup', 'delivering', 'completed', 'cancelled', 'served'));
alter table public.orders drop constraint if exists orders_fulfillment_type_check;
alter table public.orders add constraint orders_fulfillment_type_check
  check (fulfillment_type in ('delivery', 'pickup', 'dine_in'));
-- Tarjeta / QR (solo mostrador y mesas; la app rechaza 'card' en pedidos web)
alter table public.orders drop constraint if exists orders_payment_method_check;
alter table public.orders add constraint orders_payment_method_check
  check (payment_method in ('transfer', 'cash', 'card'));

create table if not exists public.cash_closures (
  id text primary key,
  closed_at timestamptz not null default now(),
  date_key text not null,
  orders_count integer not null,
  total_amount integer not null,
  cash_amount integer not null,
  transfer_amount integer not null,
  card_amount integer not null default 0,
  delivery_fees_total integer not null,
  items_summary jsonb not null,
  orders_detail jsonb not null,
  supplies_summary jsonb
);

-- Migraciones idempotentes sobre cash_closures
alter table public.cash_closures add column if not exists supplies_summary jsonb;
alter table public.cash_closures add column if not exists card_amount integer not null default 0;
alter table public.cash_closures add column if not exists table_sessions_count integer not null default 0;

-- Cuentas de mesa: se abren al sentarse, juntan rondas (orders con table_session_id) y se cierran al cobrar.
create table if not exists public.table_sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  table_id text not null,
  table_name text not null,
  status text not null default 'open'
    check (status in ('open', 'bill_requested', 'closed', 'cancelled')),
  guests integer not null default 1,
  token text not null,
  payments jsonb not null default '[]'::jsonb,
  subtotal integer not null default 0,
  total integer not null default 0,
  status_history jsonb not null default '[]'::jsonb,
  opened_at timestamptz not null default now(),
  closed_at timestamptz,
  closure_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- Una sola cuenta activa por mesa (dos celulares abriendo la misma mesa a la vez: gana uno).
create unique index if not exists table_sessions_one_active
  on public.table_sessions (table_id)
  where status in ('open', 'bill_requested');
create index if not exists table_sessions_closure_idx on public.table_sessions (closure_id);
-- Quién abrió y quién cobró cada mesa (copia del nombre)
alter table public.table_sessions add column if not exists opened_by_id text;
alter table public.table_sessions add column if not exists opened_by_name text;
alter table public.table_sessions add column if not exists closed_by_id text;
alter table public.table_sessions add column if not exists closed_by_name text;

-- Mozos: cada uno entra con su nombre y su PIN (hash scrypt; el PIN no se repite, lo valida la app).
-- No se borran: se desactivan (el historial de mesas los nombra).
create table if not exists public.waiters (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  pin_hash text not null,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
-- El PIN de mozo compartido de antes pasa a ser el mozo "Mozo" (solo si todavía no hay mozos).
-- La columna store_settings.waiter_pin queda sin usar.
insert into public.waiters (name, pin_hash)
select 'Mozo', s.waiter_pin
from public.store_settings s
where s.id = 1
  and coalesce(trim(s.waiter_pin), '') <> ''
  and not exists (select 1 from public.waiters);

-- Reportes de problemas (panel, pantalla de PIN, tienda y errores automáticos del servidor).
-- La captura se guarda acá (no en el bucket público) para que solo la vea el panel.
create table if not exists public.error_reports (
  id uuid primary key default gen_random_uuid(),
  number bigint generated by default as identity unique,
  created_at timestamptz not null default now(),
  origin text not null default 'panel',
  kind text not null default 'bug',
  urgency text not null default 'low',
  description text not null,
  order_code text,
  context jsonb not null default '{}'::jsonb,
  screenshot text,
  has_screenshot boolean generated always as (screenshot is not null) stored,
  fingerprint text,
  status text not null default 'open',
  note text,
  resolved_at timestamptz
);

alter table public.error_reports drop constraint if exists error_reports_origin_check;
alter table public.error_reports add constraint error_reports_origin_check
  check (origin in ('panel', 'pin', 'tienda', 'sistema'));
alter table public.error_reports drop constraint if exists error_reports_kind_check;
alter table public.error_reports add constraint error_reports_kind_check
  check (kind in ('bug', 'order', 'suggestion', 'system'));
alter table public.error_reports drop constraint if exists error_reports_urgency_check;
alter table public.error_reports add constraint error_reports_urgency_check
  check (urgency in ('low', 'high'));
alter table public.error_reports drop constraint if exists error_reports_status_check;
alter table public.error_reports add constraint error_reports_status_check
  check (status in ('open', 'resolved'));

create index if not exists error_reports_created_at_idx on public.error_reports (created_at desc);
create index if not exists error_reports_fingerprint_idx on public.error_reports (fingerprint, created_at desc);

-- La app ya no usa Supabase Realtime (sincroniza por polling contra /api/state):
-- se quitan las tablas de la publicación para que sus cambios no se difundan.
do $$
declare
  t text;
begin
  foreach t in array array['orders', 'store_settings', 'products', 'cash_closures'] loop
    begin
      execute format('alter publication supabase_realtime drop table public.%I', t);
    exception when others then null;
    end;
  end loop;
end $$;

-- Límite de intentos compartido entre instancias (PIN de empleado, pedidos, seguimiento)
create table if not exists public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 0
);

create or replace function public.rate_limit_hit(
  p_key text,
  p_limit integer,
  p_window_seconds integer,
  p_increment boolean default true
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_step integer := case when p_increment then 1 else 0 end;
  v_hits integer;
begin
  insert into public.rate_limits as r (key, window_start, hits)
  values (p_key, now(), v_step)
  on conflict (key) do update
    set window_start = case
          when r.window_start < now() - make_interval(secs => p_window_seconds) then now()
          else r.window_start
        end,
        hits = case
          when r.window_start < now() - make_interval(secs => p_window_seconds) then v_step
          else r.hits + v_step
        end
  returning r.hits into v_hits;

  if random() < 0.02 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  if p_increment then
    return v_hits <= p_limit;
  end if;
  return v_hits < p_limit;
end;
$$;

revoke all on function public.rate_limit_hit(text, integer, integer, boolean) from public, anon, authenticated;
grant execute on function public.rate_limit_hit(text, integer, integer, boolean) to service_role;

-- Row Level Security activo en todas las tablas
alter table public.store_settings enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.cash_closures enable row level security;
alter table public.rate_limits enable row level security;
alter table public.error_reports enable row level security;
alter table public.table_sessions enable row level security;
alter table public.waiters enable row level security;

-- Se eliminan TODAS las políticas anteriores (eran de lectura/escritura pública) y se retiran los permisos a anon/authenticated.
-- Sin políticas, anon y authenticated no pueden leer ni escribir nada; service_role (servidor de la app) sí.
do $$
declare
  pol record;
begin
  for pol in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public'
      and tablename in ('store_settings', 'products', 'orders', 'cash_closures', 'rate_limits', 'error_reports', 'table_sessions')
  loop
    execute format('drop policy if exists %I on public.%I', pol.policyname, pol.tablename);
  end loop;
end $$;

revoke all on public.store_settings from anon, authenticated;
revoke all on public.products from anon, authenticated;
revoke all on public.orders from anon, authenticated;
revoke all on public.cash_closures from anon, authenticated;
revoke all on public.rate_limits from anon, authenticated;
revoke all on public.error_reports from anon, authenticated;
revoke all on public.table_sessions from anon, authenticated;
revoke all on public.waiters from anon, authenticated;
grant all on public.store_settings, public.products, public.orders, public.cash_closures, public.rate_limits, public.error_reports, public.table_sessions to service_role;

-- Storage: el bucket sigue siendo público para LEER las fotos por URL, pero ya nadie puede subir o borrar con la key pública
-- (las fotos las sube el servidor con service_role). Se limita tamaño y tipo de archivo.
insert into storage.buckets (id, name, public)
values ('imagenesBurguers', 'imagenesBurguers', true)
on conflict (id) do update set public = true;

do $$
begin
  begin
    drop policy if exists "Public upload imagenesBurguers" on storage.objects;
  exception when others then
    raise notice 'No se pudo quitar la política de subida pública de storage.objects: %', sqlerrm;
  end;
  begin
    update storage.buckets
    set file_size_limit = 5242880,
        allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp']
    where id = 'imagenesBurguers';
  exception when others then
    raise notice 'No se pudo limitar tamaño/tipo del bucket: %', sqlerrm;
  end;
end $$;

-- Seed inicial de configuración de Burger Mood (solo si aún no existe la fila id = 1).
-- La carta se siembra sola desde la app la primera vez que se abre (src/data/initial-catalog.ts).
insert into public.store_settings (
  id,
  is_open,
  auto_schedule,
  weekly_schedule,
  delivery_fee,
  delivery_zones,
  whatsapp_number,
  transfer_alias,
  pickup_address,
  burgers_section_title,
  categories,
  addons,
  schedule_label,
  closed_message,
  admin_pin
)
values (
  1,
  true,
  false,
  '[
    {"enabled": true, "open": "18:00", "close": "23:30"},
    {"enabled": true, "open": "18:00", "close": "23:30"},
    {"enabled": true, "open": "18:00", "close": "23:30"},
    {"enabled": true, "open": "18:00", "close": "23:30"},
    {"enabled": true, "open": "18:00", "close": "23:30"},
    {"enabled": true, "open": "18:00", "close": "23:30"},
    {"enabled": true, "open": "18:00", "close": "23:30"}
  ]'::jsonb,
  2000,
  '[
    {"id": "zona-1", "name": "Zona 1", "price": 2000},
    {"id": "zona-2", "name": "Zona 2", "price": 2500},
    {"id": "zona-3", "name": "Zona 3", "price": 3000},
    {"id": "zona-4", "name": "Zona 4", "price": 3500},
    {"id": "zona-5", "name": "Zona 5", "price": 4000},
    {"id": "zona-6", "name": "Zona 6", "price": 5000},
    {"id": "zona-7", "name": "Zona 7", "price": 6000},
    {"id": "zona-8", "name": "Zona 8", "price": 6500}
  ]'::jsonb,
  '543424674766',
  'burgermood.alias',
  'Mateo Booz 1745, Santo Tomé',
  'Hamburguesas',
  '[
    {"id": "titulares", "name": "Hamburguesas", "pricing_mode": "burgers", "is_system": true, "sort_order": 1},
    {"id": "papas", "name": "Fritas & Aros", "pricing_mode": "single", "is_system": false, "sort_order": 2},
    {"id": "dips", "name": "Dips", "pricing_mode": "single", "is_system": false, "sort_order": 3},
    {"id": "bebidas", "name": "Bebidas", "pricing_mode": "single", "is_system": false, "sort_order": 4},
    {"id": "postres", "name": "Postres", "pricing_mode": "single", "is_system": false, "sort_order": 5}
  ]'::jsonb,
  '[
    {"id": "medallon-extra", "name": "Medallón extra con cheddar", "price": 4500, "patties": 1, "cheese_type": "cheddar", "cheese_quantity": 2, "is_available": true},
    {"id": "cheddar-extra", "name": "Extra cheddar en fetas", "price": 3000, "patties": 0, "cheese_type": "cheddar", "cheese_quantity": 2, "is_available": true},
    {"id": "cebolla-caramelizada", "name": "Cebolla caramelizada", "price": 2000, "patties": 0, "cheese_type": null, "cheese_quantity": 0, "is_available": true},
    {"id": "bacon", "name": "Bacon en tiras", "price": 2000, "patties": 0, "cheese_type": null, "cheese_quantity": 0, "is_available": true},
    {"id": "huevo", "name": "Huevo", "price": 2000, "patties": 0, "cheese_type": null, "cheese_quantity": 0, "is_available": true},
    {"id": "papas-extra", "name": "Porción extra de papas", "price": 5000, "patties": 0, "cheese_type": null, "cheese_quantity": 0, "is_available": true}
  ]'::jsonb,
  'Todos los días · 18:00 a 23:30 hs',
  'Abrimos todos los días de 18:00 a 23:30 hs. ¡Te esperamos!',
  '2022'
)
on conflict (id) do nothing;

-- Si la fila ya existía (base creada antes de los agregados), se completan los agregados una sola vez.
update public.store_settings
set addons = '[
    {"id": "medallon-extra", "name": "Medallón extra con cheddar", "price": 4500, "patties": 1, "cheese_type": "cheddar", "cheese_quantity": 2, "is_available": true},
    {"id": "cheddar-extra", "name": "Extra cheddar en fetas", "price": 3000, "patties": 0, "cheese_type": "cheddar", "cheese_quantity": 2, "is_available": true},
    {"id": "cebolla-caramelizada", "name": "Cebolla caramelizada", "price": 2000, "patties": 0, "cheese_type": null, "cheese_quantity": 0, "is_available": true},
    {"id": "bacon", "name": "Bacon en tiras", "price": 2000, "patties": 0, "cheese_type": null, "cheese_quantity": 0, "is_available": true},
    {"id": "huevo", "name": "Huevo", "price": 2000, "patties": 0, "cheese_type": null, "cheese_quantity": 0, "is_available": true},
    {"id": "papas-extra", "name": "Porción extra de papas", "price": 5000, "patties": 0, "cheese_type": null, "cheese_quantity": 0, "is_available": true}
  ]'::jsonb
where id = 1 and addons is null;

-- Mesas de la demo (10 en el salón) si todavía no hay ninguna cargada.
update public.store_settings
set tables = '[
    {"id": "mesa-1", "name": "Mesa 1", "code": "1", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-2", "name": "Mesa 2", "code": "2", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-3", "name": "Mesa 3", "code": "3", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-4", "name": "Mesa 4", "code": "4", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-5", "name": "Mesa 5", "code": "5", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-6", "name": "Mesa 6", "code": "6", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-7", "name": "Mesa 7", "code": "7", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-8", "name": "Mesa 8", "code": "8", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-9", "name": "Mesa 9", "code": "9", "area": "Salón", "capacity": 4, "is_active": true},
    {"id": "mesa-10", "name": "Mesa 10", "code": "10", "area": "Salón", "capacity": 4, "is_active": true}
  ]'::jsonb
where id = 1 and tables is null;

-- Correcciones de carta: la carta se siembra una sola vez, así que los cambios de
-- src/data/initial-catalog.ts sobre productos ya cargados se replican acá.
-- Crispy (carta impresa): medallón de carne, cheddar, cebolla crispy, panceta y salsa crispy.
update public.products
set patty_type = 'carne',
    description = 'Pan de papa, medallón de carne con cheddar, cebolla crispy, panceta y salsa crispy. Incluye porción de papas.',
    ingredients = '[
      {"id": "cheddar", "name": "Fetas de cheddar", "quantity": 2, "scaleWithPatties": true, "isCheddarSlices": true, "cheese_type": "cheddar", "removableByCustomer": true},
      {"id": "cebolla-crispy", "name": "Cebolla crispy", "quantity": 1, "scaleWithPatties": false, "isCheddarSlices": false, "removableByCustomer": true},
      {"id": "panceta", "name": "Panceta", "quantity": 1, "scaleWithPatties": false, "isCheddarSlices": false, "removableByCustomer": true},
      {"id": "salsa-crispy", "name": "Salsa crispy", "quantity": 1, "scaleWithPatties": false, "isCheddarSlices": false, "removableByCustomer": true}
    ]'::jsonb
where id = 'crispy' and patty_type is distinct from 'carne';

-- Dips: todos usan la misma foto (la de los dips de cheddar/barbacoa/alioli/mayonesa).
update public.products
set image_url = replace(image_url, '/productos/logo.png', '/productos/dip-cheddar.jpg')
where id in ('dip-ketchup', 'dip-bacon') and image_url like '%/productos/logo.png';
