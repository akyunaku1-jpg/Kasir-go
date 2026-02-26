-- ============================================================
-- Kasir Go - Migration V3: Atomic order creation
-- Run this in Supabase SQL Editor AFTER migration-v2.sql
-- ============================================================

-- Single RPC that creates an order, its items, increments voucher
-- usage, and inserts a notification — all in one transaction.
-- If any step fails, the entire transaction rolls back automatically.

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
  -- 1. Insert order
  insert into public.orders (
    id, user_id, subtotal, voucher_code, voucher_discount,
    tax_rate, tax_amount, fee, total, payment_method
  ) values (
    p_order_id, p_user_id, p_subtotal, p_voucher_code, p_voucher_discount,
    p_tax_rate, p_tax_amount, p_fee, p_total, p_payment_method
  );

  -- 2. Insert order items from JSONB array
  insert into public.order_items (
    order_id, menu_item_id, menu_item_name,
    menu_item_price, menu_item_image, variant, quantity
  )
  select
    p_order_id,
    (item->>'menu_item_id')::uuid,
    item->>'menu_item_name',
    (item->>'menu_item_price')::integer,
    coalesce(item->>'menu_item_image', ''),
    item->>'variant',
    (item->>'quantity')::integer
  from jsonb_array_elements(p_items) as item;

  -- 3. Increment voucher usage (only if a voucher was applied)
  if p_voucher_code is not null then
    update public.vouchers
    set quota_used = quota_used + 1
    where code = p_voucher_code and is_active = true;
  end if;

  -- 4. Create transaction notification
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
