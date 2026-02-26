"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, ShoppingBag, Coffee, Bell } from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore, useCartStore, useMenuStore, getUnreadCount } from "@/store";
import { useDragScroll } from "@/hooks/useDragScroll";
import MenuCard from "@/components/MenuCard";
import { MenuGridSkeleton } from "@/components/Skeleton";
import BottomNav from "@/components/BottomNav";

export default function MenuPage() {
  const router = useRouter();
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const profile = useAuthStore((s) => s.profile);
  const itemCount = useCartStore((s) => s.getItemCount());
  const { items: menuItems, categories, isLoading: menuLoading, fetchMenu } = useMenuStore();

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [prevCount, setPrevCount] = useState(itemCount);
  const [badgePulse, setBadgePulse] = useState(false);
  const [unreadNotifs, setUnreadNotifs] = useState(0);
  const { ref: tabsRef, edges, handlers: tabsHandlers } = useDragScroll();

  useEffect(() => {
    if (!isLoggedIn) { router.replace("/"); return; }
    fetchMenu();
    getUnreadCount().then(setUnreadNotifs);
  }, [isLoggedIn, router, fetchMenu]);

  useEffect(() => {
    if (itemCount > prevCount) {
      setBadgePulse(true);
      const timer = setTimeout(() => setBadgePulse(false), 300);
      setPrevCount(itemCount);
      return () => clearTimeout(timer);
    }
    setPrevCount(itemCount);
  }, [itemCount, prevCount]);

  const filteredItems = useMemo(() => {
    return menuItems.filter((item) => {
      const matchesSearch = search === "" || item.name.toLowerCase().includes(search.toLowerCase()) || item.description.toLowerCase().includes(search.toLowerCase());
      const matchesCategory = activeCategory === "All" || item.category === activeCategory;
      return matchesSearch && matchesCategory;
    });
  }, [search, activeCategory, menuItems]);

  const getGreeting = () => {
    const h = new Date().getHours();
    return h < 12 ? "Good Morning" : h < 17 ? "Good Afternoon" : "Good Evening";
  };

  return (
    <div className="min-h-dvh bg-cafe-ivory">
      <div className="sticky-header">
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <div>
              <p className="text-xs text-cafe-muted">{getGreeting()}</p>
              <h1 className="text-xl font-extrabold text-cafe-text flex items-center gap-2">
                <Coffee size={20} className="text-primary" />
                {profile?.name || "Kasir Go"}
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => router.push("/notifications")} className="relative w-10 h-10 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors text-cafe-muted">
                <Bell size={18} />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 w-4 h-4 flex items-center justify-center rounded-full bg-accent text-white text-[8px] font-bold">{unreadNotifs > 9 ? "9+" : unreadNotifs}</span>
                )}
              </button>
              <button onClick={() => router.push("/cart")} className="relative w-10 h-10 flex items-center justify-center rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors">
                <ShoppingBag size={20} />
                {itemCount > 0 && (
                  <span className={cn("absolute -top-1 -right-1 w-5 h-5 flex items-center justify-center rounded-full bg-accent text-white text-[10px] font-bold", badgePulse && "animate-pulse-badge")}>
                    {itemCount > 99 ? "99+" : itemCount}
                  </span>
                )}
              </button>
            </div>
          </div>
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-cafe-muted" />
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search menu..." className="input-field pl-9 py-2.5 text-sm" />
          </div>
        </div>
        <div className="relative">
          <div
            ref={tabsRef}
            {...tabsHandlers}
            className="flex gap-2 px-4 pb-3 overflow-x-auto no-scrollbar scroll-smooth"
          >
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={cn(
                  "px-4 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all duration-200",
                  activeCategory === cat
                    ? "bg-primary text-white shadow-sm"
                    : "bg-secondary text-cafe-muted hover:bg-secondary-dark"
                )}
              >
                {cat}
              </button>
            ))}
          </div>
          {/* Left fade */}
          <div
            className={cn(
              "pointer-events-none absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-cafe-ivory to-transparent transition-opacity duration-200",
              edges.canScrollLeft ? "opacity-100" : "opacity-0"
            )}
          />
          {/* Right fade */}
          <div
            className={cn(
              "pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-cafe-ivory to-transparent transition-opacity duration-200",
              edges.canScrollRight ? "opacity-100" : "opacity-0"
            )}
          />
        </div>
      </div>

      <div className="page-content pt-3">
        {menuLoading ? (
          <MenuGridSkeleton count={6} />
        ) : filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-cafe-muted animate-fade-in">
            <Search size={48} strokeWidth={1.5} className="mb-3 opacity-40" />
            <p className="font-semibold">No menu found</p>
            <p className="text-xs mt-1">Try a different search or category</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 stagger-children">
            {filteredItems.map((item) => <MenuCard key={item.id} item={item} />)}
          </div>
        )}
      </div>

      <BottomNav />
    </div>
  );
}
