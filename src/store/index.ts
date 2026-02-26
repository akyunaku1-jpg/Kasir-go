"use client";

import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { persist } from "zustand/middleware";
import { CartItem, MenuItem, MenuItemSize, Order, Profile, SavedAccount, Voucher, Notification } from "@/lib/types";
import { generateTransactionId } from "@/lib/utils";

// ============================================================
// Saved Accounts Store (persisted to localStorage)
// ============================================================

interface SavedAccountsState {
  accounts: SavedAccount[];
  saveAccount: (account: SavedAccount) => void;
  removeAccount: (email: string) => void;
  getOtherAccounts: (currentEmail: string | null) => SavedAccount[];
}

export const useSavedAccountsStore = create<SavedAccountsState>()(
  persist(
    (set, get) => ({
      accounts: [],

      saveAccount: (account) => {
        const others = get().accounts.filter((a) => a.email !== account.email);
        set({ accounts: [account, ...others].slice(0, 5) });
      },

      removeAccount: (email) => {
        set({ accounts: get().accounts.filter((a) => a.email !== email) });
      },

      getOtherAccounts: (currentEmail) => {
        return get().accounts.filter((a) => a.email !== currentEmail);
      },
    }),
    { name: "kasir-saved-accounts" }
  )
);

// ============================================================
// Auth Store
// ============================================================

interface AuthState {
  isLoggedIn: boolean;
  userId: string | null;
  email: string | null;
  profile: Profile | null;
  isLoading: boolean;
  initialize: () => void;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  register: (name: string, email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  logoutAndRemove: () => Promise<void>;
  switchToAccount: (email: string) => Promise<{ success: boolean; error?: string }>;
}

async function snapshotCurrentSession() {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", session.user.id)
    .single();
  if (profile) {
    useSavedAccountsStore.getState().saveAccount({
      email: session.user.email ?? "",
      name: profile.name,
      role: profile.role,
      accessToken: session.access_token,
      refreshToken: session.refresh_token,
    });
  }
}

export const useAuthStore = create<AuthState>()((set) => ({
  isLoggedIn: false,
  userId: null,
  email: null,
  profile: null,
  isLoading: true,

  initialize: () => {
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();
        set({
          isLoggedIn: true,
          userId: session.user.id,
          email: session.user.email ?? null,
          profile: profile ?? null,
          isLoading: false,
        });
        // Keep saved account tokens fresh
        await snapshotCurrentSession();
      } else {
        set({ isLoading: false });
      }
    });

    supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === "SIGNED_IN" && session?.user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("*")
          .eq("id", session.user.id)
          .single();
        set({
          isLoggedIn: true,
          userId: session.user.id,
          email: session.user.email ?? null,
          profile: profile ?? null,
          isLoading: false,
        });
      } else if (event === "SIGNED_OUT") {
        set({ isLoggedIn: false, userId: null, email: null, profile: null });
      }
    });
  },

  login: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { success: false, error: error.message };
    // Save session tokens for future instant switch
    await snapshotCurrentSession();
    return { success: true };
  },

  register: async (name, email, password) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    });
    if (error) return { success: false, error: error.message };
    if (data.user?.identities && data.user.identities.length === 0) {
      return { success: false, error: "Email already registered" };
    }
    if (!data.session) {
      return { success: false, error: "Please check your email to confirm, or ask admin to disable email confirmation." };
    }
    await snapshotCurrentSession();
    return { success: true };
  },

  logout: async () => {
    await supabase.auth.signOut();
    set({ isLoggedIn: false, userId: null, email: null, profile: null });
  },

  logoutAndRemove: async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user.email) {
      useSavedAccountsStore.getState().removeAccount(session.user.email);
    }
    await supabase.auth.signOut();
    set({ isLoggedIn: false, userId: null, email: null, profile: null });
  },

  switchToAccount: async (targetEmail) => {
    const saved = useSavedAccountsStore.getState().accounts.find((a) => a.email === targetEmail);
    if (!saved) return { success: false, error: "Account not found" };

    // Save current session before switching
    await snapshotCurrentSession();

    // Restore target session
    const { error } = await supabase.auth.setSession({
      access_token: saved.accessToken,
      refresh_token: saved.refreshToken,
    });

    if (error) {
      // Token expired — remove stale account
      useSavedAccountsStore.getState().removeAccount(targetEmail);
      return { success: false, error: "Session expired. Please log in again." };
    }

    // Refresh saved tokens with the new ones
    await snapshotCurrentSession();
    return { success: true };
  },
}));

// ============================================================
// Menu Store
// ============================================================

/** Normalize sizes from DB — handles jsonb objects, plain strings, or null */
function normalizeSizes(raw: unknown): MenuItemSize[] {
  if (!raw || !Array.isArray(raw)) return [];
  return raw.map((s) => {
    if (typeof s === "object" && s !== null && "name" in s) {
      return { name: String(s.name), extra_price: Number(s.extra_price) || 0 };
    }
    if (typeof s === "string") {
      return { name: s, extra_price: 0 };
    }
    return { name: String(s), extra_price: 0 };
  });
}

