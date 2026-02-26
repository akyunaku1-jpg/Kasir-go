"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, Printer, ArrowRight, Wallet } from "lucide-react";
import { fetchOrderById } from "@/store";
import { formatRupiah, formatDate, formatTime } from "@/lib/utils";
import { Order } from "@/lib/types";
import { Skeleton } from "@/components/Skeleton";
import { parsePaymentMethod } from "@/lib/payment";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const transactionId = searchParams.get("id");
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!transactionId) { setIsLoading(false); return; }
    fetchOrderById(transactionId).then((data) => { setOrder(data); setIsLoading(false); });
  }, [transactionId]);

  if (isLoading) {
    return (
      <div className="min-h-dvh bg-cafe-ivory px-4 py-8">
        <div className="flex flex-col items-center mb-6">
          <Skeleton className="w-20 h-20 rounded-full mb-4" />
          <Skeleton className="h-6 w-40 mb-2" />
          <Skeleton className="h-4 w-56" />
        </div>
        <div className="card space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-4 w-full" />)}
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-cafe-ivory px-6">
        <div className="text-center animate-fade-in">
          <p className="text-cafe-muted font-semibold">Transaction not found</p>
          <button onClick={() => router.push("/menu")} className="btn-primary mt-4 text-sm">Back to Menu</button>
        </div>
      </div>
    );
  }

  const pm = parsePaymentMethod(order.payment_method);

  return (
    <div className="min-h-dvh bg-cafe-ivory px-4 py-8">
      {/* Success Icon */}
      <div className="flex flex-col items-center mb-6">
        <div className="w-20 h-20 rounded-full bg-cafe-success/10 flex items-center justify-center mb-4 animate-bounce-in">
          <CheckCircle2 size={48} className="text-cafe-success" strokeWidth={2} />
        </div>
        <h1 className="text-xl font-extrabold text-cafe-text text-center animate-fade-in-up">Thank You!</h1>
        <p className="text-sm text-cafe-muted mt-1 text-center animate-fade-in-up" style={{ animationDelay: "100ms" }}>Your Transaction Was Successful</p>
      </div>

      {/* Details Card */}
      <div className="card animate-slide-up" style={{ animationDelay: "200ms" }}>
        <div className="space-y-2 mb-4">
          <div className="flex justify-between text-sm">
            <span className="text-cafe-muted">Transaction ID</span>
            <span className="font-bold text-cafe-text font-mono text-xs">{order.id}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-cafe-muted">Date</span>
            <span className="font-semibold text-cafe-text">{formatDate(order.created_at)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-cafe-muted">Time</span>
            <span className="font-semibold text-cafe-text">{formatTime(order.created_at)}</span>
          </div>
          <div className="flex justify-between items-center text-sm">
            <span className="text-cafe-muted">Payment</span>
            {pm.provider ? (
              <span className="flex items-center gap-1.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pm.provider.icon} alt={pm.provider.name} className="w-5 h-5 rounded" />
                <span className="font-bold text-sm" style={{ color: pm.provider.color }}>
                  {pm.provider.name}
                </span>
              </span>
            ) : (
              <span className="flex items-center gap-1.5 font-semibold text-cafe-text">
                {pm.type === "ewallet" && <Wallet size={14} className="text-primary" />}
                {pm.label}
              </span>
            )}
          </div>
        </div>

        <div className="border-t border-dashed border-cafe-border my-3" />

        {/* Items */}
        <div className="space-y-2">
          {order.order_items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <div className="min-w-0 flex-1">
                <span className="text-cafe-text font-medium">{item.menu_item_name}</span>
                <span className="text-cafe-muted text-xs ml-1">({item.size ? `${item.variant} · ${item.size}` : item.variant}) x{item.quantity}</span>
              </div>
              <span className="font-semibold text-cafe-text ml-2 flex-shrink-0">{formatRupiah((item.menu_item_price + (item.size_extra || 0)) * item.quantity)}</span>
            </div>
          ))}
        </div>

        <div className="border-t border-dashed border-cafe-border my-3" />

        {/* Totals */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-sm">
            <span className="text-cafe-muted">Subtotal</span>
            <span className="font-semibold">{formatRupiah(order.subtotal)}</span>
          </div>
          {order.voucher_discount > 0 && (
            <div className="flex justify-between text-sm text-cafe-success">
              <span>Voucher ({order.voucher_code})</span>
              <span className="font-semibold">-{formatRupiah(order.voucher_discount)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-cafe-muted">Tax ({order.tax_rate}%)</span>
            <span className="font-semibold">{formatRupiah(order.tax_amount)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-cafe-muted">Service Fee</span>
            <span className="font-semibold">{formatRupiah(order.fee)}</span>
          </div>
          <div className="border-t border-cafe-border my-2" />
          <div className="flex justify-between">
            <span className="font-bold text-cafe-text">Total</span>
            <span className="font-extrabold text-lg text-primary">{formatRupiah(order.total)}</span>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="mt-6 space-y-3 no-print animate-fade-in-up" style={{ animationDelay: "400ms" }}>
        <button onClick={() => window.print()} className="btn-outline w-full flex items-center justify-center gap-2">
          <Printer size={18} /> Print Receipt
        </button>
        <button onClick={() => router.push("/menu")} className="btn-primary w-full flex items-center justify-center gap-2">
          Done <ArrowRight size={18} />
        </button>
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh flex items-center justify-center bg-cafe-ivory"><div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" /></div>}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
