"use client";

import { useState, useEffect, useCallback } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  X,
  Copy,
  Check,
  Clock,
  AlertCircle,
  Loader2,
  Smartphone,
  Monitor,
} from "lucide-react";
import { EWalletProvider } from "@/lib/types";
import { formatRupiah, cn } from "@/lib/utils";
import { buildQRPayload } from "@/lib/payment";

// Re-export for backward compatibility
export { EWALLET_PROVIDERS } from "@/lib/payment";

const PAYMENT_TIMEOUT_SECONDS = 300;

type PaymentStatus = "pending" | "processing" | "success" | "expired";

interface EWalletQRModalProps {
  provider: EWalletProvider;
  orderId: string;
  amount: number;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function EWalletQRModal({
  provider,
  orderId,
  amount,
  onSuccess,
  onCancel,
}: EWalletQRModalProps) {
  const [timeLeft, setTimeLeft] = useState(PAYMENT_TIMEOUT_SECONDS);
  const [status, setStatus] = useState<PaymentStatus>("pending");
  const [copied, setCopied] = useState(false);

  const paymentCode = `${provider.id.toUpperCase()}-${orderId}`;
  const qrPayload = buildQRPayload(provider.id, orderId, amount);

  useEffect(() => {
    if (status !== "pending") return;
    if (timeLeft <= 0) {
      setStatus("expired");
      return;
    }
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, status]);

  useEffect(() => {
    if (status !== "processing") return;
    const timer = setTimeout(() => setStatus("success"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  useEffect(() => {
    if (status === "success") {
      const timer = setTimeout(onSuccess, 1500);
      return () => clearTimeout(timer);
    }
  }, [status, onSuccess]);

  const handleConfirmPayment = useCallback(() => {
    setStatus("processing");
  }, []);

  const handleCopyCode = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(paymentCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = paymentCode;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, [paymentCode]);

  const handleOpenDisplay = useCallback(() => {
    const params = new URLSearchParams({
      provider: provider.id,
      order: orderId,
      amount: String(amount),
    });
    window.open(
      `/payment-display?${params}`,
      "payment-display",
      "width=480,height=720,menubar=no,toolbar=no,location=no,status=no"
    );
  }, [provider.id, orderId, amount]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const timerPercent = (timeLeft / PAYMENT_TIMEOUT_SECONDS) * 100;
  const isUrgent = timeLeft <= 60;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center">
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm animate-fade-in"
        onClick={status === "pending" ? onCancel : undefined}
      />

      <div className="relative w-full max-w-[480px] max-h-[95dvh] overflow-y-auto bg-cafe-card rounded-t-[24px] sm:rounded-[24px] animate-slide-up">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-cafe-card rounded-t-[24px] px-4 pt-4 pb-3 border-b border-cafe-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center overflow-hidden"
                style={{ backgroundColor: provider.color + "15" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={provider.icon} alt={provider.name} className="w-8 h-8 rounded-lg" />
              </div>
              <div>
                <h2 className="font-extrabold text-cafe-text">{provider.name} Payment</h2>
                <p className="text-xs text-cafe-muted">Order {orderId}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {status === "pending" && (
                <button
                  onClick={handleOpenDisplay}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors text-cafe-muted"
                  title="Open customer display"
                >
                  <Monitor size={15} />
                </button>
              )}
              {status === "pending" && (
                <button
                  onClick={onCancel}
                  className="w-8 h-8 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors"
                >
                  <X size={16} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="px-4 pt-4 pb-6">
          {/* Amount */}
          <div className="text-center mb-4">
            <p className="text-xs text-cafe-muted font-medium mb-1">Amount to Pay</p>
            <p className="text-2xl font-extrabold" style={{ color: provider.color }}>
              {formatRupiah(amount)}
            </p>
          </div>

          {/* Timer */}
          {status === "pending" && (
            <div className="mb-4 animate-fade-in">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Clock size={14} className={isUrgent ? "text-red-500" : "text-cafe-muted"} />
                <span className={cn("text-sm font-bold tabular-nums", isUrgent ? "text-red-500" : "text-cafe-muted")}>
                  {formatTime(timeLeft)}
                </span>
              </div>
              <div className="w-full h-1.5 bg-secondary rounded-full overflow-hidden">
                <div
                  className={cn("h-full rounded-full transition-all duration-1000 ease-linear", isUrgent ? "bg-red-500" : "bg-primary")}
                  style={{ width: `${timerPercent}%` }}
                />
              </div>
            </div>
          )}

          {/* QR Code */}
          {(status === "pending" || status === "processing") && (
            <div className="flex flex-col items-center animate-scale-in">
              <div className="relative bg-white p-4 rounded-2xl shadow-card mb-4">
                <QRCodeSVG
                  value={qrPayload}
                  size={200}
                  level="M"
                  includeMargin={false}
                  bgColor="#FFFFFF"
                  fgColor={status === "processing" ? "#CCCCCC" : "#000000"}
                />
                {status === "processing" && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 size={40} className="animate-spin" style={{ color: provider.color }} />
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 mb-1">
                <Smartphone size={14} className="text-cafe-muted" />
                <p className="text-xs text-cafe-muted text-center">
                  Scan with your <span className="font-bold" style={{ color: provider.color }}>{provider.name}</span> app
                </p>
              </div>
              {provider.id === "qris" && (
                <p className="text-[10px] text-cafe-muted text-center mt-0.5">
                  Compatible with all QRIS-enabled e-wallets & banking apps
                </p>
              )}
            </div>
          )}

          {/* Success */}
          {status === "success" && (
            <div className="flex flex-col items-center py-6 animate-bounce-in">
              <div className="w-20 h-20 rounded-full bg-cafe-success/10 flex items-center justify-center mb-4">
                <Check size={40} className="text-cafe-success" strokeWidth={3} />
              </div>
              <h3 className="text-lg font-extrabold text-cafe-text">Payment Received!</h3>
              <p className="text-sm text-cafe-muted mt-1">Redirecting...</p>
            </div>
          )}

          {/* Expired */}
          {status === "expired" && (
            <div className="flex flex-col items-center py-6 animate-fade-in">
              <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
                <AlertCircle size={40} className="text-red-500" strokeWidth={2} />
              </div>
              <h3 className="text-lg font-extrabold text-cafe-text">Payment Expired</h3>
              <p className="text-sm text-cafe-muted mt-1 text-center">
                The payment time has expired. Please try again.
              </p>
            </div>
          )}

          {/* Payment Code */}
          {(status === "pending" || status === "processing") && (
            <div className="mt-4 bg-secondary/50 rounded-xl p-3">
              <p className="text-[10px] text-cafe-muted font-medium mb-1.5 text-center">Payment Code</p>
              <div className="flex items-center justify-center gap-2">
                <code className="text-sm font-bold text-cafe-text font-mono tracking-wide">{paymentCode}</code>
                <button
                  onClick={handleCopyCode}
                  className={cn(
                    "w-7 h-7 flex items-center justify-center rounded-lg transition-all",
                    copied ? "bg-cafe-success/10 text-cafe-success" : "bg-cafe-card text-cafe-muted hover:text-primary"
                  )}
                >
                  {copied ? <Check size={14} /> : <Copy size={14} />}
                </button>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="mt-5 space-y-2.5">
            {status === "pending" && (
              <>
                <button
                  onClick={handleConfirmPayment}
                  className="btn-primary w-full flex items-center justify-center gap-2"
                  style={{ backgroundColor: provider.color }}
                >
                  <Check size={18} />
                  I&apos;ve Completed Payment
                </button>
                <button
                  onClick={onCancel}
                  className="w-full py-2.5 text-sm font-semibold text-cafe-muted hover:text-cafe-text transition-colors"
                >
                  Cancel Payment
                </button>
              </>
            )}
            {status === "processing" && (
              <div className="flex items-center justify-center gap-2 py-3 text-cafe-muted">
                <Loader2 size={18} className="animate-spin" />
                <span className="text-sm font-semibold">Verifying payment...</span>
              </div>
            )}
            {status === "expired" && (
              <button onClick={onCancel} className="btn-primary w-full">Back to Cart</button>
            )}
          </div>

          {/* Instructions */}
          {status === "pending" && (
            <div className="mt-5 pt-4 border-t border-cafe-border/50">
              <p className="text-xs font-bold text-cafe-text mb-2">How to pay:</p>
              <ol className="text-[11px] text-cafe-muted space-y-1.5 list-decimal list-inside">
                <li>Open your <span className="font-semibold" style={{ color: provider.color }}>{provider.name}</span> app</li>
                <li>{provider.id === "qris" ? "Tap the QR scan / Pay feature" : "Go to Scan QR or Pay section"}</li>
                <li>Scan the QR code above or enter the payment code</li>
                <li>Confirm the payment of <span className="font-semibold">{formatRupiah(amount)}</span></li>
                <li>Tap &quot;I&apos;ve Completed Payment&quot; after paying</li>
              </ol>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
