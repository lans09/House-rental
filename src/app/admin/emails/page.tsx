'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import type { EmailTemplateType } from '@/lib/email';

interface PreviewResponse {
  success: boolean;
  type: EmailTemplateType;
  variant: string | null;
  availableVariants: string[];
  availableTypes: EmailTemplateType[];
  subject: string;
  preheader: string;
  text: string;
  html: string;
  error?: string;
}

const TEMPLATE_GROUPS: Array<{
  title: string;
  items: Array<{ type: EmailTemplateType; label: string }>;
}> = [
  {
    title: 'Account & Security',
    items: [
      { type: 'welcome', label: 'Welcome' },
      { type: 'verify_email', label: 'Verify Email' },
      { type: 'password_reset', label: 'Password Reset' },
      { type: 'security_alert', label: 'Security Alert' },
      { type: 'account_status_update', label: 'Account Status' },
    ],
  },
  {
    title: 'Listings & Review',
    items: [
      { type: 'listing_submitted', label: 'Listing Submitted' },
      { type: 'listing_status_update', label: 'Listing Status Update' },
      { type: 'document_review_update', label: 'Document Review' },
      { type: 'listing_availability_check', label: 'Availability Check' },
    ],
  },
  {
    title: 'Viewings & Tours',
    items: [
      { type: 'viewing_requested', label: 'Viewing Requested' },
      { type: 'viewing_owner_alert', label: 'Owner Viewing Alert' },
      { type: 'viewing_status_update', label: 'Viewing Status Update' },
      { type: 'viewing_reminder', label: 'Viewing Reminder' },
    ],
  },
  {
    title: 'Seeker Activity',
    items: [
      { type: 'contact_unlocked', label: 'Contact Unlocked' },
      { type: 'saved_property_updated', label: 'Saved Home Updated' },
      { type: 'saved_search_match', label: 'New Search Match' },
      { type: 'support_ticket_update', label: 'Support Reply' },
    ],
  },
  {
    title: 'Compliance & Admin',
    items: [
      { type: 'compliance_new_listing', label: 'New Listing Queue' },
      { type: 'compliance_doc_resubmitted', label: 'Doc Resubmitted' },
      { type: 'compliance_fraud_alert', label: 'Fee / Fraud Alert' },
      { type: 'compliance_support_ticket', label: 'Support Ticket Queue' },
    ],
  },
];

