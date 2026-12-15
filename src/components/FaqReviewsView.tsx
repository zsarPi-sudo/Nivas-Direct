import React, { useMemo, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronUp, Mail, MessageSquarePlus, Search, Star } from 'lucide-react';
import type {
  AdvertiserAd,
  AppLanguage,
  FaqItem,
  FeedbackReview,
  PremisesType,
} from '../types/domain';
import { t } from '../utils/i18n';
import { validateFeedbackReview } from '../utils/platformLogic';
import { SponsoredAdSlot } from './SponsoredAdSlot';

interface FaqReviewsViewProps {
  language: AppLanguage;
  faqs: FaqItem[];
  reviews: FeedbackReview[];
  defaultAuthorName: string;
  defaultAuthorEmail?: string;
  ads?: AdvertiserAd[];
  onOpenBusinessContact?: () => void;
  onAddReview: (review: Omit<FeedbackReview, 'id' | 'authorId' | 'createdAt'>) => void;
}

const FAQ_CATEGORIES: ('All' | FaqItem['category'])[] = [
  'All',
  'Zero-Broker & Safety',
  'Property & Schedules',
  'Deposits & Non-Escrow',
  'Admin Registration & NRI',
];

const PROPERTY_TYPES: PremisesType[] = [
  'Apartment',
  'Paying Guest (PG)',
  'Shared Co-Living',
  'Independent House',
  'Commercial Studio',
  'Commercial Office',
  'Retail Shop / Showroom',
  'Warehouse / Godown',
  'Coworking / Managed Desk',
  'Service Apartment',
  'Farmhouse / Agricultural',
];

