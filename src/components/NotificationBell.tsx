'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { AppNotification, HouseOneStore } from '@/lib/admin-store';

function formatRelativeTime(iso: string): string {
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return 'Just now';
  const diffMin = Math.max(0, Math.floor((Date.now() - ts) / 60000));
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

export function NotificationBell() {
  const { user, isAuthenticated } = useAuth();
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith('/admin');
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(() => {
    const isAdmin = user?.role === 'admin' || isAdminRoute;
    if (!isAuthenticated && !isAdminRoute) {
      setNotifications([]);
      return;
    }
    const items = HouseOneStore.getNotificationsForRecipient({
      email: user?.email,
      role: user?.role || (isAdminRoute ? 'admin' : 'seeker'),
      isAdmin,
    });
    setNotifications(items);
  }, [isAuthenticated, isAdminRoute, user?.email, user?.role]);

  useEffect(() => {
    loadNotifications();
    const handler = () => loadNotifications();
    window.addEventListener('houseone-store-updated', handler);
    return () => window.removeEventListener('houseone-store-updated', handler);
  }, [loadNotifications]);

  // Also attempt background sync from Supabase API if available
  useEffect(() => {
    if (!isAuthenticated && !isAdminRoute) return;
    const roleParam = user?.role || (isAdminRoute ? 'admin' : 'seeker');
    const emailParam = user?.email ? `&email=${encodeURIComponent(user.email)}` : '';
    fetch(`/api/notifications?role=${encodeURIComponent(roleParam)}${emailParam}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.success && Array.isArray(data.notifications) && data.notifications.length > 0) {
          const existing = HouseOneStore.getNotifications();
          const existingIds = new Set(existing.map((n) => n.id));
          const merged = [...data.notifications.filter((n: AppNotification) => !existingIds.has(n.id)), ...existing];
          if (merged.length !== existing.length) {
            HouseOneStore.saveNotifications(merged);
          }
        }
      })
      .catch(() => {});
  }, [isAuthenticated, isAdminRoute, user?.email, user?.role]);

  useEffect(() => {
    const onOutsideClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, []);

  if (!isAuthenticated && !isAdminRoute) {
    return null;
  }

  const unreadCount = notifications.filter((n) => !n.read).length;
  const visible = filter === 'unread' ? notifications.filter((n) => !n.read) : notifications;

  const handleMarkAllRead = () => {
    HouseOneStore.markAllNotificationsRead({
      email: user?.email,
      role: user?.role || (isAdminRoute ? 'admin' : 'seeker'),
      isAdmin: user?.role === 'admin' || isAdminRoute,
    });
    if (user?.email) {
      fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAll: true, email: user.email }),
      }).catch(() => {});
    }
  };

  const handleNotificationClick = (item: AppNotification) => {
    if (!item.read) {
      HouseOneStore.markNotificationRead(item.id);
      fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      }).catch(() => {});
    }
    setOpen(false);
  };

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full border border-ink/15 bg-white text-ink transition-colors hover:border-forest-800 hover:bg-paper-100 cursor-pointer"
        aria-label={`Notifications (${unreadCount} unread)`}
        aria-expanded={open}
      >
        <svg
          className="h-[17px] w-[17px] text-ink-800"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unreadCount > 0 && (
          <span
            data-testid="notification-unread-badge"
            className="absolute -right-1 -top-1 flex min-w-[18px] h-[18px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-ink shadow-sm ring-2 ring-white"
          >
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="region"
          aria-label="Notification center"
          className="absolute right-0 mt-2.5 w-[330px] sm:w-[370px] rounded-2xl border border-ink/15 bg-white shadow-[0_20px_50px_-12px_rgba(22,20,15,0.22)] z-50 overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-ink/10 bg-paper">
            <div className="flex items-center gap-2">
              <span className="font-serif text-[15px] font-semibold text-ink">Alerts</span>
              {unreadCount > 0 && (
                <span className="text-[10px] font-semibold text-forest-800 bg-forest-50 border border-forest-200/70 px-2 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <div className="flex rounded-full bg-paper-100 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`px-2.5 py-0.5 rounded-full cursor-pointer transition-colors ${
                    filter === 'all' ? 'bg-white text-ink shadow-xs' : 'text-ink-600'
                  }`}
                >
                  All
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('unread')}
                  className={`px-2.5 py-0.5 rounded-full cursor-pointer transition-colors ${
                    filter === 'unread' ? 'bg-white text-ink shadow-xs' : 'text-ink-600'
                  }`}
                >
                  Unread
                </button>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-[11px] font-semibold text-forest-700 hover:text-ink underline underline-offset-2 cursor-pointer"
                >
                  Mark all read
                </button>
              )}
            </div>
          </div>

          {/* Notification Rows */}
          <div className="max-h-[360px] overflow-y-auto divide-y divide-ink/10">
            {visible.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-xs font-semibold text-ink">
                  {filter === 'unread' ? 'You are all caught up' : 'No alerts yet'}
                </p>
                <p className="mt-1 text-[11px] text-ink-600">
                  Viewing confirmations, mandate reviews, and security notices appear here.
                </p>
              </div>
            ) : (
              visible.slice(0, 12).map((item) => {
                const dotClass =
                  item.priority === 'urgent'
                    ? 'bg-red-500'
                    : item.priority === 'important'
                    ? 'bg-amber-500'
                    : 'bg-emerald-600';

                const content = (
                  <div
                    className={`flex items-start gap-3 px-4 py-3 transition-colors hover:bg-paper ${
                      !item.read ? 'bg-amber-50/35' : 'bg-white'
                    }`}
                  >
                    <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${dotClass}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className={`text-xs leading-snug ${!item.read ? 'font-bold text-ink' : 'font-semibold text-ink-800'}`}>
                          {item.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-ink-600">
                          {formatRelativeTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11.5px] leading-relaxed text-ink-600 line-clamp-2">
                        {item.message}
                      </p>
                    </div>
                  </div>
                );

                return item.href ? (
                  <Link
                    key={item.id}
                    href={item.href}
                    onClick={() => handleNotificationClick(item)}
                    className="block"
                  >
                    {content}
                  </Link>
                ) : (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNotificationClick(item)}
                    className="block w-full text-left cursor-pointer"
                  >
                    {content}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer Link */}
          <div className="flex items-center justify-between px-4 py-2.5 border-t border-ink/10 bg-paper text-[11px]">
            <Link
              href="/dashboard"
              onClick={() => setOpen(false)}
              className="font-semibold text-forest-800 hover:underline"
            >
              Open activity log →
            </Link>
            <Link
              href="/profile"
              onClick={() => setOpen(false)}
              className="text-ink-600 hover:text-ink"
            >
              Alert preferences
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
