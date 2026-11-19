'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';

interface ToastPayload {
  id: string;
  title: string;
  message?: string;
  tone?: 'success' | 'info' | 'warning' | 'error';
  href?: string;
}

export function NotificationToast() {
  const [toasts, setToasts] = useState<ToastPayload[]>([]);

  useEffect(() => {
    const onToast = (event: Event) => {
      const detail = (event as CustomEvent<Omit<ToastPayload, 'id'>>).detail;
      if (!detail?.title) return;
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...detail, id }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    };
    window.addEventListener('myrentnest-toast', onToast);
    return () => window.removeEventListener('myrentnest-toast', onToast);
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-[340px] pointer-events-none"
    >
      {toasts.map((t) => {
        const dotColor =
          t.tone === 'error'
            ? 'bg-red-400'
            : t.tone === 'warning'
            ? 'bg-amber-400'
            : t.tone === 'info'
            ? 'bg-sky-400'
            : 'bg-emerald-400';

        return (
          <div
            key={t.id}
            className="pointer-events-auto flex items-start gap-2.5 rounded-2xl bg-ink px-4 py-3 text-white shadow-[0_14px_34px_-10px_rgba(22,20,15,0.45)] border border-white/10"
          >
            <span className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${dotColor}`} />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold leading-snug">{t.title}</p>
              {t.message && (
                <p className="mt-0.5 text-[11px] text-white/70 leading-snug">{t.message}</p>
              )}
              {t.href && (
                <Link
                  href={t.href}
                  onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
                  className="mt-1 inline-block text-[11px] font-semibold text-amber-300 hover:underline"
                >
                  View details →
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Close notification"
              className="text-white/60 hover:text-white text-sm leading-none cursor-pointer"
            >
              ×
            </button>
          </div>
        );
      })}
    </div>
  );
}
