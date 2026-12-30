'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { HouseOneStore, PropertyReviewRecord } from '@/lib/admin-store';

export function PropertyReviewsSection({
  propertySlug,
  propertyTitle,
}: {
  propertySlug: string;
  propertyTitle: string;
}) {
  const { user, isAuthenticated } = useAuth();
  const [reviews, setReviews] = useState<PropertyReviewRecord[]>([]);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const load = () => setReviews(HouseOneStore.getPropertyReviews(propertySlug));
    load();
    window.addEventListener('houseone-store-updated', load);
    return () => window.removeEventListener('houseone-store-updated', load);
  }, [propertySlug]);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !comment.trim()) return;
    HouseOneStore.addPropertyReview({
      propertySlug,
      reviewerName: `${user.firstName} ${user.lastName}`.trim() || 'Verified Member',
      reviewerEmail: user.email,
      rating,
      comment: comment.trim(),
    });
    setComment('');
    setRating(5);
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 3000);
  };

  return (
    <section className="pt-8 border-t border-ink/10 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-forest-800">
            Community Feedback
          </p>
          <h2 className="font-serif text-2xl sm:text-3xl tracking-[-0.02em] text-ink mt-1">
            Reviews &amp; Viewing Notes
          </h2>
        </div>
        {avgRating && (
          <div className="text-right">
            <p className="font-serif text-2xl text-ink">{avgRating} / 5.0</p>
            <p className="text-xs text-ink-600">
              {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}
            </p>
          </div>
        )}
      </div>

      {isAuthenticated && user ? (
        <form onSubmit={handleSubmit} className="rounded-2xl bg-white border border-ink/10 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13.5px] font-semibold text-ink">
              Leave a review for {propertyTitle}
            </span>
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className={`px-2 py-1 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                    star <= rating
                      ? 'bg-amber-400/25 text-amber-800'
                      : 'bg-paper text-ink-400 hover:text-ink'
                  }`}
                  aria-label={`${star} star${star === 1 ? '' : 's'}`}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your experience inspecting this property (accuracy of photos, owner responsiveness, neighborhood, power/water)..."
            className="w-full rounded-xl border border-ink/15 bg-paper px-4 py-3 text-[14px] text-ink placeholder:text-ink-400 focus:border-ink focus:outline-none"
          />

          <div className="flex items-center justify-between gap-3">
            {submitted ? (
              <span className="text-xs font-semibold text-forest-800">
                ✓ Your review has been published.
              </span>
            ) : (
              <span className="text-xs text-ink-600">
                Posting as <strong>{user.firstName} {user.lastName}</strong>
              </span>
            )}
            <button
              type="submit"
              className="rounded-full bg-ink px-5 py-2.5 text-[13px] font-semibold text-white hover:bg-forest-900 transition-colors cursor-pointer"
            >
              Submit Review →
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl bg-paper-100/70 border border-ink/10 p-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13.5px] text-ink-700">
            Have you viewed this home? Sign in to leave a verified review.
          </p>
          <Link
            href={`/login?redirect=/properties/${propertySlug}`}
            className="rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-white hover:bg-forest-900"
          >
            Sign in to review →
          </Link>
        </div>
      )}

      {reviews.length === 0 ? (
        <p className="text-[14px] text-ink-600">
          No reviews yet. Be the first verified seeker to review this property after your free viewing.
        </p>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="border-b border-ink/10 pb-4 last:border-b-0 space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-[14px] font-semibold text-ink">{rev.reviewerName}</p>
                <span className="text-xs font-mono font-semibold text-amber-700">
                  {'★'.repeat(rev.rating)}
                  {'☆'.repeat(5 - rev.rating)}
                </span>
              </div>
              <p className="text-[14px] text-ink-700 leading-relaxed">{rev.comment}</p>
              <p className="text-[11.5px] text-ink-500">
                {new Date(rev.createdAt).toLocaleDateString('en-NG', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