export const FaqReviewsView: React.FC<FaqReviewsViewProps> = ({
  language,
  faqs,
  reviews,
  defaultAuthorName,
  defaultAuthorEmail = '',
  ads = [],
  onOpenBusinessContact,
  onAddReview,
}) => {
  const [faqCategory, setFaqCategory] = useState<'All' | FaqItem['category']>('All');
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string>(faqs[0]?.id ?? '');

  // Feedback & Review submission state
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [authorEmail, setAuthorEmail] = useState(defaultAuthorEmail);
  const [authorCapacity, setAuthorCapacity] =
    useState<FeedbackReview['authorCapacity']>('Tenant / PG Guest');
  const [city, setCity] = useState('Mumbai');
  const [propertyType, setPropertyType] = useState<PremisesType>('Apartment');
  const [rating, setRating] = useState(5);
  const [headline, setHeadline] = useState('');
  const [comment, setComment] = useState('');
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [reviewResult, setReviewResult] = useState<{
    referenceId: string;
    targetEmail: string;
    mailtoHref: string;
  } | null>(null);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    return faqs.filter((item) => {
      if (faqCategory !== 'All' && item.category !== faqCategory) return false;
      if (q && !`${item.question} ${item.answer}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [faqs, faqCategory, faqSearch]);

  const averageRating = useMemo(() => {
    if (reviews.length === 0) return '5.0';
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / reviews.length).toFixed(1);
  }, [reviews]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFeedbackReview({
      authorName,
      rating,
      headline,
      comment,
      propertyType,
    });
    if (!check.valid) {
      setReviewError(check.error || 'Please complete all review fields.');
      return;
    }

    setReviewError(null);
    setSubmitting(true);

    const payload = {
      authorName: authorName.trim(),
      authorEmail: authorEmail.trim(),
      authorCapacity,
      city: city.trim() || 'India',
      propertyType,
      rating,
      headline: headline.trim(),
      comment: comment.trim(),
    };

    try {
      const res = await fetch('/api/feedback/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      onAddReview({
        authorName: payload.authorName,
        authorCapacity: payload.authorCapacity,
        city: payload.city,
        propertyType: payload.propertyType,
        rating: payload.rating,
        headline: payload.headline,
        comment: payload.comment,
      });

      const fallbackSubject = encodeURIComponent(
        `[NivasDirect Feedback · ${payload.rating}★] ${payload.headline} (${payload.city})`
      );
      const fallbackBody = encodeURIComponent(
        `From: ${payload.authorName}\nCity: ${payload.city}\nProperty: ${payload.propertyType}\n\n${payload.comment}`
      );

      setReviewResult({
        referenceId: data?.referenceId || `NVF-${Date.now().toString(36).toUpperCase()}`,
        targetEmail: data?.targetEmail || 'zsarfreelance@gmail.com',
        mailtoHref:
          data?.mailtoHref ||
          `mailto:zsarfreelance@gmail.com?subject=${fallbackSubject}&body=${fallbackBody}`,
      });
      setHeadline('');
      setComment('');
    } catch {
      onAddReview({
        authorName: payload.authorName,
        authorCapacity: payload.authorCapacity,
        city: payload.city,
        propertyType: payload.propertyType,
        rating: payload.rating,
        headline: payload.headline,
        comment: payload.comment,
      });
      setReviewResult({
        referenceId: `NVF-${Date.now().toString(36).toUpperCase()}`,
        targetEmail: 'zsarfreelance@gmail.com',
        mailtoHref: `mailto:zsarfreelance@gmail.com?subject=${encodeURIComponent(
          `[NivasDirect Feedback] ${payload.headline}`
        )}`,
      });
      setHeadline('');
      setComment('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-12">
      {/* Header & FAQ Section */}
      <div>
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-semibold text-blue-900">
            Knowledge Base &amp; Client Trust
          </p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
            {t(language, 'faqHeading')}
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
            Clear answers on zero-broker housing and commercial rentals across India, formal property
            schedules, non-escrow security deposit tracking, NRI compliance, and Admin-staff approval
            controls.
          </p>

          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-2">
              {FAQ_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setFaqCategory(cat)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    faqCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                aria-label="Search FAQs"
                value={faqSearch}
                onChange={(e) => setFaqSearch(e.target.value)}
                placeholder="Search questions..."
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="mt-6 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
          {filteredFaqs.length === 0 ? (
            <p className="p-6 text-sm text-slate-600">No FAQ entries match your search query.</p>
          ) : (
            filteredFaqs.map((item) => {
              const isOpen = openFaqId === item.id;
              return (
                <div key={item.id} className="p-5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaqId(isOpen ? '' : item.id)}
                    className="flex w-full items-start justify-between gap-4 text-left cursor-pointer"
                  >
                    <div>
                      <p className="text-[11px] font-semibold text-blue-900">{item.category}</p>
                      <h2 className="mt-0.5 text-sm font-bold text-slate-900">{item.question}</h2>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="mt-1 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="mt-1 h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    )}
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-slate-600">{item.answer}</p>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Reviews & Feedback Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 border-t border-slate-200 pt-10">
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900">
                {t(language, 'reviewsHeading')}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Direct feedback from domestic owners, NRI landlords, tenants, and paralegal delegation clients.
              </p>
            </div>
            <div className="text-right">
              <span className="font-mono text-xl font-bold tabular-nums text-slate-900">
                {averageRating} / 5.0
              </span>
              <p className="text-[11px] text-slate-500">{reviews.length} published reviews</p>
            </div>
          </div>

          <div data-testid="reviews-feed" className="space-y-4">
            {reviews.map((rev) => (
              <article
                key={rev.id}
                className="rounded-xl border border-slate-200 bg-white p-5 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-amber-500" aria-label={`${rev.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((starIdx) => (
                      <Star
                        key={starIdx}
                        className={`h-3.5 w-3.5 ${
                          starIdx <= rev.rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                        }`}
                        aria-hidden="true"
                      />
                    ))}
                  </div>
                  <span className="font-mono text-[11px] text-slate-500">
                    {rev.createdAt.slice(0, 10)}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900">{rev.headline}</h3>
                <p className="text-xs leading-relaxed text-slate-700">{rev.comment}</p>
                <p className="pt-1 text-[11px] text-slate-500">
                  <strong className="text-slate-800">{rev.authorName}</strong> · {rev.authorCapacity} ·{' '}
                  {rev.propertyType} · {rev.city}
                </p>
              </article>
            ))}
          </div>
        </div>

        {/* Submit Feedback / Review Form (posts to zsarfreelance@gmail.com) */}
        <div className="lg:col-span-5">
          <form
            onSubmit={handleSubmitReview}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div>
              <div className="flex items-center gap-2">
                <MessageSquarePlus className="h-4 w-4 text-blue-900" aria-hidden="true" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Submit Feedback &amp; Publish Review
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Feedback is published on this page and dispatched to{' '}
                <span className="font-mono font-semibold text-blue-900">zsarfreelance@gmail.com</span>.
              </p>
            </div>

            {reviewResult && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-950 space-y-2">
                <div className="flex items-start gap-2 font-medium">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>
                    Published to Client Reviews &amp; dispatched to{' '}
                    <strong className="font-mono">{reviewResult.targetEmail}</strong> (Ref:{' '}
                    <strong className="font-mono">{reviewResult.referenceId}</strong>).
                  </span>
                </div>
                <a
                  href={reviewResult.mailtoHref}
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-900 underline"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  Send direct copy via your email client
                </a>
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="rev-name" className="block text-xs font-medium text-slate-700">
                  Your Name
                </label>
                <input
                  id="rev-name"
                  type="text"
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="rev-email" className="block text-xs font-medium text-slate-700">
                  Your Email (Optional)
                </label>
                <input
                  id="rev-email"
                  type="email"
                  value={authorEmail}
                  onChange={(e) => setAuthorEmail(e.target.value)}
                  placeholder="you@example.in"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="rev-cap" className="block text-xs font-medium text-slate-700">
                  Role / Capacity
                </label>
                <select
                  id="rev-cap"
                  value={authorCapacity}
                  onChange={(e) =>
                    setAuthorCapacity(e.target.value as FeedbackReview['authorCapacity'])
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Tenant / PG Guest">Tenant / PG Guest</option>
                  <option value="Property Owner">Property Owner</option>
                  <option value="NRI Landlord">NRI Landlord</option>
                  <option value="Admin Client">Admin Delegation Client</option>
                </select>
              </div>
              <div>
                <label htmlFor="rev-city" className="block text-xs font-medium text-slate-700">
                  City
                </label>
                <input
                  id="rev-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="rev-prop" className="block text-xs font-medium text-slate-700">
                  Property Type
                </label>
                <select
                  id="rev-prop"
                  value={propertyType}
                  onChange={(e) => setPropertyType(e.target.value as PremisesType)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {PROPERTY_TYPES.map((pt) => (
                    <option key={pt} value={pt}>
                      {pt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700">Rating</span>
              <div className="mt-1 flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    aria-label={`Rate ${star} stars`}
                    onClick={() => setRating(star)}
                    className="rounded-md p-1 hover:bg-slate-100 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 ${
                        star <= rating ? 'fill-amber-500 text-amber-500' : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="rev-headline" className="block text-xs font-medium text-slate-700">
                Review Headline
              </label>
              <input
                id="rev-headline"
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Fast Bandra SRO registration without brokerage"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div>
              <label htmlFor="rev-comment" className="block text-xs font-medium text-slate-700">
                Detailed Feedback
              </label>
              <textarea
                id="rev-comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with property schedules, deposit tracking, or our Paralegal team..."
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
              />
            </div>

            {reviewError && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                {reviewError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Sending to zsarfreelance@gmail.com...' : 'Submit Feedback & Publish Review'}
            </button>
          </form>
        </div>
      </div>

      <SponsoredAdSlot
        ads={ads}
        placement="faq_reviews"
        onOpenBusinessContact={onOpenBusinessContact}
      />
    </section>
  );
};
