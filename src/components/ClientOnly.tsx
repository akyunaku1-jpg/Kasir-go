"use client";

import { useEffect, useState, ReactNode } from "react";
import { useAuthStore } from "@/store";

interface ClientOnlyProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export default function ClientOnly({ children, fallback }: ClientOnlyProps) {
  const [mounted, setMounted] = useState(false);
  const initialize = useAuthStore((s) => s.initialize);
  const isLoading = useAuthStore((s) => s.isLoading);

  useEffect(() => {
    setMounted(true);
    initialize();
  }, [initialize]);

  if (!mounted || isLoading) {
    return (
      fallback ?? (
        <div className="min-h-dvh flex items-center justify-center bg-cafe-ivory">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-3 border-primary/30 border-t-primary rounded-full animate-spin" />
            <p className="text-xs text-cafe-muted font-medium">Loading...</p>
          </div>
        </div>
      )
    );
  }

  return <>{children}</>;
}
