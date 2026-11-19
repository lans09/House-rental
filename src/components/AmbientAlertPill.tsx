'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { AppNotification, HouseOneStore, NotificationCategory } from '@/lib/admin-store';

interface AmbientAlertPillProps {
  categories?: NotificationCategory[];
  forceAdmin?: boolean;
  className?: string;
}

export function AmbientAlertPill({
  categories,
  forceAdmin = false,
  className = '',
}: AmbientAlertPillProps) {
  const { user } = useAuth();
  const [alertItem, setAlertItem] = useState<AppNotification | null>(null);

  const loadAlert = useCallback(() => {
    const list = HouseOneStore.getNotificationsForRecipient({
      email: user?.email,
      role: user?.role || (forceAdmin ? 'admin' : 'seeker'),
      isAdmin: forceAdmin || user?.role === 'admin',
    });

    const match = list.find(
      (n) =>
        !n.read &&
        (n.priority === 'important' || n.priority === 'urgent') &&
        (!categories || categories.includes(n.category))
    );
    setAlertItem(match || null);
  }, [categories, forceAdmin, user?.email, user?.role]);

  useEffect(() => {
    loadAlert();
    window.addEventListener('houseone-store-updated', loadAlert);
    return () => window.removeEventListener('houseone-store-updated', loadAlert);
  }, [loadAlert]);

  if (!alertItem) return null;

  const isUrgent = alertItem.priority === 'urgent';

  return (
    <div className={`flex items-center justify-between gap-3 h-9 px-3.5 rounded-full border text-xs transition-all ${
      isUrgent
        ? 'bg-red-50/90 border-red-200 text-red-900'
        : 'bg-ink text-white border-ink/20'
    } ${className}`}>
      <div className="flex items-center gap-2 min-w-0">
        <span
          className={`h-2 w-2 rounded-full shrink-0 ${
            isUrgent ? 'bg-red-500' : 'bg-amber-400'
          }`}
        />
        <span className="font-semibold truncate">{alertItem.title}</span>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {alertItem.href && (
          <Link
            href={alertItem.href}
            onClick={() => HouseOneStore.markNotificationRead(alertItem.id)}
            className={`font-semibold whitespace-nowrap hover:underline ${
              isUrgent ? 'text-red-800' : 'text-amber-300'
            }`}
          >
            Review →
          </Link>
        )}
        <button
          type="button"
          onClick={() => HouseOneStore.markNotificationRead(alertItem.id)}
          aria-label="Dismiss alert"
          className={`opacity-70 hover:opacity-100 cursor-pointer ${
            isUrgent ? 'text-red-900' : 'text-white'
          }`}
        >
          ×
        </button>
      </div>
    </div>
  );
}
