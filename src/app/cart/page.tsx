"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  ArrowLeft,
  X,
  Minus,
  Plus,
  ShoppingBag,
  CreditCard,
  Banknote,
  Wallet,
  Tag,
  Percent,
  ChevronRight,
} from "lucide-react";
import { useCartStore, useAuthStore, createOrder } from "@/store";
import { formatRupiah, cn } from "@/lib/utils";
import { useToastStore } from "@/components/Toast";
import BottomNav from "@/components/BottomNav";
import EWalletQRModal, {
  EWALLET_PROVIDERS,
} from "@/components/EWalletQRModal";
import { EWalletProvider } from "@/lib/types";

const paymentMethods = [
  { id: "cash", label: "Cash", icon: Banknote },
  { id: "debit", label: "Debit Card", icon: CreditCard },
  { id: "ewallet", label: "E-Wallet", icon: Wallet },
];

export default function CartPage() {
  const router = useRouter();
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const userId = useAuthStore((s) => s.userId);
  const {
    items, removeItem, updateQuantity, clearCart,
    applyVoucher, removeVoucher, appliedVoucher,
    getSubtotal, getVoucherDiscount,
    getTaxRate, getTaxAmount, getFee, getTotal,
  } = useCartStore();
  const addToast = useToastStore((s) => s.addToast);
  const [selectedPayment, setSelectedPayment] = useState("cash");
  const [selectedEWallet, setSelectedEWallet] = useState<EWalletProvider | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherError, setVoucherError] = useState("");

  // E-wallet QR modal state
  const [qrModal, setQrModal] = useState<{
    provider: EWalletProvider;
    orderId: string;
  } | null>(null);

  useEffect(() => {
    if (!isLoggedIn) router.replace("/");
  }, [isLoggedIn, router]);

  const subtotal = getSubtotal();
  const voucherDiscount = getVoucherDiscount();
  const taxRate = getTaxRate();
  const taxAmount = getTaxAmount();
  const fee = getFee();
  const total = getTotal();

  const handleRemoveItem = (itemId: string, variant: string, size: string, name: string) => {
    removeItem(itemId, variant, size);
    addToast(`${name} removed from cart`, "info");
  };

  const handleApplyVoucher = async () => {
    if (!voucherCode.trim()) return;
    setVoucherError("");
    setVoucherLoading(true);
    const result = await applyVoucher(voucherCode);
    setVoucherLoading(false);
    if (result.success) {
      addToast("Voucher applied successfully!", "success");
      setVoucherCode("");
    } else {
      setVoucherError(result.error || "Invalid voucher");
    }
  };

  const handleRemoveVoucher = () => {
    removeVoucher();
    setVoucherError("");
    addToast("Voucher removed", "info");
  };

  const handleSelectPayment = (id: string) => {
    setSelectedPayment(id);
    if (id !== "ewallet") {
      setSelectedEWallet(null);
    }
  };

  const handlePay = async () => {
    if (items.length === 0 || !userId) return;

    // Validate e-wallet selection
    if (selectedPayment === "ewallet" && !selectedEWallet) {
      addToast("Please select an e-wallet provider", "error");
      return;
    }

    setIsProcessing(true);

    const paymentMethodValue =
      selectedPayment === "ewallet" && selectedEWallet
        ? `ewallet:${selectedEWallet.id}`
        : selectedPayment;

    const result = await createOrder(
      userId, items, subtotal,
      appliedVoucher?.code ?? null, voucherDiscount,
      taxRate, taxAmount, fee, total, paymentMethodValue
    );

    setIsProcessing(false);

    if (result.success && result.orderId) {
      if (selectedPayment === "ewallet" && selectedEWallet) {
        // Show QR code modal for e-wallet
        setQrModal({ provider: selectedEWallet, orderId: result.orderId });
      } else {
        // Direct success for cash/debit
        clearCart();
        router.push(`/payment-success?id=${result.orderId}`);
      }
    } else {
      addToast(result.error || "Payment failed. Please try again.", "error");
    }
  };

  const handleQRSuccess = useCallback(() => {
    const orderId = qrModal?.orderId;
    setQrModal(null);
    clearCart();
    if (orderId) {
      router.push(`/payment-success?id=${orderId}`);
    }
  }, [qrModal, clearCart, router]);

  const handleQRCancel = useCallback(() => {
    setQrModal(null);
    addToast("Payment cancelled. Your order has been saved.", "info");
  }, [addToast]);

  const isPayDisabled =
    isProcessing ||
    (selectedPayment === "ewallet" && !selectedEWallet);

  return (
    <div className="min-h-dvh bg-cafe-ivory">
      {/* Header */}
      <div className="sticky-header px-4 py-3">
        <div className="flex items-center gap-3">
          <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-lg font-extrabold text-cafe-text">Your Order</h1>
            <p className="text-xs text-cafe-muted">{items.length} {items.length === 1 ? "item" : "items"} in cart</p>
          </div>
        </div>
      </div>

      <div className="px-4 pt-3 pb-72">
        {items.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-cafe-muted animate-fade-in">
            <ShoppingBag size={56} strokeWidth={1.2} className="mb-4 opacity-30" />
            <p className="font-bold text-lg">Your cart is empty</p>
            <p className="text-sm mt-1">Browse the menu and add items</p>
            <button onClick={() => router.push("/menu")} className="btn-primary mt-6 text-sm">Browse Menu</button>
          </div>
        ) : (
          <>
            {/* Cart Items */}
            <div className="space-y-3 stagger-children">
              {items.map((cartItem) => (
                <div key={`${cartItem.menuItem.id}-${cartItem.variant}-${cartItem.size}`} className="card flex gap-3">
                  <div className="relative w-16 h-16 rounded-btn overflow-hidden flex-shrink-0">
                    <Image src={cartItem.menuItem.image} alt={cartItem.menuItem.name} fill sizes="64px" className="object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-bold text-sm text-cafe-text truncate">{cartItem.menuItem.name}</h3>
                        <p className="text-xs text-cafe-muted">{cartItem.size ? `${cartItem.variant} · ${cartItem.size}` : cartItem.variant}</p>
                      </div>
                      <button onClick={() => handleRemoveItem(cartItem.menuItem.id, cartItem.variant, cartItem.size, cartItem.menuItem.name)} className="w-6 h-6 flex items-center justify-center rounded-full bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors flex-shrink-0">
                        <X size={12} strokeWidth={3} />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-sm font-bold text-primary">{formatRupiah((cartItem.menuItem.price + (cartItem.sizeExtra || 0)) * cartItem.quantity)}</span>
                      <div className="flex items-center gap-2">
                        <button onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.variant, cartItem.size, cartItem.quantity - 1)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-secondary text-cafe-muted hover:bg-secondary-dark active:scale-95 transition-all">
                          <Minus size={14} />
                        </button>
                        <span className="text-sm font-bold w-5 text-center">{cartItem.quantity}</span>
                        <button onClick={() => updateQuantity(cartItem.menuItem.id, cartItem.variant, cartItem.size, cartItem.quantity + 1)} className="w-7 h-7 flex items-center justify-center rounded-lg bg-primary text-white hover:bg-primary-dark active:scale-95 transition-all">
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Voucher Section */}
            <div className="mt-6 animate-fade-in-up">
              <h3 className="text-sm font-bold text-cafe-text mb-2 flex items-center gap-1.5">
                <Tag size={14} className="text-primary" /> Apply Voucher
              </h3>
              {appliedVoucher ? (
                <div className="card !p-3 flex items-center gap-3 border-2 border-primary/30 bg-primary/5">
                  <Percent size={18} className="text-primary" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-primary">{appliedVoucher.code}</p>
                    <p className="text-xs text-cafe-muted truncate">{appliedVoucher.name} &mdash; Save {formatRupiah(voucherDiscount)}</p>
                  </div>
                  <button onClick={handleRemoveVoucher} className="w-7 h-7 flex items-center justify-center rounded-full bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors">
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={voucherCode}
                    onChange={(e) => { setVoucherCode(e.target.value.toUpperCase()); setVoucherError(""); }}
                    placeholder="Enter voucher code"
                    className="input-field flex-1 !py-2.5 text-sm uppercase"
                  />
                  <button
                    onClick={handleApplyVoucher}
                    disabled={voucherLoading || !voucherCode.trim()}
                    className="btn-primary !px-4 !py-2.5 text-sm flex items-center gap-1.5"
                  >
                    {voucherLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : "Apply"}
                  </button>
                </div>
              )}
              {voucherError && (
                <p className="text-xs text-red-400 font-medium mt-1.5 animate-fade-in">{voucherError}</p>
              )}
            </div>

            {/* Payment Method */}
            <div className="mt-6">
              <h3 className="text-sm font-bold text-cafe-text mb-3">Payment Method</h3>
              <div className="grid grid-cols-3 gap-2">
                {paymentMethods.map(({ id, label, icon: Icon }) => (
                  <button key={id} onClick={() => handleSelectPayment(id)} className={cn(
                    "flex flex-col items-center gap-1.5 p-3 rounded-btn border-2 transition-all duration-200",
                    selectedPayment === id ? "border-primary bg-primary/5 text-primary" : "border-cafe-border bg-cafe-card text-cafe-muted hover:border-primary/30"
                  )}>
                    <Icon size={20} />
                    <span className="text-[11px] font-semibold">{label}</span>
                  </button>
                ))}
              </div>

              {/* E-Wallet Provider Selection */}
              {selectedPayment === "ewallet" && (
                <div className="mt-3 animate-fade-in-up">
                  <p className="text-xs text-cafe-muted font-medium mb-2">Select Provider</p>
                  <div className="grid grid-cols-3 gap-2">
                    {EWALLET_PROVIDERS.map((provider) => (
                      <button
                        key={provider.id}
                        onClick={() => setSelectedEWallet(provider)}
                        className={cn(
                          "flex flex-col items-center gap-1.5 p-2.5 rounded-btn border-2 transition-all duration-200",
                          selectedEWallet?.id === provider.id
                            ? "border-primary bg-primary/5"
                            : "border-cafe-border bg-cafe-card hover:border-primary/30"
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={provider.icon}
                          alt={provider.name}
                          className="w-8 h-8 rounded-lg"
                        />
                        <span
                          className={cn(
                            "text-[10px] font-semibold leading-tight",
                            selectedEWallet?.id === provider.id
                              ? "text-primary"
                              : "text-cafe-muted"
                          )}
                        >
                          {provider.name}
                        </span>
                      </button>
                    ))}
                  </div>
                  {selectedEWallet && (
                    <div
                      className="mt-2 flex items-center gap-2 px-3 py-2 rounded-lg animate-fade-in"
                      style={{ backgroundColor: selectedEWallet.color + "10" }}
                    >
                      <ChevronRight size={12} style={{ color: selectedEWallet.color }} />
                      <span className="text-xs font-medium" style={{ color: selectedEWallet.color }}>
                        Pay with {selectedEWallet.name} via QR code
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Bottom Summary & Pay */}
      {items.length > 0 && (
        <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-cafe-card border-t border-cafe-border/50 p-4 z-50">
          <div className="space-y-1.5 mb-4">
            <div className="flex justify-between text-sm">
              <span className="text-cafe-muted">Subtotal</span>
              <span className="font-semibold">{formatRupiah(subtotal)}</span>
            </div>
            {voucherDiscount > 0 && (
              <div className="flex justify-between text-sm text-cafe-success">
                <span>Voucher ({appliedVoucher?.code})</span>
                <span className="font-semibold">-{formatRupiah(voucherDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-cafe-muted">Tax ({taxRate}%)</span>
              <span className="font-semibold">{formatRupiah(taxAmount)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-cafe-muted">Service Fee</span>
              <span className="font-semibold">{formatRupiah(fee)}</span>
            </div>
            <div className="border-t border-dashed border-cafe-border my-2" />
            <div className="flex justify-between">
              <span className="font-bold text-cafe-text">Total</span>
              <span className="font-extrabold text-lg text-primary">{formatRupiah(total)}</span>
            </div>
          </div>
          <button
            onClick={handlePay}
            disabled={isPayDisabled}
            className={cn(
              "btn-primary w-full flex items-center justify-center gap-2",
              selectedPayment === "ewallet" && selectedEWallet &&
                "hover:opacity-90"
            )}
            style={
              selectedPayment === "ewallet" && selectedEWallet
                ? { backgroundColor: selectedEWallet.color }
                : undefined
            }
          >
            {isProcessing ? (
              <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Processing...</>
            ) : selectedPayment === "ewallet" && selectedEWallet ? (
              <>
                <Wallet size={18} />
                Pay with {selectedEWallet.name} {formatRupiah(total)}
              </>
            ) : (
              <><CreditCard size={18} />Pay {formatRupiah(total)}</>
            )}
          </button>
        </div>
      )}

      {items.length === 0 && <BottomNav />}

      {/* E-Wallet QR Code Modal */}
      {qrModal && (
        <EWalletQRModal
          provider={qrModal.provider}
          orderId={qrModal.orderId}
          amount={total}
          onSuccess={handleQRSuccess}
          onCancel={handleQRCancel}
        />
      )}
    </div>
  );
}
