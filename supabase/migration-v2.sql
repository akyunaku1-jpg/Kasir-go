-- ============================================================
-- Kasir Go - Migration V2: Vouchers, Tax, Notifications
-- Run this in Supabase SQL Editor AFTER schema.sql
-- ============================================================

-- ============================================================
-- 1. ALTER orders table: add voucher & tax fields
-- ============================================================

alter table public.orders
  add column if not exists voucher_code text default null,
  add column if not exists voucher_discount integer not null default 0,
  add column if not exists tax_rate numeric(5,2) not null default 10.00,
  add column if not exists tax_amount integer not null default 0;

-- ============================================================
-- 2. VOUCHERS TABLE
-- ============================================================

create table if not exists public.vouchers (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  type text not null check (type in ('percentage', 'fixed')),
  value numeric(10,2) not null,
  min_purchase integer not null default 0,
  max_discount integer default null,
  quota_total integer not null default 100,
  quota_used integer not null default 0,
  start_date timestamptz not null default now(),
  end_date timestamptz not null default (now() + interval '30 days'),
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.vouchers enable row level security;

create policy "Authenticated users can view active vouchers"
  on public.vouchers for select
  to authenticated
  using (true);

-- ============================================================
-- 3. NOTIFICATIONS TABLE
-- ============================================================

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete cascade default null,
  type text not null default 'system' check (type in ('transaction', 'system', 'promo')),
  title text not null,
  message text not null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, created_at desc);

alter table public.notifications enable row level security;

create policy "Users can view own and system notifications"
  on public.notifications for select
  using (user_id = auth.uid() or user_id is null);

create policy "Users can update own notifications"
  on public.notifications for update
  using (user_id = auth.uid());

create policy "Users can insert own notifications"
  on public.notifications for insert
  with check (user_id = auth.uid());

create policy "Users can delete own notifications"
  on public.notifications for delete
  using (user_id = auth.uid());

-- ============================================================
-- 4. SUPPORT TICKETS TABLE
-- ============================================================

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users on delete set null,
  subject text not null,
  category text not null default 'general',
  description text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

alter table public.support_tickets enable row level security;

create policy "Users can view own tickets"
  on public.support_tickets for select
  using (user_id = auth.uid());

create policy "Users can create tickets"
  on public.support_tickets for insert
  with check (user_id = auth.uid());

-- ============================================================
-- 5. FUNCTION: Increment voucher usage
-- ============================================================

create or replace function public.use_voucher(voucher_code text)
returns void as $$
begin
  update public.vouchers
  set quota_used = quota_used + 1
  where code = voucher_code and is_active = true;
end;
$$ language plpgsql security definer;

-- ============================================================
-- 6. SEED DATA: Vouchers
-- ============================================================

insert into public.vouchers (code, name, type, value, min_purchase, max_discount, quota_total, start_date, end_date, description) values
  ('WELCOME10', 'Welcome 10% Off', 'percentage', 10, 25000, 15000, 500, now(), now() + interval '90 days', 'Welcome discount for new users! 10% off your first order.'),
  ('SAVE20K', 'Save Rp 20,000', 'fixed', 20000, 50000, null, 200, now(), now() + interval '60 days', 'Get Rp 20,000 off on orders above Rp 50,000.'),
  ('COFFEE15', 'Coffee Lover 15%', 'percentage', 15, 30000, 20000, 300, now(), now() + interval '45 days', '15% discount for coffee lovers! Max discount Rp 20,000.'),
  ('WEEKEND25', 'Weekend Special 25%', 'percentage', 25, 40000, 30000, 100, now(), now() + interval '30 days', 'Weekend special! 25% off, max Rp 30,000.'),
  ('HEMAT5K', 'Quick Save Rp 5,000', 'fixed', 5000, 15000, null, 1000, now(), now() + interval '120 days', 'Simple Rp 5,000 discount on any order above Rp 15,000.')
on conflict (code) do nothing;

-- ============================================================
-- 7. SEED DATA: System Notifications
-- ============================================================

insert into public.notifications (user_id, type, title, message) values
  (null, 'system', 'Welcome to Kasir Go!', 'Thank you for using Kasir Go POS. Explore all features to make your cafe operations faster.'),
  (null, 'promo', 'WELCOME10 Voucher Available!', 'Use code WELCOME10 to get 10% off your first order. Min purchase Rp 25,000.'),
  (null, 'system', 'New Feature: Dark Mode', 'You can now switch to dark mode from your profile settings for a comfortable viewing experience.'),
  (null, 'promo', 'Weekend Special!', 'Use code WEEKEND25 for 25% off this weekend. Max discount Rp 30,000. Min purchase Rp 40,000.')
on conflict do nothing;
