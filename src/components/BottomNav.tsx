"use client";

import { usePathname, useRouter } from "next/navigation";
import { Home, ClipboardList, Clock, User } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/menu", label: "Home", icon: Home },
  { href: "/cart", label: "Orders", icon: ClipboardList },
  { href: "/history", label: "History", icon: Clock },
  { href: "/profile", label: "Profile", icon: User },
];

export default function BottomNav() {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] bg-cafe-card border-t border-cafe-border/50 z-50">
      <div className="flex items-center justify-around py-2 px-2">
        {navItems.map(({ href, label, icon: Icon }) => {
          const isActive = pathname.startsWith(href);
          return (
            <button
              key={href}
              onClick={() => router.push(href)}
              className={cn(
                "flex flex-col items-center gap-0.5 py-1 px-3 rounded-xl transition-all duration-200",
                isActive
                  ? "text-primary"
                  : "text-cafe-muted hover:text-cafe-text"
              )}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 2} />
              <span
                className={cn(
                  "text-[10px]",
                  isActive ? "font-bold" : "font-medium"
                )}
              >
                {label}
              </span>
              {isActive && (
                <div className="w-1 h-1 rounded-full bg-primary" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
