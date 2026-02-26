"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { ArrowLeft, Star, Minus, Plus, ShoppingBag } from "lucide-react";
import { formatRupiah, cn } from "@/lib/utils";
import { useCartStore, useAuthStore, useMenuStore } from "@/store";
import { useToastStore } from "@/components/Toast";
import { Skeleton } from "@/components/Skeleton";
import { MenuItemSize } from "@/lib/types";

export default function MenuDetailPage() {
  const params = useParams();
  const router = useRouter();
  const isLoggedIn = useAuthStore((s) => s.isLoggedIn);
  const { items, fetchMenu, hasFetched } = useMenuStore();
  const addItem = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);

  const item = items.find((m) => m.id === params.id);
  const sizes: MenuItemSize[] = (item?.sizes as MenuItemSize[] | undefined) ?? [];

  const [selectedVariant, setSelectedVariant] = useState("");
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => { if (!isLoggedIn) router.replace("/"); }, [isLoggedIn, router]);
  useEffect(() => { if (!hasFetched) fetchMenu(); }, [hasFetched, fetchMenu]);
  useEffect(() => {
    if (item && !initialized) {
      setSelectedVariant(item.variants[0]);
      setSelectedSizeIdx(0);
      setInitialized(true);
    }
  }, [item, initialized]);

  if (!hasFetched) {
    return (
      <div className="min-h-dvh bg-cafe-ivory">
        <Skeleton className="w-full aspect-[4/3] !rounded-none" />
        <div className="px-5 pt-5 space-y-3">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-4 w-full" />
        </div>
      </div>
    );
  }

  if (!item) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-cafe-ivory">
        <div className="text-center animate-fade-in">
          <p className="text-cafe-muted font-semibold">Menu not found</p>
          <button onClick={() => router.back()} className="btn-primary mt-4 text-sm">Go Back</button>
        </div>
      </div>
    );
  }

  const selectedSize = sizes[selectedSizeIdx];
  const sizeExtra = selectedSize?.extra_price ?? 0;
  const unitPrice = item.price + sizeExtra;
  const totalPrice = unitPrice * quantity;

  const handleAddToCart = () => {
    addItem(item, selectedVariant, selectedSize?.name ?? "", sizeExtra, quantity);
    setAdded(true);
    const sizeLabel = selectedSize ? `, ${selectedSize.name}` : "";
    addToast(`${quantity}x ${item.name} (${selectedVariant}${sizeLabel}) added`, "success");
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="min-h-dvh bg-cafe-ivory">
      <div className="relative w-full aspect-[4/3] bg-secondary">
        {item.image ? (
          <Image src={item.image} alt={item.name} fill sizes="480px" className={`object-cover transition-opacity duration-500 ${imgLoaded ? "opacity-100" : "opacity-0"}`} priority onLoad={() => setImgLoaded(true)} onError={() => setImgLoaded(false)} />
        ) : null}
        {!imgLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-secondary text-cafe-muted">
            <span className="text-6xl">🍽️</span>
          </div>
        )}
        <button onClick={() => router.back()} className="absolute top-4 left-4 w-10 h-10 flex items-center justify-center rounded-full bg-cafe-card/90 backdrop-blur-sm shadow-card text-cafe-text hover:bg-cafe-card transition-colors">
          <ArrowLeft size={20} />
        </button>
      </div>

      <div className="px-5 pt-5 pb-32 -mt-4 bg-cafe-ivory rounded-t-[24px] relative z-10">
        <div className="flex items-start justify-between mb-2 animate-fade-in-up">
          <div className="flex-1">
            <h1 className="text-2xl font-extrabold text-cafe-text">{item.name}</h1>
            <p className="text-lg font-bold text-primary mt-0.5">
              {formatRupiah(unitPrice)}
              {sizeExtra > 0 && (
                <span className="text-xs font-semibold text-cafe-muted ml-1.5">+{formatRupiah(sizeExtra)}</span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-1 bg-amber-500/10 px-2.5 py-1 rounded-full">
            <Star size={14} className="text-amber-400 fill-amber-400" />
            <span className="text-xs font-bold text-amber-500">{item.rating}</span>
          </div>
        </div>

        <span className="badge bg-primary/10 text-primary mt-1 mb-4 animate-fade-in">{item.category}</span>
        <p className="text-sm text-cafe-muted leading-relaxed mt-4 animate-fade-in-up" style={{ animationDelay: "100ms" }}>{item.description}</p>

        {/* Variant Selector */}
        <div className="mt-6 animate-fade-in-up" style={{ animationDelay: "150ms" }}>
          <h3 className="text-sm font-bold text-cafe-text mb-2">Select Variant</h3>
          <div className="flex flex-wrap gap-2">
            {item.variants.map((variant) => (
              <button key={variant} onClick={() => setSelectedVariant(variant)} className={cn("px-4 py-2 rounded-btn text-sm font-semibold transition-all duration-200", selectedVariant === variant ? "bg-primary text-white shadow-sm" : "bg-secondary text-cafe-muted hover:bg-secondary-dark")}>
                {variant}
              </button>
            ))}
          </div>
        </div>

        {/* Size Selector — Kopi Kenangan style */}
        {sizes.length > 0 && (
          <div className="mt-6 animate-fade-in-up" style={{ animationDelay: "175ms" }}>
            <h3 className="text-sm font-bold text-cafe-text mb-2">Select Size</h3>
            <div className="grid grid-cols-3 gap-2">
              {sizes.map((size, idx) => {
                const isSelected = selectedSizeIdx === idx;
                const fullPrice = item.price + size.extra_price;
                return (
                  <button
                    key={size.name}
                    onClick={() => setSelectedSizeIdx(idx)}
                    className={cn(
                      "flex flex-col items-center gap-1 py-3 px-2 rounded-xl border-2 transition-all duration-200",
                      isSelected
                        ? "border-primary bg-primary/5 shadow-sm"
                        : "border-cafe-border/50 bg-cafe-card hover:border-primary/30"
                    )}
                  >
                    <span className={cn("text-sm font-bold", isSelected ? "text-primary" : "text-cafe-text")}>
                      {size.name}
                    </span>
                    <span className={cn("text-xs font-semibold", isSelected ? "text-primary" : "text-cafe-muted")}>
                      {formatRupiah(fullPrice)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quantity */}
        <div className="mt-6 animate-fade-in-up" style={{ animationDelay: "200ms" }}>
          <h3 className="text-sm font-bold text-cafe-text mb-2">Quantity</h3>
          <div className="flex items-center gap-4">
            <button onClick={() => setQuantity(Math.max(1, quantity - 1))} className="w-10 h-10 flex items-center justify-center rounded-btn bg-secondary text-cafe-muted hover:bg-secondary-dark active:scale-95 transition-all">
              <Minus size={18} />
            </button>
            <span className="text-xl font-bold text-cafe-text w-8 text-center">{quantity}</span>
            <button onClick={() => setQuantity(quantity + 1)} className="w-10 h-10 flex items-center justify-center rounded-btn bg-primary text-white hover:bg-primary-dark active:scale-95 transition-all">
              <Plus size={18} />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-cafe-card border-t border-cafe-border/50 p-4 z-50">
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-cafe-muted">Total Price</span>
          <span className="text-xl font-extrabold text-cafe-text">{formatRupiah(totalPrice)}</span>
        </div>
        <button onClick={handleAddToCart} className={cn("w-full py-3.5 rounded-btn font-bold text-white flex items-center justify-center gap-2 transition-all duration-200 active:scale-[0.98]", added ? "bg-cafe-success" : "bg-primary hover:bg-primary-dark")}>
          <ShoppingBag size={18} />
          {added ? "Added to Cart!" : "Add to Cart"}
        </button>
      </div>
    </div>
  );
}
