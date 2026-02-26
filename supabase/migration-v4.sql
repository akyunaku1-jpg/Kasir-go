-- ============================================================
-- Kasir Go - Migration V4: Drink Sizes with Pricing
-- Run this in Supabase SQL Editor AFTER migration-v3.sql
-- ============================================================

-- 1. Drop old sizes column if it was text[] from a previous attempt
alter table public.menu_items drop column if exists sizes;

-- 2. Add sizes as jsonb (array of {name, extra_price})
alter table public.menu_items
  add column sizes jsonb not null default '[]';

-- 3. Add size + size_extra columns to order_items
alter table public.order_items
  add column if not exists size text not null default '';
alter table public.order_items
  add column if not exists size_extra integer not null default 0;

-- 4. Populate sizes for drink categories
--    price = base price (Small), Regular +4000, Large +8000
update public.menu_items
set sizes = '[{"name":"Small","extra_price":0},{"name":"Regular","extra_price":4000},{"name":"Large","extra_price":8000}]'::jsonb
where category in ('Coffee', 'Non-Coffee', 'Tea');

-- 5. Update create_order_tx to handle size + size_extra
create or replace function public.create_order_tx(
  p_order_id text,
  p_user_id uuid,
  p_subtotal integer,
  p_voucher_code text,
  p_voucher_discount integer,
  p_tax_rate numeric,
  p_tax_amount integer,
  p_fee integer,
  p_total integer,
  p_payment_method text,
  p_items jsonb
)
returns void as $$
begin
  insert into public.orders (
    id, user_id, subtotal, voucher_code, voucher_discount,
    tax_rate, tax_amount, fee, total, payment_method
  ) values (
    p_order_id, p_user_id, p_subtotal, p_voucher_code, p_voucher_discount,
    p_tax_rate, p_tax_amount, p_fee, p_total, p_payment_method
  );

  insert into public.order_items (
    order_id, menu_item_id, menu_item_name,
    menu_item_price, menu_item_image, variant, size, size_extra, quantity
  )
  select
    p_order_id,
    (item->>'menu_item_id')::uuid,
    item->>'menu_item_name',
    (item->>'menu_item_price')::integer,
    coalesce(item->>'menu_item_image', ''),
    item->>'variant',
    coalesce(item->>'size', ''),
    coalesce((item->>'size_extra')::integer, 0),
    (item->>'quantity')::integer
  from jsonb_array_elements(p_items) as item;

  if p_voucher_code is not null then
    update public.vouchers
    set quota_used = quota_used + 1
    where code = p_voucher_code and is_active = true;
  end if;

  insert into public.notifications (user_id, type, title, message)
  values (
    p_user_id,
    'transaction',
    'Payment Successful',
    'Order ' || p_order_id || ' - Rp ' ||
      to_char(p_total, 'FM999G999G999') || ' paid via ' || p_payment_method || '.'
  );
end;
$$ language plpgsql security definer;