interface MenuState {
  items: MenuItem[];
  categories: string[];
  isLoading: boolean;
  hasFetched: boolean;
  fetchMenu: () => Promise<void>;
  getItemById: (id: string) => MenuItem | undefined;
}

export const useMenuStore = create<MenuState>()((set, get) => ({
  items: [],
  categories: ["All"],
  isLoading: false,
  hasFetched: false,

  fetchMenu: async () => {
    if (get().hasFetched) return;
    set({ isLoading: true });
    const { data, error } = await supabase
      .from("menu_items")
      .select("*")
      .eq("is_active", true)
      .order("category")
      .order("name");
    if (error) {
      set({ isLoading: false });
      return;
    }
    if (data) {
      const normalized = data.map((i: Record<string, unknown>) => ({
        ...i,
        sizes: normalizeSizes(i.sizes),
      })) as MenuItem[];
      const cats = [...new Set(normalized.map((i) => i.category))];
      set({ items: normalized, categories: ["All", ...cats], isLoading: false, hasFetched: true });
    }
  },

  getItemById: (id) => get().items.find((i) => i.id === id),
}));

// ============================================================
// Cart Store (with voucher & tax)
// ============================================================

const TAX_RATE = 10;

function matchesCartKey(i: CartItem, menuItemId: string, variant: string, size: string) {
  return i.menuItem.id === menuItemId && i.variant === variant && i.size === size;
}

interface CartState {
  items: CartItem[];
  appliedVoucher: Voucher | null;
  voucherDiscount: number;
  addItem: (menuItem: MenuItem, variant: string, size: string, sizeExtra: number, quantity: number) => void;
  removeItem: (menuItemId: string, variant: string, size: string) => void;
  updateQuantity: (menuItemId: string, variant: string, size: string, quantity: number) => void;
  clearCart: () => void;
  applyVoucher: (code: string) => Promise<{ success: boolean; error?: string }>;
  removeVoucher: () => void;
  getSubtotal: () => number;
  getVoucherDiscount: () => number;
  getSubtotalAfterDiscount: () => number;
  getTaxRate: () => number;
  getTaxAmount: () => number;
  getFee: () => number;
  getTotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartState>()((set, get) => ({
  items: [],
  appliedVoucher: null,
  voucherDiscount: 0,

  addItem: (menuItem, variant, size, sizeExtra, quantity) => {
    const { items } = get();
    const existing = items.find((i) => matchesCartKey(i, menuItem.id, variant, size));
    if (existing) {
      set({
        items: items.map((i) =>
          matchesCartKey(i, menuItem.id, variant, size)
            ? { ...i, quantity: i.quantity + quantity }
            : i
        ),
      });
    } else {
      set({ items: [...items, { menuItem, variant, size, sizeExtra, quantity }] });
    }
    const voucher = get().appliedVoucher;
    if (voucher) recalcVoucher(get, set, voucher);
  },

  removeItem: (menuItemId, variant, size) => {
    set({ items: get().items.filter((i) => !matchesCartKey(i, menuItemId, variant, size)) });
    const voucher = get().appliedVoucher;
    if (voucher) recalcVoucher(get, set, voucher);
  },

  updateQuantity: (menuItemId, variant, size, quantity) => {
    if (quantity <= 0) {
      get().removeItem(menuItemId, variant, size);
      return;
    }
    set({
      items: get().items.map((i) =>
        matchesCartKey(i, menuItemId, variant, size) ? { ...i, quantity } : i
      ),
    });
    const voucher = get().appliedVoucher;
    if (voucher) recalcVoucher(get, set, voucher);
  },

  clearCart: () => set({ items: [], appliedVoucher: null, voucherDiscount: 0 }),

  applyVoucher: async (code) => {
    const { data: voucher, error } = await supabase
      .from("vouchers")
      .select("*")
      .eq("code", code.toUpperCase().trim())
      .eq("is_active", true)
      .single();

    if (error || !voucher) return { success: false, error: "Invalid voucher code" };

    const now = new Date();
    if (new Date(voucher.start_date) > now) return { success: false, error: "Voucher is not yet active" };
    if (new Date(voucher.end_date) < now) return { success: false, error: "Voucher has expired" };
    if (voucher.quota_used >= voucher.quota_total) return { success: false, error: "Voucher quota exhausted" };

    const subtotal = get().getSubtotal();
    if (subtotal < voucher.min_purchase) {
      return { success: false, error: `Minimum purchase Rp ${voucher.min_purchase.toLocaleString("id-ID")}` };
    }

    let discount = 0;
    if (voucher.type === "percentage") {
      discount = Math.floor(subtotal * voucher.value / 100);
      if (voucher.max_discount && discount > voucher.max_discount) {
        discount = voucher.max_discount;
      }
    } else {
      discount = voucher.value;
    }

    set({ appliedVoucher: voucher as Voucher, voucherDiscount: Math.min(discount, subtotal) });
    return { success: true };
  },

  removeVoucher: () => set({ appliedVoucher: null, voucherDiscount: 0 }),

  getSubtotal: () => get().items.reduce((s, i) => s + (i.menuItem.price + (i.sizeExtra || 0)) * i.quantity, 0),
  getVoucherDiscount: () => get().voucherDiscount,
  getSubtotalAfterDiscount: () => get().getSubtotal() - get().voucherDiscount,
  getTaxRate: () => TAX_RATE,
  getTaxAmount: () => Math.floor(get().getSubtotalAfterDiscount() * TAX_RATE / 100),
  getFee: () => (get().getSubtotal() > 0 ? 2000 : 0),
  getTotal: () => get().getSubtotalAfterDiscount() + get().getTaxAmount() + get().getFee(),
  getItemCount: () => get().items.reduce((s, i) => s + i.quantity, 0),
}));

function recalcVoucher(
  get: () => CartState,
  set: (state: Partial<CartState>) => void,
  voucher: Voucher
) {
  const subtotal = get().getSubtotal();
  if (subtotal < voucher.min_purchase) {
    set({ appliedVoucher: null, voucherDiscount: 0 });
    return;
  }
  let discount = 0;
  if (voucher.type === "percentage") {
    discount = Math.floor(subtotal * voucher.value / 100);
    if (voucher.max_discount && discount > voucher.max_discount) discount = voucher.max_discount;
  } else {
    discount = voucher.value;
  }
  set({ voucherDiscount: Math.min(discount, subtotal) });
}

// ============================================================
// Order helpers
// ============================================================

export async function createOrder(
  userId: string,
  items: CartItem[],
  subtotal: number,
  voucherCode: string | null,
  voucherDiscount: number,
  taxRate: number,
  taxAmount: number,
  fee: number,
  total: number,
  paymentMethod: string
): Promise<{ success: boolean; orderId?: string; error?: string }> {
  const orderId = generateTransactionId();

  const itemsPayload = items.map((item) => ({
    menu_item_id: item.menuItem.id,
    menu_item_name: item.menuItem.name,
    menu_item_price: item.menuItem.price,
    menu_item_image: item.menuItem.image,
    variant: item.variant,
    size: item.size,
    size_extra: item.sizeExtra || 0,
    quantity: item.quantity,
  }));

  const { error } = await supabase.rpc("create_order_tx", {
    p_order_id: orderId,
    p_user_id: userId,
    p_subtotal: subtotal,
    p_voucher_code: voucherCode,
    p_voucher_discount: voucherDiscount,
    p_tax_rate: taxRate,
    p_tax_amount: taxAmount,
    p_fee: fee,
    p_total: total,
    p_payment_method: paymentMethod,
    p_items: itemsPayload,
  });

  if (error) return { success: false, error: error.message };
  return { success: true, orderId };
}

export async function fetchOrders(): Promise<Order[]> {
  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .order("created_at", { ascending: false });
  return (data as Order[]) ?? [];
}

export async function fetchOrderById(id: string): Promise<Order | null> {
  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .single();
  return (data as Order) ?? null;
}

// ============================================================
// Notification helpers
// ============================================================

export async function fetchNotifications(): Promise<Notification[]> {
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);
  return (data as Notification[]) ?? [];
}

