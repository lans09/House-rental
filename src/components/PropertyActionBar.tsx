'use client';

import React, { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { HouseOneStore } from '@/lib/admin-store';

export function PropertyActionBar({
  propertyTitle,
  propertyAddress,
  propertySlug,
}: {
  propertyTitle: string;
  propertyAddress: string;
  propertySlug: string;
}) {
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('Inspection fee demanded');
  const [amountDemanded, setAmountDemanded] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  const handleShare = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/properties/${propertySlug}`
        : `https://myrentnest.com/properties/${propertySlug}`;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: `${propertyTitle} — MyRentNest`,
          text: `Check out this verified listing on MyRentNest (₦0 inspection fee): ${propertyTitle}`,
          url: shareUrl,
        });
        return;
      } catch {
        // User cancelled or share unsupported — fall through to clipboard
      }
    }

    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopied(true);
        HouseOneStore.emitToast({
          title: 'Listing link copied',
          message: 'Share it anywhere on WhatsApp or messages.',
          tone: 'success',
        });
        setTimeout(() => setCopied(false), 2500);
      } catch {
        // ignore clipboard denial
      }
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'fraud_report',
          propertyAddress: `${propertyTitle} (${propertyAddress})`,
          agentNameOrPhone: reportReason,
          amountDemanded: amountDemanded.trim() || reportReason,
          incidentNotes: notes.trim() || `Reported from property page: ${propertySlug}`,
          reporterContact: user?.email || 'Guest Seeker',
        }),
      });
      if (res.ok) {
        HouseOneStore.addSupportTicket({
          id: `FRD-${Date.now().toString().slice(-5)}`,
          kind: 'violation_report',
          senderName: user ? `${user.firstName} ${user.lastName}`.trim() : 'Seeker',
          senderEmail: user?.email || 'guest@myrentnest.com',
          topic: `${reportReason}: ${propertyTitle}`,
          message: notes.trim() || `Flagged on ${propertyAddress}`,
          propertyAddress,
          amountDemanded: amountDemanded.trim() || reportReason,
        });
        setReportSent(true);
      }
    } catch {
      // ignore network error
    }
    setSubmitting(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleShare}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-[13.5px] font-semibold text-ink shadow-sm transition-all hover:bg-paper-100 cursor-pointer"
        aria-label="Share listing"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49" />
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49" />
        </svg>
        <span>{copied ? 'Copied' : 'Share'}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          setReportSent(false);
          setShowReportModal(true);
        }}
        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-[13.5px] font-semibold text-ink-700 shadow-sm transition-all hover:border-red-300 hover:text-red-700 cursor-pointer"
        aria-label="Report listing"
      >
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
        <span>Report</span>
      </button>

      {showReportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Report listing"
        >
          <div className="w-full max-w-md rounded-2xl bg-white border border-ink/10 p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-ink/10 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-red-700">
                  Zero-Fee &amp; Accuracy Desk
                </p>
                <h3 className="font-serif text-2xl text-ink mt-0.5">
                  Report this listing
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowReportModal(false)}
                className="text-ink-500 hover:text-ink text-sm font-semibold px-2 py-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {reportSent ? (
              <div className="space-y-4 py-2">
                <p className="text-[14px] text-forest-900 bg-forest-50 border border-forest-200 rounded-xl p-4 leading-relaxed">
                  Thank you. Our compliance team has logged your report for{' '}
                  <strong>{propertyTitle}</strong> and will investigate immediately.
                </p>
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="w-full rounded-full bg-ink py-3 text-[14px] font-semibold text-white hover:bg-forest-900 cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-3.5">
                <div>
                  <label className="block text-[12.5px] font-semibold text-ink mb-1">
                    Reason
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value)}
                    className="w-full rounded-xl border border-ink/15 bg-paper px-3.5 py-2.5 text-[14px] text-ink"
                  >
                    <option value="Inspection fee demanded">Inspection / viewing fee demanded</option>
                    <option value="Price inflated above listing">Price quoted higher than listed</option>
                    <option value="Property already rented">Property is no longer available / rented</option>
                    <option value="Duplicate or misleading listing">Duplicate or misleading photos/details</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[12.5px] font-semibold text-ink mb-1">
                    Amount demanded (if applicable)
                  </label>
                  <input
                    type="text"
                    value={amountDemanded}
                    onChange={(e) => setAmountDemanded(e.target.value)}
                    placeholder="e.g. ₦10,000 gate fee"
                    className="w-full rounded-xl border border-ink/15 bg-paper px-3.5 py-2.5 text-[14px] text-ink"
                  />
                </div>

                <div>
                  <label className="block text-[12.5px] font-semibold text-ink mb-1">
                    Details
                  </label>
                  <textarea
                    rows={3}
                    required
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Share what happened so our desk can take action..."
                    className="w-full rounded-xl border border-ink/15 bg-paper px-3.5 py-2.5 text-[14px] text-ink"
                  />
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowReportModal(false)}
                    className="flex-1 rounded-full border border-ink/15 py-2.5 text-[13.5px] font-semibold text-ink hover:bg-paper cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="flex-1 rounded-full bg-red-700 py-2.5 text-[13.5px] font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Submitting…' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
