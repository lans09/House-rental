'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { HouseOneStore, SupportTicketRecord } from '@/lib/admin-store';
import { pushInAppNotification } from '@/lib/notifications';

const SUPPORT_TOPICS = [
  'Verification & Document Audit',
  'Account & Login Assistance',
  'Listing Pricing or Edits',
  'Inspection Scheduling Help',
  'General Platform Enquiry',
];

export default function SupportPage() {
  const { user } = useAuth();

  // Direct Support Enquiry state
  const [enquirySubmitted, setEnquirySubmitted] = useState(false);
  const [enquiryRef, setEnquiryRef] = useState<string | null>(null);
  const [enquirySubmitting, setEnquirySubmitting] = useState(false);
  const [enquiryData, setEnquiryData] = useState({
    senderName: '',
    senderEmail: '',
    topic: SUPPORT_TOPICS[0],
    message: '',
  });

  // Fee Violation Report state
  const [reportSubmitted, setReportSubmitted] = useState(false);
  const [ticketRef, setTicketRef] = useState<string | null>(null);
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportData, setReportData] = useState({
    propertyAddress: '',
    agentNameOrPhone: '',
    amountDemanded: '',
    incidentNotes: '',
    reporterContact: '',
  });

  const [tickets, setTickets] = useState<SupportTicketRecord[]>([]);
  const [recentSessionIds, setRecentSessionIds] = useState<string[]>([]);

  useEffect(() => {
    if (user) {
      setEnquiryData((prev) => ({
        ...prev,
        senderName: prev.senderName || `${user.firstName} ${user.lastName}`.trim(),
        senderEmail: prev.senderEmail || user.email,
      }));
    }
  }, [user]);

  useEffect(() => {
    const syncTickets = () => setTickets(HouseOneStore.getSupportTickets());
    syncTickets();
    window.addEventListener('houseone-store-updated', syncTickets);
    return () => window.removeEventListener('houseone-store-updated', syncTickets);
  }, []);

  const visibleTickets = tickets.filter((t) => {
    if (recentSessionIds.includes(t.id)) return true;
    if (user?.email && t.senderEmail.toLowerCase() === user.email.toLowerCase()) return true;
    return false;
  });

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnquirySubmitting(true);
    let refId = `RME-${Date.now().toString().slice(-5)}`;
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'support_ticket',
          senderEmail: enquiryData.senderEmail.trim().toLowerCase(),
          topic: enquiryData.topic,
          message: enquiryData.message,
        }),
      });
      const json = await res.json();
      if (json?.ticketId) refId = json.ticketId;
    } catch {
      // graceful offline fallback
    }

    HouseOneStore.addSupportTicket({
      id: refId,
      kind: 'enquiry',
      senderName: enquiryData.senderName.trim() || 'Resident / Lister',
      senderEmail: enquiryData.senderEmail.trim().toLowerCase(),
      topic: enquiryData.topic,
      message: enquiryData.message.trim(),
    });

    pushInAppNotification({
      recipientEmail: '*',
      recipientRole: 'admin',
      eventType: 'compliance_support_ticket',
      category: 'support',
      priority: 'important',
      title: `Support Enquiry #${refId}: ${enquiryData.topic}`,
      message: `${enquiryData.senderEmail.trim()} — ${enquiryData.message.slice(0, 140)}`,
      href: '/admin',
      toast: {
        title: `Support ticket #${refId} submitted`,
        message: 'Our Admin Desk will reply directly to your email and notification feed.',
        tone: 'success',
      },
    });

    setRecentSessionIds((prev) => [refId, ...prev]);
    setEnquiryRef(refId);
    setEnquirySubmitting(false);
    setEnquirySubmitted(true);
    setEnquiryData((prev) => ({ ...prev, message: '' }));
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportSubmitting(true);
    let refId = `FRD-${Date.now().toString().slice(-5)}`;
    try {
      const res = await fetch('/api/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'fraud_report',
          ...reportData,
        }),
      });
      const json = await res.json();
      if (json?.ticketId) refId = json.ticketId;
    } catch {
      // graceful offline fallback
    }

    const contactStr = reportData.reporterContact.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactStr);

    HouseOneStore.addSupportTicket({
      id: refId,
      kind: 'violation_report',
      senderName: user ? `${user.firstName} ${user.lastName}`.trim() : 'Violation Reporter',
      senderEmail: isEmail ? contactStr.toLowerCase() : user?.email || '',
      senderPhone: !isEmail ? contactStr : undefined,
      topic: `₦0 Fee Violation: ${reportData.propertyAddress}`,
      message:
        reportData.incidentNotes.trim() ||
        `${reportData.amountDemanded} demanded by ${reportData.agentNameOrPhone}`,
      propertyAddress: reportData.propertyAddress.trim(),
      agentNameOrPhone: reportData.agentNameOrPhone.trim(),
      amountDemanded: reportData.amountDemanded.trim(),
    });

    pushInAppNotification({
      recipientEmail: '*',
      recipientRole: 'admin',
      eventType: 'compliance_fraud_alert',
      category: 'security',
      priority: 'urgent',
      title: `₦0 Fee Violation Report: ${reportData.propertyAddress}`,
      message: `${reportData.amountDemanded} demanded (${reportData.agentNameOrPhone}). Ref #${refId}`,
      href: '/admin',
      toast: {
        title: `Violation report #${refId} logged`,
        message: 'Compliance desk has been alerted for immediate action.',
        tone: 'warning',
      },
    });

    setRecentSessionIds((prev) => [refId, ...prev]);
    setTicketRef(refId);
    setReportSubmitting(false);
    setReportSubmitted(true);
  };

  return (
    <div className="bg-paper min-h-screen text-ink pb-24 font-sans">
      {/* Header */}
      <header className="border-b border-ink/10 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-forest-50 border border-forest-200/60 text-forest-900 text-xs font-semibold mb-4">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Support &amp; Verification Desk
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-ink">
            How can we help you?
          </h1>
          <p className="mt-3 text-base text-ink-600 max-w-xl leading-relaxed">
            Submit support enquiries or inspection fee violation reports directly to the MyRentNest Compliance &amp; Admin Desk—replies arrive straight in your inbox and notification bell.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <a
              href="#support-enquiry-form"
              className="inline-flex items-center gap-2 rounded-xl bg-forest-900 hover:bg-ink text-white px-5 py-3 text-sm font-semibold transition-all shadow-sm cursor-pointer"
            >
              <span>Message Support Desk</span>
              <span>→</span>
            </a>
            <a
              href="mailto:support@myrentnest.com"
              className="inline-flex items-center gap-2 rounded-xl border border-ink/15 bg-white px-5 py-3 text-sm font-semibold text-ink hover:bg-paper transition-colors"
            >
              <svg
                className="w-4 h-4 text-ink-600"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
              </svg>
              <span>support@myrentnest.com</span>
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-10 space-y-12">
        {/* Direct Support Desk Form (Admin-Replied) */}
        <section
          id="support-enquiry-form"
          className="scroll-mt-24 bg-white border border-ink/15 rounded-2xl p-6 sm:p-8 shadow-sm"
        >
          <div className="max-w-2xl">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-forest-900 bg-forest-50 border border-forest-200 px-2.5 py-1 rounded-md mb-2.5">
              Admin Support Inbox
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
              Send an Enquiry to Our Compliance &amp; Support Team
            </h2>
            <p className="text-sm text-ink-600 mt-2 leading-relaxed">
              Need help with mandate documents, account access, or scheduled inspections? Our admin team replies directly via email and your dashboard alerts.
            </p>
          </div>

          {enquirySubmitted ? (
            <div className="mt-6 p-5 bg-forest-50 border border-forest-200 rounded-xl text-forest-900 space-y-2">
              <h3 className="font-bold text-sm">
                Support Ticket Logged {enquiryRef ? `(#${enquiryRef})` : ''}
              </h3>
              <p className="text-xs text-forest-800 leading-relaxed">
                Thank you. Our admin desk has received your enquiry and will respond directly to your email and notification feed.
              </p>
              <button
                type="button"
                onClick={() => setEnquirySubmitted(false)}
                className="mt-2 text-xs font-semibold text-forest-900 underline cursor-pointer"
              >
                Send another message
              </button>
            </div>
          ) : (
            <form onSubmit={handleEnquirySubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                    Your Name
                  </label>
                  <input
                    type="text"
                    required
                    value={enquiryData.senderName}
                    onChange={(e) =>
                      setEnquiryData({ ...enquiryData, senderName: e.target.value })
                    }
                    placeholder="e.g. Chinedu Okafor"
                    className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                    Reply Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={enquiryData.senderEmail}
                    onChange={(e) =>
                      setEnquiryData({ ...enquiryData, senderEmail: e.target.value })
                    }
                    placeholder="you@example.com"
                    className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                  Topic
                </label>
                <select
                  value={enquiryData.topic}
                  onChange={(e) =>
                    setEnquiryData({ ...enquiryData, topic: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800 cursor-pointer"
                >
                  {SUPPORT_TOPICS.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                  Message
                </label>
                <textarea
                  rows={3}
                  required
                  value={enquiryData.message}
                  onChange={(e) =>
                    setEnquiryData({ ...enquiryData, message: e.target.value })
                  }
                  placeholder="Describe your listing reference, account question, or viewing issue..."
                  className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800"
                />
              </div>

              <button
                type="submit"
                disabled={enquirySubmitting}
                className="px-5 py-2.5 rounded-xl bg-ink text-white text-sm font-semibold hover:bg-forest-900 transition-colors cursor-pointer disabled:opacity-60"
              >
                {enquirySubmitting ? 'Sending Enquiry...' : 'Submit Support Enquiry'}
              </button>
            </form>
          )}
        </section>

        {/* Your Recent Support Tickets & Admin Replies */}
        {visibleTickets.length > 0 && (
          <section className="space-y-4">
            <h2 className="text-xl font-bold text-ink tracking-tight">
              Your Support Tickets &amp; Admin Replies
            </h2>
            <div className="space-y-3">
              {visibleTickets.map((t) => (
                <div
                  key={t.id}
                  className="bg-white border border-ink/15 rounded-2xl p-5 space-y-3 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-ink">#{t.id}</span>
                      <span className="text-sm font-semibold text-ink">{t.topic}</span>
                    </div>
                    <span
                      className={`text-[11px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${
                        t.status === 'resolved' || t.status === 'replied'
                          ? 'bg-forest-50 text-forest-800 border border-forest-200'
                          : 'bg-amber-50 text-amber-900 border border-amber-200'
                      }`}
                    >
                      {t.status}
                    </span>
                  </div>
                  <p className="text-xs text-ink-600 leading-relaxed">{t.message}</p>
                  {t.adminReply && (
                    <div className="p-3.5 rounded-xl bg-forest-50/70 border border-forest-200 text-xs text-forest-950 space-y-1">
                      <p className="font-bold uppercase tracking-wider text-[10px] text-forest-800">
                        Reply from {t.repliedBy || 'MyRentNest Admin Desk'}
                      </p>
                      <p className="leading-relaxed">{t.adminReply}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Anti-Touting / Inspection Fee Reporting */}
        <section
          id="report-fee-form"
          className="scroll-mt-24 bg-white border border-amber-300/80 rounded-2xl p-6 sm:p-8 shadow-sm"
        >
          <div className="max-w-2xl">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-amber-900 bg-amber-100 px-2.5 py-1 rounded-md mb-2.5">
              ₦0 Inspection Guarantee
            </span>
            <h2 className="text-xl sm:text-2xl font-bold text-ink tracking-tight">
              Report an Agent Demanding Inspection Fees
            </h2>
            <p className="text-sm text-ink-600 mt-2 leading-relaxed">
              Every MyRentNest inspection is completely free. If any agent, caretaker, or gatekeeper asks for viewing or mobilization fees, tell us immediately.
            </p>
          </div>

          {reportSubmitted ? (
            <div className="mt-6 p-5 bg-forest-50 border border-forest-200 rounded-xl text-forest-900 space-y-2">
              <h3 className="font-bold text-sm">Report Received {ticketRef ? `(#${ticketRef})` : ''}</h3>
              <p className="text-xs text-forest-800 leading-relaxed">
                Thank you. Our compliance team has flagged this listing for review and will contact the property owner directly.
              </p>
              <button
                type="button"
                onClick={() => setReportSubmitted(false)}
                className="mt-2 text-xs font-semibold text-forest-900 underline cursor-pointer"
              >
                Submit another report
              </button>
            </div>
          ) : (
            <form onSubmit={handleReportSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                    Property Address or Title
                  </label>
                  <input
                    type="text"
                    required
                    value={reportData.propertyAddress}
                    onChange={(e) =>
                      setReportData({ ...reportData, propertyAddress: e.target.value })
                    }
                    placeholder="e.g. 3-Bed Flat in Independence Layout"
                    className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                    Agent Name / Phone
                  </label>
                  <input
                    type="text"
                    required
                    value={reportData.agentNameOrPhone}
                    onChange={(e) =>
                      setReportData({ ...reportData, agentNameOrPhone: e.target.value })
                    }
                    placeholder="e.g. Agent Kalu / 0803..."
                    className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                    Amount Demanded
                  </label>
                  <input
                    type="text"
                    required
                    value={reportData.amountDemanded}
                    onChange={(e) =>
                      setReportData({ ...reportData, amountDemanded: e.target.value })
                    }
                    placeholder="e.g. ₦5,000"
                    className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                    Your Email or Phone
                  </label>
                  <input
                    type="text"
                    required
                    value={reportData.reporterContact}
                    onChange={(e) =>
                      setReportData({ ...reportData, reporterContact: e.target.value })
                    }
                    placeholder="For our team to follow up"
                    className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink-700 mb-1.5">
                  Details (Optional)
                </label>
                <textarea
                  rows={2}
                  value={reportData.incidentNotes}
                  onChange={(e) =>
                    setReportData({ ...reportData, incidentNotes: e.target.value })
                  }
                  placeholder="What was said or requested..."
                  className="w-full px-3.5 py-2.5 bg-paper border border-ink/15 text-sm text-ink rounded-xl focus:outline-none focus:border-forest-800"
                />
              </div>

              <button
                type="submit"
                disabled={reportSubmitting}
                className="px-5 py-2.5 rounded-xl bg-forest-900 text-white text-sm font-semibold hover:bg-ink transition-colors cursor-pointer disabled:opacity-60"
              >
                {reportSubmitting ? 'Submitting Report...' : 'Submit Report'}
              </button>
            </form>
          )}
        </section>

        {/* FAQ Section */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-ink tracking-tight">
            Common Questions
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white border border-ink/10 rounded-xl p-5 space-y-1.5">
              <h3 className="font-semibold text-sm text-ink">
                How is DisCo Band electricity listed and checked?
              </h3>
              <p className="text-xs text-ink-600 leading-relaxed">
                Power supply and DisCo band status are first declared by the landlord or property custodian (defaulting to &ldquo;Not specified&rdquo; until supplied). During on-site inspection, we check the physical meter arrangement and transformer/backup setup, and encourage seekers to ask directly during their free viewing.
              </p>
            </div>

            <div className="bg-white border border-ink/10 rounded-xl p-5 space-y-1.5">
              <h3 className="font-semibold text-sm text-ink">
                Dedicated vs Shared Prepaid Meters?
              </h3>
              <p className="text-xs text-ink-600 leading-relaxed">
                Dedicated meters are exclusive to your flat so you control your token usage. Shared meters split costs across tenants.
              </p>
            </div>

            <div className="bg-white border border-ink/10 rounded-xl p-5 space-y-1.5">
              <h3 className="font-semibold text-sm text-ink">
                How are landlords verified?
              </h3>
              <p className="text-xs text-ink-600 leading-relaxed">
                Landlords submit an authentic Deed of Assignment or C of O, alongside signed authorization before listings go live.
              </p>
            </div>

            <div className="bg-white border border-ink/10 rounded-xl p-5 space-y-1.5">
              <h3 className="font-semibold text-sm text-ink">
                Are inspections really ₦0?
              </h3>
              <p className="text-xs text-ink-600 leading-relaxed">
                Yes. Inspections on MyRentNest are strictly free. Any agent charging viewing fees is suspended immediately.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
