"use client";

import { Suspense, useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { Clock, Check, AlertCircle, Smartphone, Copy } from "lucide-react";
import { getProviderById, buildQRPayload } from "@/lib/payment";
import { formatRupiah, cn } from "@/lib/utils";
import { EWalletProvider } from "@/lib/types";

const PAYMENT_TIMEOUT_SECONDS = 300;

function PaymentDisplayContent() {
  const searchParams = useSearchParams();
  const providerId = searchParams.get("provider") ?? "";
  const orderId = searchParams.get("order") ?? "";
  const amount = Number(searchParams.get("amount") ?? "0");

  const provider = getProviderById(providerId);
  const [timeLeft, setTimeLeft] = useState(PAYMENT_TIMEOUT_SECONDS);
  const [status, setStatus] = useState<"pending" | "success" | "expired">("pending");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (status !== "pending" || timeLeft <= 0) {
      if (timeLeft <= 0) setStatus("expired");
      return;
    }
    const timer = setInterval(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, status]);

  // Listen for payment confirmation from parent window
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === "payment-confirmed" && e.data?.orderId === orderId) {
        setStatus("success");
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, [orderId]);

  const handleCopy = useCallback(async () => {
    const code = `${providerId.toUpperCase()}-${orderId}`;
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = code;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [providerId, orderId]);

  const fmtTime = (s: number) =>
    `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;

  if (!provider || !orderId || !amount) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-gray-50">
        <p className="text-gray-400 font-semibold">Invalid payment display link</p>
      </div>
    );
  }

  const qrPayload = buildQRPayload(provider.id, orderId, amount);
  const paymentCode = `${provider.id.toUpperCase()}-${orderId}`;
  const isUrgent = timeLeft <= 60;

  return (
    <CustomerDisplay
      provider={provider}
      orderId={orderId}
      amount={amount}
      qrPayload={qrPayload}
      paymentCode={paymentCode}
      timeLeft={timeLeft}
      isUrgent={isUrgent}
      status={status}
      copied={copied}
      fmtTime={fmtTime}
      onCopy={handleCopy}
    />
  );
}

interface CustomerDisplayProps {
  provider: EWalletProvider;
  orderId: string;
  amount: number;
  qrPayload: string;
  paymentCode: string;
  timeLeft: number;
  isUrgent: boolean;
  status: "pending" | "success" | "expired";
  copied: boolean;
  fmtTime: (s: number) => string;
  onCopy: () => void;
}

function CustomerDisplay({
  provider,
  orderId,
  amount,
  qrPayload,
  paymentCode,
  timeLeft,
  isUrgent,
  status,
  copied,
  fmtTime,
  onCopy,
}: CustomerDisplayProps) {
  const timerPercent = (timeLeft / PAYMENT_TIMEOUT_SECONDS) * 100;

  return (
    <div className="min-h-dvh flex flex-col bg-white">
      {/* Colored header bar */}
      <div className="py-4 px-6 text-center" style={{ backgroundColor: provider.color }}>
        <div className="flex items-center justify-center gap-3 mb-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={provider.icon} alt={provider.name} className="w-10 h-10 rounded-xl" />
          <h1 className="text-xl font-extrabold text-white">{provider.name} Payment</h1>
        </div>
        <p className="text-white/80 text-sm font-medium">Kasir Cafe &mdash; Order {orderId}</p>
      </div>

      {/* Main content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 py-8">
        {status === "pending" && (
          <>
            {/* Amount */}
            <div className="mb-6 text-center animate-fade-in-up">
              <p className="text-sm text-gray-400 font-medium mb-1">Total Amount</p>
              <p className="text-4xl font-extrabold" style={{ color: provider.color }}>
                {formatRupiah(amount)}
              </p>
            </div>

            {/* QR Code */}
            <div className="bg-white p-5 rounded-3xl shadow-[0_4px_24px_rgba(0,0,0,0.12)] mb-6 animate-scale-in">
              <QRCodeSVG
                value={qrPayload}
                size={260}
                level="H"
                includeMargin={false}
                bgColor="#FFFFFF"
                fgColor="#000000"
              />
            </div>

            {/* Scan instruction */}
            <div className="flex items-center gap-2 mb-4">
              <Smartphone size={18} className="text-gray-400" />
              <p className="text-sm text-gray-500">
                Scan with your{" "}
                <span className="font-bold" style={{ color: provider.color }}>
                  {provider.name}
                </span>{" "}
                app
              </p>
            </div>

            {provider.id === "qris" && (
              <p className="text-xs text-gray-400 text-center mb-4">
                Compatible with all QRIS-enabled e-wallets & banking apps
              </p>
            )}

            {/* Payment Code */}
            <div className="w-full max-w-xs bg-gray-50 rounded-2xl p-4 mb-6">
              <p className="text-[11px] text-gray-400 font-medium text-center mb-2">
                Or enter payment code
              </p>
              <div className="flex items-center justify-center gap-2">
                <code className="text-lg font-bold text-gray-800 font-mono tracking-wider">
                  {paymentCode}
                </code>
                <button
                  onClick={onCopy}
                  className={cn(
                    "w-8 h-8 flex items-center justify-center rounded-lg transition-all",
                    copied ? "bg-green-100 text-green-600" : "bg-white text-gray-400 hover:text-gray-600 shadow-sm"
                  )}
                >
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                </button>
              </div>
            </div>

            {/* Timer */}
            <div className="w-full max-w-xs">
              <div className="flex items-center justify-center gap-2 mb-2">
                <Clock size={16} className={isUrgent ? "text-red-500" : "text-gray-400"} />
                <span className={cn(
                  "text-lg font-bold tabular-nums",
                  isUrgent ? "text-red-500" : "text-gray-500"
                )}>
                  {fmtTime(timeLeft)}
                </span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-1000 ease-linear",
                    isUrgent ? "bg-red-500" : "bg-green-500"
                  )}
                  style={{ width: `${timerPercent}%` }}
                />
              </div>
              <p className="text-[11px] text-gray-400 text-center mt-2">
                Complete payment before time runs out
              </p>
            </div>
          </>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center py-12 animate-bounce-in">
            <div className="w-28 h-28 rounded-full bg-green-50 flex items-center justify-center mb-6">
              <Check size={64} className="text-green-500" strokeWidth={3} />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-800">Payment Successful!</h2>
            <p className="text-gray-500 mt-2 text-center">
              Thank you for your purchase
            </p>
            <p className="text-sm text-gray-400 mt-1 font-mono">{orderId}</p>
            <p className="text-3xl font-extrabold mt-4" style={{ color: provider.color }}>
              {formatRupiah(amount)}
            </p>
          </div>
        )}

        {status === "expired" && (
          <div className="flex flex-col items-center py-12 animate-fade-in">
            <div className="w-28 h-28 rounded-full bg-red-50 flex items-center justify-center mb-6">
              <AlertCircle size={64} className="text-red-500" strokeWidth={2} />
            </div>
            <h2 className="text-2xl font-extrabold text-gray-800">Payment Expired</h2>
            <p className="text-gray-500 mt-2 text-center">
              Please ask the cashier to create a new payment
            </p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="py-3 px-6 text-center border-t border-gray-100">
        <p className="text-xs text-gray-400">
          Powered by <span className="font-bold text-gray-500">Kasir Cafe</span>
        </p>
      </div>
    </div>
  );
}

export default function PaymentDisplayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh flex items-center justify-center bg-white">
          <div className="w-8 h-8 border-3 border-gray-200 border-t-gray-600 rounded-full animate-spin" />
        </div>
      }
    >
      <PaymentDisplayContent />
    </Suspense>
  );
}
