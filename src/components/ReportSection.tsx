"use client";

import { useMemo } from "react";
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Receipt,
  Banknote,
  CreditCard,
  Wallet,
  Download,
  Crown,
  Clock,
  BarChart3,
  Layers,
  Printer,
} from "lucide-react";
import { formatRupiah, formatShortDate, formatTime, getDateOnly, getHour, cn } from "@/lib/utils";
import { parsePaymentMethod, EWALLET_PROVIDERS } from "@/lib/payment";
import { Order } from "@/lib/types";
import { useToastStore } from "@/components/Toast";

interface ReportSectionProps {
  orders: Order[];
  dateFrom: string;
  dateTo: string;
}

export default function ReportSection({ orders, dateFrom, dateTo }: ReportSectionProps) {
  const addToast = useToastStore((s) => s.addToast);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const d = getDateOnly(o.created_at);
      if (dateFrom && d < dateFrom) return false;
      if (dateTo && d > dateTo) return false;
      return true;
    });
  }, [orders, dateFrom, dateTo]);

  const stats = useMemo(() => {
    const revenue = filtered.reduce((s, o) => s + o.total, 0);
    const count = filtered.length;
    const items = filtered.reduce((s, o) => s + o.order_items.reduce((a, i) => a + i.quantity, 0), 0);
    const avg = count > 0 ? revenue / count : 0;
    const totalDiscount = filtered.reduce((s, o) => s + (o.voucher_discount || 0), 0);
    const totalTax = filtered.reduce((s, o) => s + (o.tax_amount || 0), 0);
    return { revenue, count, items, avg, totalDiscount, totalTax };
  }, [filtered]);

  const paymentBreakdown = useMemo(() => {
    const cash = { count: 0, revenue: 0 };
    const debit = { count: 0, revenue: 0 };
    const ewallet = { count: 0, revenue: 0 };
    const byProvider: Record<string, { count: number; revenue: number }> = {};

    for (const o of filtered) {
      const p = parsePaymentMethod(o.payment_method);
      if (p.type === "cash") { cash.count++; cash.revenue += o.total; }
      else if (p.type === "debit") { debit.count++; debit.revenue += o.total; }
      else if (p.type === "ewallet") {
        ewallet.count++; ewallet.revenue += o.total;
        const pid = p.providerId ?? "unknown";
        if (!byProvider[pid]) byProvider[pid] = { count: 0, revenue: 0 };
        byProvider[pid].count++; byProvider[pid].revenue += o.total;
      }
    }
    return { cash, debit, ewallet, byProvider, total: filtered.length };
  }, [filtered]);

  const bestSellers = useMemo(() => {
    const map = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const o of filtered) {
      for (const item of o.order_items) {
        const existing = map.get(item.menu_item_name);
        const itemRevenue = (item.menu_item_price + (item.size_extra || 0)) * item.quantity;
        if (existing) {
          existing.quantity += item.quantity;
          existing.revenue += itemRevenue;
        } else {
          map.set(item.menu_item_name, { name: item.menu_item_name, quantity: item.quantity, revenue: itemRevenue });
        }
      }
    }
    return [...map.values()].sort((a, b) => b.quantity - a.quantity).slice(0, 5);
  }, [filtered]);

  const categoryBreakdown = useMemo(() => {
    const catMap = new Map<string, { count: number; revenue: number; items: number }>();
    const itemCategories = new Map<string, string>();

    for (const o of filtered) {
      for (const item of o.order_items) {
        if (!itemCategories.has(item.menu_item_id)) {
          itemCategories.set(item.menu_item_id, "Other");
        }
      }
    }

    for (const o of filtered) {
      for (const item of o.order_items) {
        const itemRev = (item.menu_item_price + (item.size_extra || 0)) * item.quantity;
        const menuItemName = item.menu_item_name;
        const cat = inferCategory(menuItemName, item.menu_item_price);
        const existing = catMap.get(cat);
        if (existing) {
          existing.count++;
          existing.revenue += itemRev;
          existing.items += item.quantity;
        } else {
          catMap.set(cat, { count: 1, revenue: itemRev, items: item.quantity });
        }
      }
    }

    const totalRev = [...catMap.values()].reduce((s, c) => s + c.revenue, 0);
    return [...catMap.entries()]
      .map(([name, data]) => ({ name, ...data, pct: totalRev > 0 ? (data.revenue / totalRev) * 100 : 0 }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [filtered]);

  const peakHours = useMemo(() => {
    const hours = Array.from({ length: 24 }, (_, i) => ({ hour: i, count: 0, revenue: 0 }));
    for (const o of filtered) {
      const h = getHour(o.created_at);
      hours[h].count++;
      hours[h].revenue += o.total;
    }
    const activeHours = hours.filter((h) => h.count > 0);
    const maxCount = Math.max(...hours.map((h) => h.count), 1);
    return { hours, activeHours, maxCount };
  }, [filtered]);

  const dailyRevenue = useMemo(() => {
    const map = new Map<string, { date: string; revenue: number; count: number }>();
    for (const o of filtered) {
      const d = getDateOnly(o.created_at);
      const existing = map.get(d);
      if (existing) { existing.revenue += o.total; existing.count++; }
      else map.set(d, { date: d, revenue: o.total, count: 1 });
    }
    const days = [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
    const maxRev = Math.max(...days.map((d) => d.revenue), 1);
    return { days, maxRev };
  }, [filtered]);

  const handleExport = () => {
    if (filtered.length === 0) { addToast("No data to export", "error"); return; }

    const summaryLines = [
      "KASIR GO - SALES REPORT",
      `Period: ${dateFrom || "All"} to ${dateTo || "All"}`,
      `Generated: ${new Date().toISOString().split("T")[0]}`,
      "",
      "SUMMARY",
      `Total Revenue,${stats.revenue}`,
      `Total Transactions,${stats.count}`,
      `Total Items Sold,${stats.items}`,
      `Average Order Value,${Math.round(stats.avg)}`,
      `Total Discounts,${stats.totalDiscount}`,
      `Total Tax,${stats.totalTax}`,
      "",
      "PAYMENT BREAKDOWN",
      `Cash,${paymentBreakdown.cash.count},${paymentBreakdown.cash.revenue}`,
      `Debit Card,${paymentBreakdown.debit.count},${paymentBreakdown.debit.revenue}`,
      `E-Wallet,${paymentBreakdown.ewallet.count},${paymentBreakdown.ewallet.revenue}`,
      "",
      "BEST SELLERS",
      "Item,Qty Sold,Revenue",
      ...bestSellers.map((b) => `${b.name},${b.quantity},${b.revenue}`),
      "",
      "TRANSACTIONS",
      "Transaction ID,Date,Time,Items,Subtotal,Voucher Discount,Tax,Fee,Total,Payment Method",
      ...filtered.map((o) => {
        const p = parsePaymentMethod(o.payment_method);
        return [
          o.id,
          getDateOnly(o.created_at),
          formatTime(o.created_at),
          `"${o.order_items.map((i) => `${i.menu_item_name} x${i.quantity}`).join(", ")}"`,
          o.subtotal,
          o.voucher_discount,
          o.tax_amount,
          o.fee,
          o.total,
          p.label,
        ].join(",");
      }),
    ];

    const csv = summaryLines.join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `kasirgo-report-${dateFrom || "all"}-to-${dateTo || "all"}.csv`;
    a.click();
    addToast("Report exported successfully", "success");
  };

  const handlePrint = () => {
    window.print();
  };

  const dateLabel = dateFrom || dateTo
    ? `${dateFrom || "..."} — ${dateTo || "..."}`
    : "All Time";

  if (filtered.length === 0) {
    return (
      <div className="space-y-4 animate-fade-in">
        <div className="flex flex-col items-center justify-center py-20 text-cafe-muted">
          <BarChart3 size={48} strokeWidth={1.2} className="mb-3 opacity-30" />
          <p className="font-semibold">No report data</p>
          <p className="text-xs mt-1">
            {orders.length === 0 ? "Complete orders to generate reports" : "No transactions in selected date range"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 animate-fade-in">
      {/* Period Label */}
      <div className="text-center">
        <p className="text-[10px] text-cafe-muted uppercase tracking-wider font-bold">Report Period</p>
        <p className="text-sm font-bold text-cafe-text">{dateLabel}</p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 stagger-children">
        {[
          { icon: DollarSign, color: "primary", label: "Total Revenue", val: formatRupiah(stats.revenue) },
          { icon: Receipt, color: "accent", label: "Transactions", val: String(stats.count) },
          { icon: ShoppingBag, color: "cafe-success", label: "Items Sold", val: String(stats.items) },
          { icon: TrendingUp, color: "amber-500", label: "Avg. Order", val: formatRupiah(Math.round(stats.avg)) },
        ].map(({ icon: Icon, color, label, val }) => (
          <div key={label} className="card text-center">
            <div className={`w-10 h-10 rounded-full bg-${color}/10 flex items-center justify-center mx-auto mb-2`}>
              <Icon size={20} className={`text-${color}`} />
            </div>
            <p className="text-xs text-cafe-muted">{label}</p>
            <p className="text-lg font-extrabold text-cafe-text mt-0.5">{val}</p>
          </div>
        ))}
      </div>

      {/* Additional Quick Stats */}
      <div className="card">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-red-500/10 flex items-center justify-center flex-shrink-0">
              <DollarSign size={14} className="text-red-500" />
            </div>
            <div>
              <p className="text-[10px] text-cafe-muted">Total Discounts</p>
              <p className="text-xs font-bold text-cafe-text">{formatRupiah(stats.totalDiscount)}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
              <Receipt size={14} className="text-blue-500" />
            </div>
            <div>
              <p className="text-[10px] text-cafe-muted">Total Tax</p>
              <p className="text-xs font-bold text-cafe-text">{formatRupiah(stats.totalTax)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Daily Revenue Chart */}
      {dailyRevenue.days.length > 1 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <BarChart3 size={16} className="text-primary" />
            <h3 className="text-sm font-bold text-cafe-text">Daily Revenue</h3>
          </div>
          <div className="flex items-end gap-1 h-32 overflow-x-auto no-scrollbar pb-5 relative">
            {dailyRevenue.days.map((day) => {
              const heightPct = (day.revenue / dailyRevenue.maxRev) * 100;
              return (
                <div key={day.date} className="flex flex-col items-center gap-1 flex-1 min-w-[28px] group relative">
                  <div className="w-full flex flex-col items-center justify-end h-24">
                    <div
                      className="w-full max-w-[24px] rounded-t-md bg-primary/80 hover:bg-primary transition-colors cursor-pointer relative"
                      style={{ height: `${Math.max(heightPct, 4)}%` }}
                    >
                      <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-cafe-card border border-cafe-border text-[8px] text-cafe-text font-bold px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                        {formatRupiah(day.revenue)}
                        <br />
                        {day.count} orders
                      </div>
                    </div>
                  </div>
                  <span className="text-[8px] text-cafe-muted whitespace-nowrap absolute -bottom-1">
                    {formatShortDate(day.date + "T00:00:00")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Best Sellers */}
      {bestSellers.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <Crown size={16} className="text-amber-500" />
            <h3 className="text-sm font-bold text-cafe-text">Best Sellers</h3>
          </div>
          <div className="space-y-2.5">
            {bestSellers.map((item, idx) => {
              const maxQty = bestSellers[0].quantity;
              const pct = maxQty > 0 ? (item.quantity / maxQty) * 100 : 0;
              return (
                <div key={item.name} className="flex items-center gap-2.5">
                  <div className={cn(
                    "w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-extrabold",
                    idx === 0 ? "bg-amber-500 text-white" :
                    idx === 1 ? "bg-gray-400 text-white" :
                    idx === 2 ? "bg-amber-700 text-white" :
                    "bg-secondary text-cafe-muted"
                  )}>
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className="text-xs font-semibold text-cafe-text truncate">{item.name}</span>
                      <span className="text-[10px] text-cafe-muted flex-shrink-0 ml-2">{item.quantity}x</span>
                    </div>
                    <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="text-[10px] font-semibold text-amber-600 mt-0.5">{formatRupiah(item.revenue)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Category Breakdown */}
      {categoryBreakdown.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <Layers size={16} className="text-accent" />
            <h3 className="text-sm font-bold text-cafe-text">Sales by Category</h3>
          </div>
          <div className="space-y-2.5">
            {categoryBreakdown.map((cat) => (
              <div key={cat.name} className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
                  <Layers size={14} className="text-accent" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs font-semibold text-cafe-text">{cat.name}</span>
                    <span className="text-[10px] text-cafe-muted">{cat.items} items &bull; {cat.pct.toFixed(0)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-accent transition-all duration-500"
                      style={{ width: `${cat.pct}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-semibold text-accent mt-0.5">{formatRupiah(cat.revenue)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Peak Hours */}
      {peakHours.activeHours.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-3">
            <Clock size={16} className="text-primary" />
            <h3 className="text-sm font-bold text-cafe-text">Peak Hours</h3>
          </div>
          <div className="flex items-end gap-0.5 h-20 overflow-x-auto no-scrollbar">
            {peakHours.hours.slice(6, 23).map((h) => {
              const pct = (h.count / peakHours.maxCount) * 100;
              const isTop = h.count === peakHours.maxCount && h.count > 0;
              return (
                <div key={h.hour} className="flex flex-col items-center gap-1 flex-1 min-w-[18px] group relative">
                  <div className="w-full flex flex-col items-center justify-end h-14">
                    <div
                      className={cn(
                        "w-full max-w-[16px] rounded-t-sm transition-colors cursor-pointer",
                        h.count === 0 ? "bg-secondary" :
                        isTop ? "bg-primary" : "bg-primary/50 hover:bg-primary/70"
                      )}
                      style={{ height: h.count > 0 ? `${Math.max(pct, 8)}%` : "4px" }}
                    >
                      {h.count > 0 && (
                        <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-cafe-card border border-cafe-border text-[7px] text-cafe-text font-bold px-1 py-0.5 rounded shadow-sm whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                          {h.count} orders
                        </div>
                      )}
                    </div>
                  </div>
                  <span className={cn("text-[7px]", isTop ? "text-primary font-bold" : "text-cafe-muted")}>
                    {String(h.hour).padStart(2, "0")}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 pt-2 border-t border-cafe-border/30">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-cafe-muted">Busiest hour:</span>
              <span className="font-bold text-primary">
                {String(peakHours.hours.reduce((a, b) => a.count >= b.count ? a : b).hour).padStart(2, "0")}:00
                {" — "}
                {peakHours.hours.reduce((a, b) => a.count >= b.count ? a : b).count} orders
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Payment Methods */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <Wallet size={16} className="text-primary" />
          <h3 className="text-sm font-bold text-cafe-text">Payment Methods</h3>
        </div>
        <div className="space-y-3">
          <PaymentMethodRow
            icon={<Banknote size={16} />}
            label="Cash"
            color="#34786C"
            count={paymentBreakdown.cash.count}
            revenue={paymentBreakdown.cash.revenue}
            total={paymentBreakdown.total}
          />
          <PaymentMethodRow
            icon={<CreditCard size={16} />}
            label="Debit Card"
            color="#B97341"
            count={paymentBreakdown.debit.count}
            revenue={paymentBreakdown.debit.revenue}
            total={paymentBreakdown.total}
          />
          <PaymentMethodRow
            icon={<Wallet size={16} />}
            label="E-Wallet"
            color="#108EE9"
            count={paymentBreakdown.ewallet.count}
            revenue={paymentBreakdown.ewallet.revenue}
            total={paymentBreakdown.total}
          />
          {Object.keys(paymentBreakdown.byProvider).length > 0 && (
            <div className="ml-4 pt-1 border-t border-cafe-border/30 space-y-2.5">
              {EWALLET_PROVIDERS.map((prov) => {
                const data = paymentBreakdown.byProvider[prov.id];
                if (!data) return null;
                return (
                  <div key={prov.id} className="flex items-center gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={prov.icon} alt={prov.name} className="w-6 h-6 rounded-md flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-0.5">
                        <span className="text-xs font-semibold text-cafe-text">{prov.name}</span>
                        <span className="text-[10px] text-cafe-muted">{data.count}x</span>
                      </div>
                      <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${paymentBreakdown.total > 0 ? (data.count / paymentBreakdown.total) * 100 : 0}%`,
                            backgroundColor: prov.color,
                          }}
                        />
                      </div>
                      <p className="text-[10px] font-semibold mt-0.5" style={{ color: prov.color }}>
                        {formatRupiah(data.revenue)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Transaction List */}
      <div>
        <h3 className="text-sm font-bold text-cafe-text mb-2">
          Transaction List
          <span className="text-cafe-muted font-normal ml-1">({filtered.length})</span>
        </h3>
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-cafe-border">
                  <th className="text-left py-2 text-cafe-muted font-semibold">ID</th>
                  <th className="text-left py-2 text-cafe-muted font-semibold">Date</th>
                  <th className="text-left py-2 text-cafe-muted font-semibold">Method</th>
                  <th className="text-right py-2 text-cafe-muted font-semibold">Total</th>
                </tr>
              </thead>
              <tbody>
                {filtered.slice(0, 50).map((o) => {
                  const pm = parsePaymentMethod(o.payment_method);
                  return (
                    <tr key={o.id} className="border-b border-cafe-border/30 last:border-0">
                      <td className="py-2 font-mono text-cafe-text">{o.id.slice(-8)}</td>
                      <td className="py-2 text-cafe-muted whitespace-nowrap">
                        {formatShortDate(o.created_at)} {formatTime(o.created_at)}
                      </td>
                      <td className="py-2">
                        <PaymentBadge type={pm.type} label={pm.label} color={pm.provider?.color} />
                      </td>
                      <td className="py-2 text-right font-bold text-primary">{formatRupiah(o.total)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {filtered.length > 50 && (
            <p className="text-[10px] text-cafe-muted text-center py-2 border-t border-cafe-border/30">
              Showing 50 of {filtered.length} transactions. Export CSV for full data.
            </p>
          )}
        </div>
      </div>

      {/* Export Actions */}
      <div className="flex gap-2">
        <button onClick={handleExport} className="btn-primary flex-1 flex items-center justify-center gap-2 text-sm">
          <Download size={16} /> Export CSV
        </button>
        <button onClick={handlePrint} className="btn-outline flex-shrink-0 flex items-center justify-center gap-2 text-sm !py-3 !px-4">
          <Printer size={16} />
        </button>
      </div>
    </div>
  );
}

function inferCategory(itemName: string, price: number): string {
  const lower = itemName.toLowerCase();
  if (lower.includes("latte") || lower.includes("espresso") || lower.includes("americano") ||
      lower.includes("cappuccino") || lower.includes("mocha") || lower.includes("coffee") ||
      lower.includes("kopi")) return "Coffee";
  if (lower.includes("tea") || lower.includes("teh") || lower.includes("matcha") ||
      lower.includes("chai")) return "Tea";
  if (lower.includes("juice") || lower.includes("smoothie") || lower.includes("milkshake") ||
      lower.includes("chocolate") || lower.includes("coklat") || lower.includes("frappe") ||
      lower.includes("lemon") || lower.includes("squash")) return "Non-Coffee";
  if (lower.includes("cake") || lower.includes("cookie") || lower.includes("bread") ||
      lower.includes("pastry") || lower.includes("croissant") || lower.includes("muffin") ||
      lower.includes("donut") || lower.includes("roti") || lower.includes("kue")) return "Pastry";
  if (lower.includes("rice") || lower.includes("nasi") || lower.includes("mie") ||
      lower.includes("pasta") || lower.includes("sandwich") || lower.includes("burger") ||
      lower.includes("wrap") || lower.includes("toast") || lower.includes("fries")) return "Food";
  if (price >= 15000) return "Beverages";
  return "Other";
}

function PaymentMethodRow({
  icon, label, color, count, revenue, total,
}: {
  icon: React.ReactNode; label: string; color: string;
  count: number; revenue: number; total: number;
}) {
  const pct = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-2.5">
      <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
        style={{ backgroundColor: color + "15", color }}>
        {icon}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <span className="text-xs font-semibold text-cafe-text">{label}</span>
          <span className="text-[10px] text-cafe-muted">{count}x ({pct.toFixed(0)}%)</span>
        </div>
        <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-500"
            style={{ width: `${pct}%`, backgroundColor: color }} />
        </div>
        <p className="text-[10px] font-semibold mt-0.5" style={{ color }}>{formatRupiah(revenue)}</p>
      </div>
    </div>
  );
}

function PaymentBadge({ type, label, color }: {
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
