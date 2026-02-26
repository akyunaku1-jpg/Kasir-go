"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Shield,
  LogOut,
  Coffee,
  ChevronRight,
  Bell,
  HelpCircle,
  Info,
  Sun,
  Moon,
  Monitor,
  Package,
  ArrowLeftRight,
  X,
  UserPlus,
  Check,
} from "lucide-react";
import { useAuthStore, useSavedAccountsStore, fetchOrders, getUnreadCount } from "@/store";
import { formatRupiah, cn } from "@/lib/utils";
import { useToastStore } from "@/components/Toast";
import { useThemeStore } from "@/components/ThemeProvider";
import { Skeleton } from "@/components/Skeleton";
import { ThemeMode } from "@/lib/types";
import BottomNav from "@/components/BottomNav";

const themeModes: { id: ThemeMode; label: string; icon: typeof Sun }[] = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
];

export default function ProfilePage() {
  const router = useRouter();
  const { isLoggedIn, email, profile, logout, logoutAndRemove, switchToAccount } = useAuthStore();
  const { accounts, removeAccount } = useSavedAccountsStore();
  const addToast = useToastStore((s) => s.addToast);
  const { mode, setMode } = useThemeStore();
  const [orderCount, setOrderCount] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const [statsLoading, setStatsLoading] = useState(true);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [switchingTo, setSwitchingTo] = useState<string | null>(null);

  const otherAccounts = accounts.filter((a) => a.email !== email);

  useEffect(() => {
    if (!isLoggedIn) { router.replace("/"); return; }
    Promise.all([fetchOrders(), getUnreadCount()]).then(([orders, count]) => {
      setOrderCount(orders.length);
      setTotalRevenue(orders.reduce((s, o) => s + o.total, 0));
      setUnreadNotifs(count);
      setStatsLoading(false);
    });
  }, [isLoggedIn, router]);

  const handleLogout = async () => {
    await logout();
    addToast("Logged out successfully", "info");
    router.replace("/");
  };

  const handleLogoutAndRemove = async () => {
    await logoutAndRemove();
    addToast("Account removed and logged out", "info");
    router.replace("/");
  };

  const handleSwitchTo = async (targetEmail: string) => {
    setSwitchingTo(targetEmail);
    const result = await switchToAccount(targetEmail);
    setSwitchingTo(null);

    if (result.success) {
      setShowSwitcher(false);
      addToast("Switched account!", "success");
      router.refresh();
    } else {
      addToast(result.error || "Failed to switch", "error");
    }
  };

  const handleAddAccount = async () => {
    setShowSwitcher(false);
    await logout();
    router.replace("/?switch=1");
  };

  const handleThemeChange = (newMode: ThemeMode) => {
    setMode(newMode);
    addToast(`${newMode === "system" ? "System" : newMode === "dark" ? "Dark" : "Light"} mode activated`, "success");
  };

  const isOwner = profile?.role === "Owner";

  const menuItems = [
    ...(isOwner
      ? [{ icon: Package, label: "Manage Products", action: () => router.push("/admin/products") }]
      : []),
    {
      icon: Bell,
      label: "Notifications",
      action: () => router.push("/notifications"),
      badge: unreadNotifs > 0 ? String(unreadNotifs) : undefined,
    },
    { icon: HelpCircle, label: "Help & Support", action: () => router.push("/help") },
    { icon: Info, label: "About Kasir Go", action: () => router.push("/about") },
  ];

  return (
    <div className="min-h-dvh bg-cafe-ivory">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary via-primary-light to-primary-dark pt-10 pb-16 px-6 rounded-b-[32px] relative overflow-hidden">
        <div className="absolute top-2 right-2 w-32 h-32 rounded-full bg-white/5" />
        <div className="absolute bottom-4 left-6 w-16 h-16 rounded-full bg-white/5" />
        <div className="flex items-center gap-4 relative z-10 animate-fade-in-up">
          <div className="w-16 h-16 rounded-full bg-white/20 flex items-center justify-center">
            <User size={28} className="text-white" />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-extrabold text-white truncate">{profile?.name || "User"}</h1>
            <div className="flex items-center gap-1.5 text-white/80 text-sm mt-0.5">
              <Mail size={12} className="flex-shrink-0" />
              <span className="truncate">{email || "user@example.com"}</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="badge bg-white/20 text-white text-[10px]">
                <Shield size={10} className="mr-1" />{profile?.role || "Cashier"}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="px-4 -mt-8 pb-24">
        {/* Stats */}
        <div className="grid grid-cols-2 gap-3 mb-6 stagger-children">
          <div className="card text-center">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-2">
              <Coffee size={18} className="text-primary" />
            </div>
            <p className="text-[10px] text-cafe-muted uppercase tracking-wider">Total Orders</p>
            {statsLoading ? <Skeleton className="h-7 w-12 mx-auto mt-1" /> : (
              <p className="text-xl font-extrabold text-cafe-text">{orderCount}</p>
            )}
          </div>
          <div className="card text-center">
            <div className="w-10 h-10 rounded-full bg-cafe-success/10 flex items-center justify-center mx-auto mb-2">
              <Coffee size={18} className="text-cafe-success" />
            </div>
            <p className="text-[10px] text-cafe-muted uppercase tracking-wider">Total Revenue</p>
            {statsLoading ? <Skeleton className="h-7 w-24 mx-auto mt-1" /> : (
              <p className="text-xl font-extrabold text-cafe-text">{formatRupiah(totalRevenue)}</p>
            )}
          </div>
        </div>

        {/* Dark Mode Selector */}
        <div className="card mb-4 animate-fade-in-up" style={{ animationDelay: "100ms" }}>
          <h3 className="text-sm font-bold text-cafe-text mb-3 flex items-center gap-2">
            {mode === "dark" ? <Moon size={16} className="text-primary" /> : <Sun size={16} className="text-primary" />}
            Appearance
          </h3>
          <div className="grid grid-cols-3 gap-2">
            {themeModes.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => handleThemeChange(id)}
                className={cn(
                  "flex flex-col items-center gap-1.5 p-3 rounded-btn border-2 transition-all duration-200",
                  mode === id
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-cafe-border bg-cafe-card text-cafe-muted hover:border-primary/30"
                )}
              >
                <Icon size={18} />
                <span className="text-[11px] font-semibold">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Menu Items */}
        <div className="card p-0 overflow-hidden animate-fade-in-up" style={{ animationDelay: "150ms" }}>
          {menuItems.map(({ icon: Icon, label, action, badge }, index) => (
            <button
              key={label}
              onClick={action}
              className={`w-full flex items-center gap-3 px-4 py-3.5 hover:bg-secondary/50 transition-colors ${
                index < menuItems.length - 1 ? "border-b border-cafe-border/30" : ""
              }`}
            >
              <div className="w-9 h-9 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                <Icon size={16} className="text-cafe-muted" />
              </div>
              <span className="flex-1 text-sm font-semibold text-cafe-text text-left">{label}</span>
              {badge && (
                <span className="w-5 h-5 flex items-center justify-center rounded-full bg-accent text-white text-[10px] font-bold">
                  {badge}
                </span>
              )}
              <ChevronRight size={16} className="text-cafe-muted" />
            </button>
          ))}
        </div>

        {/* Switch Account & Logout */}
        <div className="flex gap-3 mt-4 animate-fade-in-up" style={{ animationDelay: "250ms" }}>
          <button
            onClick={() => setShowSwitcher(true)}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-btn bg-primary/10 text-primary font-bold text-sm hover:bg-primary/15 active:scale-[0.98] transition-all"
          >
            <ArrowLeftRight size={18} /> Switch
          </button>
          <button
            onClick={handleLogout}
            className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-btn bg-red-500/10 text-red-400 font-bold text-sm hover:bg-red-500/15 active:scale-[0.98] transition-all"
          >
            <LogOut size={18} /> Logout
          </button>
        </div>

        <p className="text-center text-[10px] text-cafe-muted/50 mt-6">Kasir Go v1.0 &copy; 2026</p>
      </div>

      <BottomNav />

      {/* ============ Account Switcher Bottom Sheet ============ */}
      {showSwitcher && (
        <div className="fixed inset-0 z-50 flex items-end justify-center">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 animate-fade-in"
            onClick={() => setShowSwitcher(false)}
          />

          {/* Sheet */}
          <div className="relative w-full max-w-md bg-cafe-card rounded-t-3xl p-6 pb-8 animate-slide-up shadow-2xl">
            {/* Handle */}
            <div className="w-10 h-1 rounded-full bg-cafe-border mx-auto mb-5" />

            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-extrabold text-cafe-text">Switch Account</h2>
              <button
                onClick={() => setShowSwitcher(false)}
                className="p-1.5 rounded-full hover:bg-secondary transition-colors"
              >
                <X size={18} className="text-cafe-muted" />
              </button>
            </div>

            {/* Current account */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20 mb-3">
              <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center flex-shrink-0">
                <User size={18} className="text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-cafe-text truncate">{profile?.name || "User"}</p>
                <p className="text-xs text-cafe-muted truncate">{email}</p>
              </div>
              <span className="text-[10px] font-semibold bg-primary/15 text-primary px-2 py-0.5 rounded-full flex items-center gap-1 flex-shrink-0">
                <Check size={10} /> Active
              </span>
            </div>

            {/* Other accounts */}
            {otherAccounts.length > 0 && (
              <div className="space-y-2 mb-4">
                {otherAccounts.map((account) => (
                  <button
                    key={account.email}
                    onClick={() => handleSwitchTo(account.email)}
                    disabled={!!switchingTo}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border-2 border-cafe-border/50 bg-cafe-card hover:border-primary/40 hover:bg-primary/5 transition-all group disabled:opacity-60"
                  >
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center flex-shrink-0">
                      <User size={18} className="text-cafe-muted" />
                    </div>
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-bold text-cafe-text truncate">{account.name}</p>
                      <p className="text-xs text-cafe-muted truncate">{account.email}</p>
                    </div>
                    {switchingTo === account.email ? (
                      <div className="w-5 h-5 border-2 border-primary/30 border-t-primary rounded-full animate-spin flex-shrink-0" />
                    ) : (
                      <>
                        <span className="text-[10px] font-semibold text-cafe-muted bg-secondary px-2 py-0.5 rounded-full flex items-center gap-1 flex-shrink-0">
                          <Shield size={10} />{account.role}
                        </span>
                        <button
                          onClick={(e) => { e.stopPropagation(); removeAccount(account.email); }}
                          className="p-1 rounded-full text-cafe-muted/40 hover:text-red-400 hover:bg-red-500/10 transition-colors opacity-0 group-hover:opacity-100 flex-shrink-0"
                          title="Remove account"
                        >
                          <X size={14} />
                        </button>
                      </>
                    )}
                  </button>
                ))}
              </div>
            )}

            {otherAccounts.length === 0 && (
              <p className="text-sm text-cafe-muted text-center py-3 mb-3">No other accounts saved yet.</p>
            )}

            {/* Add account */}
            <button
              onClick={handleAddAccount}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-btn border-2 border-dashed border-cafe-border text-cafe-muted font-semibold text-sm hover:border-primary/40 hover:text-primary transition-all mb-3"
            >
              <UserPlus size={16} /> Add Account
            </button>

            {/* Log out & remove */}
            <button
              onClick={handleLogoutAndRemove}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-btn text-red-400 font-semibold text-sm hover:bg-red-500/10 transition-all"
            >
              <LogOut size={16} /> Log out {profile?.name || ""}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
