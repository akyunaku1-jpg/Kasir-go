"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { Plus, Star } from "lucide-react";
import { MenuItem } from "@/lib/types";
import { formatRupiah } from "@/lib/utils";
import { useCartStore } from "@/store";
import { useToastStore } from "@/components/Toast";
import { useState } from "react";

interface MenuCardProps {
  item: MenuItem;
}

export default function MenuCard({ item }: MenuCardProps) {
  const router = useRouter();
  const addItem = useCartStore((s) => s.addItem);
  const addToast = useToastStore((s) => s.addToast);
  const [imgLoaded, setImgLoaded] = useState(false);

  const hasSizes = (item.sizes ?? []).length > 0;

  const handleQuickAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasSizes) {
      router.push(`/menu/${item.id}`);
      return;
    }
    addItem(item, item.variants[0], "", 0, 1);
    addToast(`${item.name} added to cart`, "success");
  };

  return (
    <div
      onClick={() => router.push(`/menu/${item.id}`)}
      className="card cursor-pointer group"
    >
      <div className="relative w-full aspect-square rounded-btn overflow-hidden mb-3 bg-secondary">
        {item.image ? (
          <Image
            src={item.image}
            alt={item.name}
            fill
            sizes="(max-width: 480px) 50vw, 200px"
            className={`object-cover group-hover:scale-105 transition-all duration-500 ${
              imgLoaded ? "opacity-100" : "opacity-0"
            }`}
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgLoaded(false)}
          />
        ) : null}
        {!imgLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-secondary text-cafe-muted">
            <span className="text-3xl">🍽️</span>
          </div>
        )}
      </div>
      <div className="space-y-1">
        <h3 className="font-bold text-sm text-cafe-text leading-tight truncate">
          {item.name}
        </h3>
        <div className="flex items-center gap-1">
          <Star size={11} className="text-amber-400 fill-amber-400" />
          <span className="text-[11px] font-semibold text-amber-500">{item.rating}</span>
        </div>
        <p className="text-[11px] text-cafe-muted leading-snug line-clamp-2">
          {item.description}
        </p>
        <div className="flex items-center justify-between pt-1">
          <span className="font-bold text-sm text-primary">
            {(item.sizes ?? []).some((s) => s.extra_price > 0) && <span className="text-[10px] font-semibold text-cafe-muted mr-0.5">from </span>}
            {formatRupiah(item.price)}
          </span>
          <button
            onClick={handleQuickAdd}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-primary text-white
                       hover:bg-primary-dark active:scale-90 transition-all duration-150 shadow-sm"
            aria-label={`Add ${item.name} to cart`}
          >
            <Plus size={16} strokeWidth={3} />
          </button>
        </div>
      </div>
    </div>
  );
}