export async function markNotificationRead(id: string) {
  await supabase.from("notifications").update({ is_read: true }).eq("id", id);
}

export async function markAllNotificationsRead(userId: string) {
  await supabase
    .from("notifications")
    .update({ is_read: true })
    .eq("user_id", userId)
    .eq("is_read", false);
}

export async function deleteNotification(id: string) {
  await supabase.from("notifications").delete().eq("id", id);
}

export async function getUnreadCount(): Promise<number> {
  const { count } = await supabase
    .from("notifications")
    .select("*", { count: "exact", head: true })
    .eq("is_read", false);
  return count ?? 0;
}

export async function submitSupportTicket(
  userId: string,
  subject: string,
  category: string,
  description: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase.from("support_tickets").insert({
    user_id: userId,
    subject,
    category,
    description,
  });
  if (error) return { success: false, error: error.message };
  return { success: true };
}

// ============================================================
// Admin: Menu Item Management (Owner only)
// ============================================================

export type MenuItemPayload = Omit<MenuItem, "id" | "created_at">;

export async function fetchAllMenuItems(): Promise<MenuItem[]> {
  const { data, error } = await supabase
    .from("menu_items")
    .select("*")
    .order("category")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []).map((i: Record<string, unknown>) => ({
    ...i,
    sizes: normalizeSizes(i.sizes),
  })) as MenuItem[];
}

export async function createMenuItem(
  payload: MenuItemPayload
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase.from("menu_items").insert(payload);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function updateMenuItem(
  id: string,
  payload: Partial<MenuItemPayload>
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("menu_items")
    .update(payload)
    .eq("id", id);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function deleteMenuItem(
  id: string
): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase
    .from("menu_items")
    .delete()
    .eq("id", id);
  if (error) return { success: false, error: error.message };
  return { success: true };
}
