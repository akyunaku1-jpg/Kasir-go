-- ============================================================
-- Kasir Go - Supabase Database Schema
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard)
-- ============================================================

-- IMPORTANT: Before running this, go to Supabase Dashboard:
-- Settings > Auth > Email > Disable "Confirm email" toggle
-- This allows POS cashiers to register without email confirmation.

-- ============================================================
-- 1. TABLES
-- ============================================================

-- Profiles table (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  name text not null,
  role text not null default 'Cashier',
  created_at timestamptz not null default now()
);

-- Menu items table
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  price integer not null,
  description text not null,
  image text not null,
  category text not null,
  rating numeric(2,1) not null default 4.5,
  variants text[] not null default '{}',
  sizes jsonb not null default '[]',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Orders table
create table if not exists public.orders (
  id text primary key,
  user_id uuid references auth.users on delete set null,
  subtotal integer not null,
  fee integer not null default 0,
  total integer not null,
  payment_method text not null,
  created_at timestamptz not null default now()
);

-- Order items table
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  menu_item_name text not null,
  menu_item_price integer not null,
  menu_item_image text not null default '',
  variant text not null,
  size text not null default '',
  size_extra integer not null default 0,
  quantity integer not null,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 2. INDEXES
-- ============================================================

create index if not exists idx_orders_user_id on public.orders(user_id);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_order_items_order_id on public.order_items(order_id);
create index if not exists idx_menu_items_category on public.menu_items(category);
create index if not exists idx_menu_items_is_active on public.menu_items(is_active);

-- ============================================================
-- 3. ROW LEVEL SECURITY (RLS)
-- ============================================================

alter table public.profiles enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

-- Profiles: users can read/update their own profile
drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id);

-- Menu items: any authenticated user can read active items
drop policy if exists "Authenticated users can view menu" on public.menu_items;
create policy "Authenticated users can view menu"
  on public.menu_items for select
  to authenticated
  using (true);

-- Orders: users can read/insert their own orders
drop policy if exists "Users can view own orders" on public.orders;
create policy "Users can view own orders"
  on public.orders for select
  using (auth.uid() = user_id);

drop policy if exists "Users can create orders" on public.orders;
create policy "Users can create orders"
  on public.orders for insert
  with check (auth.uid() = user_id);

-- Order items: users can read/insert items for their own orders
drop policy if exists "Users can view own order items" on public.order_items;
create policy "Users can view own order items"
  on public.order_items for select
  using (
    order_id in (select id from public.orders where user_id = auth.uid())
  );

drop policy if exists "Users can create order items" on public.order_items;
create policy "Users can create order items"
  on public.order_items for insert
  with check (
    order_id in (select id from public.orders where user_id = auth.uid())
  );

-- ============================================================
-- 4. TRIGGER: Auto-create profile on signup
-- ============================================================

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)),
    'Cashier'
  );
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ============================================================
-- 5. SEED DATA: Menu Items
-- ============================================================

insert into public.menu_items (name, price, description, image, category, rating, variants, sizes) values
  ('Cappuccino', 28000, 'Espresso with steamed milk foam, rich and creamy', 'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=400&h=400&fit=crop', 'Coffee', 4.8, ARRAY['Hot', 'Iced'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":4000},{"name":"Large","extra_price":8000}]'::jsonb),
  ('Cafe Latte', 30000, 'Smooth espresso blended with steamed milk', 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=400&h=400&fit=crop', 'Coffee', 4.7, ARRAY['Hot', 'Iced'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":4000},{"name":"Large","extra_price":8000}]'::jsonb),
  ('Americano', 22000, 'Bold espresso diluted with hot water', 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefda?w=400&h=400&fit=crop', 'Coffee', 4.5, ARRAY['Hot', 'Iced'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":4000},{"name":"Large","extra_price":8000}]'::jsonb),
  ('Mocha Latte', 35000, 'Espresso with chocolate and steamed milk', 'https://images.unsplash.com/photo-1578314675249-a6910f80cc4e?w=400&h=400&fit=crop', 'Coffee', 4.9, ARRAY['Hot', 'Iced'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":4000},{"name":"Large","extra_price":8000}]'::jsonb),
  ('Espresso', 18000, 'Pure, bold single shot of espresso', 'https://images.unsplash.com/photo-1510707577719-ae7c14805e3a?w=400&h=400&fit=crop', 'Coffee', 4.6, ARRAY['Single', 'Double'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":4000},{"name":"Large","extra_price":8000}]'::jsonb),
  ('Matcha Latte', 32000, 'Premium Japanese matcha with creamy milk', 'https://images.unsplash.com/photo-1515823064-d6e0c04616a7?w=400&h=400&fit=crop', 'Non-Coffee', 4.6, ARRAY['Hot', 'Iced'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":5000},{"name":"Large","extra_price":10000}]'::jsonb),
  ('Chocolate Frappe', 33000, 'Rich chocolate blended with ice and cream', 'https://images.unsplash.com/photo-1572490122747-3968b75cc699?w=400&h=400&fit=crop', 'Non-Coffee', 4.7, ARRAY['Regular', 'Large'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":5000},{"name":"Large","extra_price":10000}]'::jsonb),
  ('Earl Grey Tea', 20000, 'Classic bergamot-infused black tea', 'https://images.unsplash.com/photo-1597318181409-cf64d0b5d8a2?w=400&h=400&fit=crop', 'Tea', 4.4, ARRAY['Hot', 'Iced'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":3000},{"name":"Large","extra_price":6000}]'::jsonb),
  ('Chamomile Tea', 22000, 'Soothing herbal tea with gentle floral notes', 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=400&h=400&fit=crop', 'Tea', 4.3, ARRAY['Hot'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":3000},{"name":"Large","extra_price":6000}]'::jsonb),
  ('Lemon Iced Tea', 18000, 'Refreshing tea with fresh lemon and ice', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=400&fit=crop', 'Tea', 4.3, ARRAY['Regular', 'Large'], '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":3000},{"name":"Large","extra_price":6000}]'::jsonb),
  ('Croissant', 18000, 'Buttery, flaky French pastry, freshly baked', 'https://images.unsplash.com/photo-1555507036-ab1f4038024a?w=400&h=400&fit=crop', 'Pastry', 4.6, ARRAY['Plain', 'Chocolate', 'Almond'], '[]'::jsonb),
  ('Banana Bread', 15000, 'Moist banana bread with walnuts', 'https://images.unsplash.com/photo-1605090930601-15a566624dfe?w=400&h=400&fit=crop', 'Pastry', 4.5, ARRAY['Slice'], '[]'::jsonb),
  ('French Fries', 20000, 'Crispy golden fries with seasoning', 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&h=400&fit=crop', 'Snacks', 4.4, ARRAY['Regular', 'Large'], '[]'::jsonb),
  ('Nachos', 25000, 'Tortilla chips with cheese sauce and salsa', 'https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=400&h=400&fit=crop', 'Snacks', 4.5, ARRAY['Regular', 'Large'], '[]'::jsonb),
  ('Chicken Sandwich', 35000, 'Grilled chicken with fresh veggies on ciabatta', 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?w=400&h=400&fit=crop', 'Main Course', 4.7, ARRAY['Regular', 'Spicy'], '[]'::jsonb),
  ('Pasta Aglio Olio', 38000, 'Spaghetti with garlic, chili, and olive oil', 'https://images.unsplash.com/photo-1563379926898-05f4575a45d8?w=400&h=400&fit=crop', 'Main Course', 4.8, ARRAY['Regular'], '[]'::jsonb)
on conflict (name) do nothing;
