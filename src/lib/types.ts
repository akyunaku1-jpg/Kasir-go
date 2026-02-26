export interface MenuItemSize {
  name: string;
  extra_price: number;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  description: string;
  image: string;
  category: string;
  rating: number;
  variants: string[];
  sizes: MenuItemSize[];
  is_active: boolean;
  created_at: string;
}

export interface CartItem {
  menuItem: MenuItem;
  variant: string;
  size: string;
  sizeExtra: number;
  quantity: number;
}

export interface Voucher {
  id: string;
  code: string;
  name: string;
  type: "percentage" | "fixed";
  value: number;
  min_purchase: number;
  max_discount: number | null;
  quota_total: number;
  quota_used: number;
  start_date: string;
  end_date: string;
  description: string;
  is_active: boolean;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  menu_item_name: string;
  menu_item_price: number;
  menu_item_image: string;
  variant: string;
  size: string;
  size_extra: number;
  quantity: number;
}

export interface Order {
  id: string;
  user_id: string;
  subtotal: number;
  voucher_code: string | null;
  voucher_discount: number;
  tax_rate: number;
  tax_amount: number;
  fee: number;
  total: number;
  payment_method: string;
  created_at: string;
  order_items: OrderItem[];
}

export interface Profile {
  id: string;
  name: string;
  role: string;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string | null;
  type: "transaction" | "system" | "promo";
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface EWalletProvider {
  id: string;
  name: string;
  color: string;
  bgColor: string;
  icon: string;
}

export interface SavedAccount {
  email: string;
  name: string;
  role: string;
  accessToken: string;
  refreshToken: string;
}

export type ThemeMode = "light" | "dark" | "system";
export type Category = "All" | string;
