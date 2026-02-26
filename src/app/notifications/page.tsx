"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bell,
  CheckCheck,
  Trash2,
  Receipt,
  Info,
  Tag,
} from "lucide-react";
import { useAuthStore, fetchNotifications, markNotificationRead, markAllNotificationsRead, deleteNotification } from "@/store";
import { useToastStore } from "@/components/Toast";
import { Notification } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/Skeleton";

type FilterType = "all" | "transaction" | "system" | "promo";

const typeIcons = {
  transaction: Receipt,
  system: Info,
  promo: Tag,
};

const typeColors = {
  transaction: "bg-primary/10 text-primary",
  system: "bg-cafe-muted/10 text-cafe-muted",
  promo: "bg-accent/10 text-accent",
};

export default function NotificationsPage() {
  const router = useRouter();
  const { isLoggedIn, userId } = useAuthStore();
  const addToast = useToastStore((s) => s.addToast);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");

  const loadNotifications = async () => {
    setIsLoading(true);
    const data = await fetchNotifications();
    setNotifications(data);
    setIsLoading(false);
  };

  useEffect(() => {
    if (!isLoggedIn) { router.replace("/"); return; }
    loadNotifications();
  }, [isLoggedIn, router]);

  const filtered = useMemo(() => {
    if (filter === "all") return notifications;
    return notifications.filter((n) => n.type === filter);
  }, [notifications, filter]);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const handleMarkRead = async (id: string) => {
    await markNotificationRead(id);
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );
  };

  const handleMarkAllRead = async () => {
    if (!userId) return;
    await markAllNotificationsRead(userId);
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    addToast("All notifications marked as read", "success");
  };

  const handleDelete = async (id: string) => {
    await deleteNotification(id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));
    addToast("Notification deleted", "info");
  };

  const formatTimeAgo = (iso: string) => {
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d ago`;
    return new Date(iso).toLocaleDateString("id-ID", { month: "short", day: "numeric" });
  };

  const filters: { id: FilterType; label: string }[] = [
    { id: "all", label: "All" },
    { id: "transaction", label: "Transactions" },
    { id: "system", label: "System" },
    { id: "promo", label: "Promos" },
  ];

  return (
    <div className="min-h-dvh bg-cafe-ivory">
      <div className="sticky-header">
        <div className="px-4 pt-4 pb-3">
          <div className="flex items-center gap-3 mb-3">
            <button onClick={() => router.back()} className="w-9 h-9 flex items-center justify-center rounded-full bg-secondary hover:bg-secondary-dark transition-colors">
              <ArrowLeft size={18} />
            </button>
            <div className="flex-1">
              <h1 className="text-lg font-extrabold text-cafe-text">Notifications</h1>
              {unreadCount > 0 && (
                <p className="text-xs text-cafe-muted">{unreadCount} unread</p>
              )}
            </div>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllRead} className="flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
                <CheckCheck size={14} /> Mark all read
              </button>
            )}
          </div>

          <div className="flex gap-2 overflow-x-auto no-scrollbar">
            {filters.map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all",
                  filter === f.id ? "bg-primary text-white" : "bg-secondary text-cafe-muted hover:bg-secondary-dark"
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="page-content pt-3">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="card flex gap-3">
                <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-full" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-cafe-muted animate-fade-in">
            <Bell size={48} strokeWidth={1.2} className="mb-3 opacity-30" />
            <p className="font-semibold">No notifications</p>
            <p className="text-xs mt-1">You&apos;re all caught up!</p>
          </div>
        ) : (
          <div className="space-y-2 stagger-children">
            {filtered.map((notif) => {
              const Icon = typeIcons[notif.type] || Info;
              return (
                <div
                  key={notif.id}
                  onClick={() => handleMarkRead(notif.id)}
                  className={cn(
                    "card flex gap-3 cursor-pointer",
                    !notif.is_read && "border-l-4 border-l-primary"
                  )}
                >
                  <div className={cn("w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0", typeColors[notif.type])}>
                    <Icon size={18} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className={cn("text-sm text-cafe-text truncate", !notif.is_read ? "font-bold" : "font-medium")}>
                        {notif.title}
                      </h3>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(notif.id); }}
                        className="w-6 h-6 flex items-center justify-center rounded-full text-cafe-muted hover:bg-secondary hover:text-red-400 transition-colors flex-shrink-0"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                    <p className="text-xs text-cafe-muted mt-0.5 line-clamp-2">{notif.message}</p>
                    <p className="text-[10px] text-cafe-muted/70 mt-1">{formatTimeAgo(notif.created_at)}</p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