function formatVariantLabel(variant: string): string {
  return variant
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export default function AdminEmailStudioPage() {
  const [selectedType, setSelectedType] =
    useState<EmailTemplateType>('listing_submitted');
  const [selectedVariant, setSelectedVariant] = useState<string>('');
  const [viewport, setViewport] = useState<'desktop' | 'mobile'>('desktop');
  const [viewMode, setViewMode] = useState<'html' | 'text'>('html');
  const [preview, setPreview] = useState<PreviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const params = new URLSearchParams({
      type: selectedType,
      format: 'json',
    });
    if (selectedVariant) {
      params.set('variant', selectedVariant);
    }

    fetch(`/api/notifications/email/preview?${params.toString()}`)
      .then(async (res) => {
        if (res.status === 401) {
          if (active) setUnauthorized(true);
          return null;
        }
        return (await res.json()) as PreviewResponse;
      })
      .then((json) => {
        if (!active || !json) return;
        setUnauthorized(false);
        setPreview(json);
      })
      .catch(() => {
        if (active) setPreview(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [selectedType, selectedVariant]);

  const handleSelectType = (type: EmailTemplateType) => {
    setSelectedType(type);
    setSelectedVariant('');
  };

  if (unauthorized) {
    return (
      <div className="min-h-screen bg-paper text-ink flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full text-center space-y-5">
          <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-forest-800">
            Admin Access Required
          </p>
          <h1 className="font-serif text-3xl text-ink">
            Unlock Admin Desk first
          </h1>
          <p className="text-[14px] text-ink-600 leading-relaxed">
            Email template previews are gated behind admin officer verification.
            Sign in on the Admin Desk to access all 20 templates.
          </p>
          <div className="pt-2">
            <Link
              href="/admin"
              className="inline-flex items-center justify-center rounded-full bg-ink px-6 py-3 text-[14px] font-semibold text-white hover:bg-forest-900 transition-colors"
            >
              Go to Admin Desk →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const rawPreviewHref = `/api/notifications/email/preview?type=${encodeURIComponent(
    selectedType
  )}${selectedVariant ? `&variant=${encodeURIComponent(selectedVariant)}` : ''}`;

  return (
    <div className="min-h-screen bg-paper text-ink pb-20">
      <div className="container-x pt-8 sm:pt-10 pb-6 border-b border-ink/10">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <Link
              href="/admin"
              className="text-[13px] font-medium text-ink-600 hover:text-ink transition-colors"
            >
              ← Back to Admin Desk
            </Link>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl tracking-[-0.02em] text-ink">
              Email Template Studio
            </h1>
            <p className="mt-1 text-[14px] text-ink-600">
              Preview all 20 transactional templates across desktop, mobile, and plain-text views.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full border border-ink/15 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  viewport === 'desktop'
                    ? 'bg-ink text-white'
                    : 'text-ink-600 hover:text-ink'
                }`}
              >
                Desktop
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  viewport === 'mobile'
                    ? 'bg-ink text-white'
                    : 'text-ink-600 hover:text-ink'
                }`}
              >
                Mobile
              </button>
            </div>

            <div className="inline-flex rounded-full border border-ink/15 bg-white p-1">
              <button
                type="button"
                onClick={() => setViewMode('html')}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  viewMode === 'html'
                    ? 'bg-forest-900 text-white'
                    : 'text-ink-600 hover:text-ink'
                }`}
              >
                HTML
              </button>
              <button
                type="button"
                onClick={() => setViewMode('text')}
                className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold transition-colors cursor-pointer ${
                  viewMode === 'text'
                    ? 'bg-forest-900 text-white'
                    : 'text-ink-600 hover:text-ink'
                }`}
              >
                Plain Text
              </button>
            </div>

            <a
              href={rawPreviewHref}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full border border-ink/15 bg-white px-4 py-2 text-[12.5px] font-semibold text-ink hover:bg-paper-100 transition-colors"
            >
              Raw HTML ↗
            </a>
          </div>
        </div>
      </div>

      <div className="container-x pt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Navigation */}
        <aside className="lg:col-span-3 space-y-6">
          {TEMPLATE_GROUPS.map((group) => (
            <div key={group.title}>
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-ink-500 mb-2">
                {group.title}
              </p>
              <div className="space-y-1">
                {group.items.map((item) => {
                  const isActive = item.type === selectedType;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handleSelectType(item.type)}
                      className={`w-full text-left px-3.5 py-2 rounded-xl text-[13.5px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-ink text-white font-semibold'
                          : 'text-ink-700 hover:bg-ink/5'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        {/* Right Preview Canvas */}
        <main className="lg:col-span-9 space-y-4">
          {/* Subject, Preheader & Variants */}
          <div className="border-b border-ink/10 pb-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-forest-800">
                  Subject
                </p>
                <p className="text-[16px] font-semibold text-ink truncate">
                  {preview?.subject || (loading ? 'Loading template…' : '—')}
                </p>
                {preview?.preheader && (
                  <p className="mt-1 text-[13px] text-ink-600">
                    <span className="font-semibold text-ink-500">Inbox snippet:</span>{' '}
                    {preview.preheader}
                  </p>
                )}
              </div>

              {preview && preview.availableVariants.length > 1 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {preview.availableVariants.map((variant) => {
                    const isCurrent =
                      (selectedVariant || preview.variant) === variant;
                    return (
                      <button
                        key={variant}
                        type="button"
                        onClick={() => setSelectedVariant(variant)}
                        className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold border transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-amber-400/25 border-amber-500/50 text-ink'
                            : 'bg-white border-ink/15 text-ink-600 hover:text-ink'
                        }`}
                      >
                        {formatVariantLabel(variant)}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Preview Frame */}
          {viewMode === 'html' ? (
            <div className="flex justify-center py-2">
              <div
                className={`w-full transition-all duration-200 rounded-2xl overflow-hidden border border-ink/10 bg-[#FBFAF7] shadow-sm ${
                  viewport === 'mobile' ? 'max-w-[390px]' : 'max-w-[680px]'
                }`}
              >
                {preview?.html ? (
                  <iframe
                    title={`Email preview: ${selectedType}`}
                    srcDoc={preview.html}
                    className="w-full h-[780px] border-0 bg-[#FBFAF7]"
                  />
                ) : (
                  <div className="h-[420px] flex items-center justify-center text-[14px] text-ink-500">
                    {loading ? 'Rendering template…' : 'Unable to load preview.'}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <pre className="whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-ink-800 bg-white border border-ink/10 rounded-2xl p-6 overflow-x-auto">
              {preview?.text || (loading ? 'Loading plain text…' : '')}
            </pre>
          )}
        </main>
      </div>
    </div>
  );
}
