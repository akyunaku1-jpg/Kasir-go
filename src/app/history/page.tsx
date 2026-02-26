"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight, Receipt, Search, Calendar,
  RefreshCw,
} from "lucide-react";
import { useAuthStore, fetchOrders } from "@/store";
import { formatRupiah, formatDate, formatTime, cn, getDateOnly } from "@/lib/utils";
import { HistoryCardSkeleton } from "@/components/Skeleton";
import { Order } from "@/lib/types";
import { parsePaymentMethod } from "@/lib/payment";
import BottomNav from "@/components/BottomNav";
import ReportSection from "@/components/ReportSection";

type Tab = "history" | "reports";

export default function HistoryPage() {
  const router = useRouter();
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("history");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const loadOrders = async () => { setIsLoading(true); setOrders(await fetchOrders()); setIsLoading(false); };

  useEffect(() => {
    if (!isLoggedIn) { router.replace("/"); return; }
    loadOrders();
  }, [isLoggedIn, router]);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      const matchesSearch = searchQuery === "" ||
        o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.order_items.some((i) => i.menu_item_name.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchesDate = dateFilter === "" || getDateOnly(o.created_at) === dateFilter;
      return matchesSearch && matchesDate;
    });
  }, [orders, searchQuery, dateFilter]);

  return (
    <div className="min-h-dvh bg-cafe-ivory">
      <div className="sticky-header">
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center justify-between mb-3">
            <h1 className="text-xl font-extrabold text-cafe-text">Transactions</h1>
            <button onClick={loadOrders} className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors text-cafe-muted" title="Refresh">
              <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} />
            </button>
          </div>
          <div className="flex gap-1 p-1 bg-secondary rounded-btn">
            {(["history", "reports"] as Tab[]).map((t) => (
              <button key={t} onClick={() => setActiveTab(t)} className={cn("flex-1 py-2 rounded-lg text-sm font-bold transition-all duration-200", activeTab === t ? "bg-cafe-card text-cafe-text shadow-sm" : "text-cafe-muted")}>
                {t === "history" ? "History" : "Reports"}
              </button>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 px-4 pb-3">
          {activeTab === "history" ? (
            <>
              <div className="relative flex-1">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cafe-muted" />
                <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search transactions..." className="input-field pl-8 py-2 text-xs" />
              </div>
              <div className="relative">
                <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cafe-muted pointer-events-none" />
                <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="input-field pl-8 py-2 text-xs w-36" />
              </div>
            </>
          ) : (
            <>
              <div className="relative flex-1">
                <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cafe-muted pointer-events-none" />
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="input-field pl-8 py-2 text-xs" placeholder="From" />
              </div>
              <div className="relative flex-1">
                <Calendar size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-cafe-muted pointer-events-none" />
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="input-field pl-8 py-2 text-xs" placeholder="To" />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="page-content pt-3">
        {activeTab === "history" ? (
          isLoading ? <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <HistoryCardSkeleton key={i} />)}</div>
          : filteredOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-cafe-muted animate-fade-in">
              <Receipt size={48} strokeWidth={1.2} className="mb-3 opacity-30" />
              <p className="font-semibold">No transactions yet</p>
              <p className="text-xs mt-1">{orders.length === 0 ? "Complete your first order to see it here" : "No results match your search"}</p>
            </div>
          ) : (
            <div className="space-y-3 stagger-children">
              {filteredOrders.map((order) => {
                const pm = parsePaymentMethod(order.payment_method);
                return (
                  <div key={order.id} onClick={() => router.push(`/payment-success?id=${order.id}`)} className="card cursor-pointer flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <Receipt size={18} className="text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="text-xs text-cafe-muted">{formatDate(order.created_at)} &bull; {formatTime(order.created_at)}</p>
                      </div>
                      <p className="text-sm font-semibold text-cafe-text truncate mt-0.5">
                        {order.order_items.map((i) => `${i.menu_item_name} x${i.quantity}`).join(", ")}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-sm font-bold text-primary">{formatRupiah(order.total)}</span>
                        <PaymentBadge type={pm.type} label={pm.label} color={pm.provider?.color} />
                      </div>
                    </div>
                    <ChevronRight size={18} className="text-cafe-muted flex-shrink-0" />
                  </div>
                );
              })}
            </div>
          )
        ) : (
          <ReportSection orders={orders} dateFrom={dateFrom} dateTo={dateTo} />
        )}
      </div>
      <BottomNav />
    </div>
  );
}

function PaymentBadge({
  type, label, color,
}: {
  type: "cash" | "debit" | "ewallet"; label: string; color?: string;
}) {
  const badgeColor = type === "cash" ? "bg-primary/10 text-primary"
    : type === "debit" ? "bg-accent/10 text-accent" : "";

  return (
    <span
      className={cn(
        "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold leading-tight",
        type !== "ewallet" && badgeColor
      )}
      style={type === "ewallet" ? { backgroundColor: (color ?? "#108EE9") + "15", color: color ?? "#108EE9" } : undefined}
    >
      {label}
    </span>
  );
}
