"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck, CheckCircle2, Clock, Package, XCircle } from "lucide-react";
import type { AppNotification } from "@/types";
import {
  fetchMyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from "@/lib/api";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn, formatDateTime } from "@/lib/utils";

export function NotificationBell() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetchMyNotifications();
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // ignore polling errors when offline or unauthenticated
    }
  }, []);

  useEffect(() => {
    void load();
    const interval = setInterval(() => {
      void load();
    }, 25000);
    const onFocus = () => void load();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [load]);

  async function handleSelect(n: AppNotification) {
    if (!n.isRead) {
      try {
        await markNotificationRead(n._id);
        setNotifications((prev) =>
          prev.map((item) => (item._id === n._id ? { ...item, isRead: true } : item))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    setOpen(false);
    router.push(n.link || "/dashboard");
  }

  async function handleMarkAllRead() {
    try {
      await markAllNotificationsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // ignore
    }
  }

  function renderIcon(type: AppNotification["type"]) {
    if (type === "order_accepted") return <CheckCircle2 className="size-4 text-emerald-500 shrink-0" />;
    if (type === "order_rejected" || type === "order_cancelled") {
      return <XCircle className="size-4 text-red-500 shrink-0" />;
    }
    if (type === "order_placed") return <Package className="size-4 text-[#f43f5e] shrink-0" />;
    return <Clock className="size-4 text-amber-500 shrink-0" />;
  }

  return (
    <DropdownMenu
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) void load();
      }}
    >
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Notifications"
          className="relative size-9 rounded-full border border-border bg-muted/50 text-foreground hover:bg-muted flex items-center justify-center transition-colors cursor-pointer"
        >
          <Bell className="size-4" />
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 grid min-w-4 h-4 px-1 place-items-center rounded-full bg-[#f43f5e] text-[9px] font-black text-white shadow-md">
              {unreadCount > 9 ? "9+" : unreadCount}
            </span>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        className="w-80 sm:w-96 p-2 rounded-2xl shadow-xl border-border bg-popover text-popover-foreground"
      >
        <div className="flex items-center justify-between px-2 py-1.5">
          <DropdownMenuLabel className="p-0 text-sm font-bold text-foreground">
            Notifications
          </DropdownMenuLabel>
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => void handleMarkAllRead()}
              className="h-7 px-2 text-xs font-semibold text-[#f43f5e] hover:text-[#e11d48]"
            >
              <CheckCheck className="size-3.5 mr-1" />
              Mark all read
            </Button>
          )}
        </div>
        <DropdownMenuSeparator className="my-1 bg-border" />

        {notifications.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">
            No notifications yet. Order updates will appear here.
          </div>
        ) : (
          <div className="max-h-80 overflow-y-auto space-y-1 pr-0.5">
            {notifications.map((n) => (
              <button
                key={n._id}
                type="button"
                onClick={() => void handleSelect(n)}
                className={cn(
                  "w-full text-left flex items-start gap-2.5 rounded-xl p-2.5 transition-colors hover:bg-muted cursor-pointer",
                  !n.isRead && "bg-[#f43f5e]/5"
                )}
              >
                <div className="mt-0.5">{renderIcon(n.type)}</div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-foreground truncate">{n.title}</p>
                    {!n.isRead && <span className="size-2 shrink-0 rounded-full bg-[#f43f5e]" />}
                  </div>
                  <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                    {n.message}
                  </p>
                  <p className="text-[10px] text-muted-foreground/80">
                    {formatDateTime(n.createdAt)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
