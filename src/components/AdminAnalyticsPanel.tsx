'use client';

import React from 'react';
import {
  CatalogueItem,
  MemberRecord,
  SupportTicketRecord,
  ViewingRequest,
} from '@/lib/admin-store';

export function AdminAnalyticsPanel({
  catalogue,
  members,
  viewings,
  supportTickets,
  adminEmail,
}: {
  catalogue: CatalogueItem[];
  members: MemberRecord[];
  viewings: ViewingRequest[];
  supportTickets: SupportTicketRecord[];
  adminEmail: string;
}) {
  const published = catalogue.filter((c) => c.status === 'published').length;
  const pending = catalogue.filter((c) => c.status === 'pending').length;
  const rentedOrOffline = catalogue.filter((c) => c.status === 'unpublished').length;

  const confirmedViewings = viewings.filter((v) => v.status === 'confirmed').length;
  const completedViewings = viewings.filter((v) => v.status === 'completed').length;
  const conversionPct =
    viewings.length > 0
      ? Math.round(((confirmedViewings + completedViewings) / viewings.length) * 100)
      : 0;

  const resolvedTickets = supportTickets.filter(
    (t) => t.status === 'replied' || t.status === 'resolved'
  ).length;
  const ticketResolutionPct =
    supportTickets.length > 0
      ? Math.round((resolvedTickets / supportTickets.length) * 100)
      : 100;

  // Breakdown by state
  const stateMap = new Map<string, number>();
  for (const item of catalogue) {
    const key = item.state || 'Other';
    stateMap.set(key, (stateMap.get(key) || 0) + 1);
  }
  const byState = Array.from(stateMap.entries()).sort((a, b) => b[1] - a[1]);
  const maxStateCount = Math.max(1, ...byState.map(([, count]) => count));

  const ownersCount = members.filter((m) => m.role === 'owner').length;
  const seekersCount = members.filter((m) => m.role === 'seeker').length;

  return (
    <div className="space-y-10">
      {/* Top KPI Strip (Borderless Editorial Typography) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6 border-b border-ink/10 pb-8">
        <div>
          <p className="font-serif text-4xl text-ink tabular-nums">{published}</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.1em] text-forest-800">
            Live Listings
          </p>
          <p className="text-xs text-ink-600 mt-0.5">
            {pending} pending · {rentedOrOffline} rented/offline
          </p>
        </div>

        <div>
          <p className="font-serif text-4xl text-ink tabular-nums">{conversionPct}%</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.1em] text-ink-600">
            Viewing Confirmation
          </p>
          <p className="text-xs text-ink-600 mt-0.5">
            {confirmedViewings + completedViewings} of {viewings.length} viewings
          </p>
        </div>

        <div>
          <p className="font-serif text-4xl text-ink tabular-nums">{ticketResolutionPct}%</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.1em] text-ink-600">
            Support Resolution
          </p>
          <p className="text-xs text-ink-600 mt-0.5">
            {resolvedTickets} of {supportTickets.length} tickets handled
          </p>
        </div>

        <div>
          <p className="font-serif text-4xl text-ink tabular-nums">{members.length}</p>
          <p className="mt-1 text-xs font-semibold uppercase tracking-[0.1em] text-ink-600">
            Registered Accounts
          </p>
          <p className="text-xs text-ink-600 mt-0.5">
            {ownersCount} owners · {seekersCount} seekers
          </p>
        </div>
      </div>

      {/* Listings by State + Viewing Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-forest-800">
              Geographic Coverage
            </p>
            <h2 className="font-serif text-2xl text-ink mt-0.5">
              Listings by State
            </h2>
          </div>

          {byState.length === 0 ? (
            <p className="text-sm text-ink-600">No properties submitted yet.</p>
          ) : (
            <div className="space-y-3">
              {byState.map(([stateName, count]) => (
                <div key={stateName} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-semibold text-ink">
                    <span>{stateName}</span>
                    <span className="font-mono">{count}</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-ink/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-forest-800"
                      style={{ width: `${Math.round((count / maxStateCount) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-forest-800">
              Role &amp; Access Governance
            </p>
            <h2 className="font-serif text-2xl text-ink mt-0.5">
              Super Admin &amp; Moderation Scope
            </h2>
          </div>

          <div className="rounded-2xl border border-ink/10 bg-white p-5 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-ink/10 pb-3">
              <span className="text-ink-600">Active Super Admin</span>
              <span className="font-mono text-xs font-semibold text-forest-900 bg-forest-50 border border-forest-200 px-2.5 py-1 rounded-full">
                {adminEmail}
              </span>
            </div>
            <ul className="space-y-2 text-[13px] text-ink-700 leading-relaxed">
              <li>
                <strong className="text-ink">Super Admin:</strong> Full access to approve/reject listings, inspect NIN &amp; mandate documents, suspend accounts, reply to support/fraud reports, and preview all 21 email templates.
              </li>
              <li>
                <strong className="text-ink">Moderator (Supabase role):</strong> Can audit pending listings and reply to support tickets via `/admin` once assigned `role = &apos;moderator&apos;` in `public.profiles`.
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
