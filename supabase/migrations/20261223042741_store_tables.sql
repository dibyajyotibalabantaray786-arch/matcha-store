-- Matcha Grove store schema.
-- Prices are whole rupees. Orders are only ever created by public.place_order(),
-- which runs in the database, so the browser can never choose its own price,
-- total, stock level or order owner.

create schema if not exists private;

-- ---------- Tables ----------

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 100),
  phone text not null default '' check (phone ~ '^([6-9][0-9]{9})?$'),
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on column public.profiles.role is 'Set to admin from the Supabase dashboard to allow access to /admin. Customers cannot change it.';

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name text not null check (char_length(name) between 2 and 120),
  category text not null check (category in ('powder', 'latte', 'kit')),
  short_description text not null default '' check (char_length(short_description) <= 200),
  description text not null default '' check (char_length(description) <= 3000),
  unit text not null default '' check (char_length(unit) <= 60),
  highlights text[] not null default '{}',
  image_url text not null default '',
  price_inr integer not null check (price_inr between 1 and 1000000),
  stock integer not null default 0 check (stock >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  client_request_id uuid not null unique,
  user_id uuid references auth.users (id) on delete set null,
  customer_name text not null,
  email text not null,
  phone text not null,
  address_line1 text not null,
  address_line2 text not null default '',
  city text not null,
  state text not null,
  pincode text not null,
  notes text not null default '',
  subtotal_inr integer not null check (subtotal_inr >= 0),
  shipping_inr integer not null default 0 check (shipping_inr >= 0),
  total_inr integer not null check (total_inr >= 0),
  payment_method text not null check (payment_method in ('cod', 'demo')),
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'demo')),
  status text not null default 'placed' check (status in ('placed', 'confirmed', 'shipped', 'delivered', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_user_id_idx on public.orders (user_id);
create index orders_created_at_idx on public.orders (created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid references public.products (id) on delete set null,
  product_name text not null,
  unit_price_inr integer not null check (unit_price_inr >= 0),
  quantity integer not null check (quantity between 1 and 20),
  line_total_inr integer generated always as (unit_price_inr * quantity) stored
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);

-- Used only to slow down abusive guest checkouts and order look-ups.
create table private.request_log (
  id bigint generated always as identity primary key,
  action text not null,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index request_log_lookup_idx on private.request_log (action, ip_hash, created_at);

-- Locked down from the start: no access until the policies are added.
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table private.request_log enable row level security;
