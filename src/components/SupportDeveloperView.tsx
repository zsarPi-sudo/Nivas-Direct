import React, { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  HeartHandshake,
  Mail,
  MapPin,
  MessageCircle,
  ShieldCheck,
} from 'lucide-react';
import type { AdvertiserAd, AppLanguage, UserRole } from '../types/domain';
import { t } from '../utils/i18n';
import { SponsoredAdSlot } from './SponsoredAdSlot';

export const RAZORPAY_SUPPORT_URL = 'https://razorpay.me/@zsar';
export const RAZORPAY_DISPLAY_HANDLE = 'razorpay.me/@zsar';

interface SupportDeveloperCardProps {
  roleContext?: UserRole | 'guest';
  onOpenTeamDesk?: () => void;
}

export const SupportDeveloperCard: React.FC<SupportDeveloperCardProps> = ({
  roleContext = 'guest',
  onOpenTeamDesk,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(RAZORPAY_SUPPORT_URL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  return (
    <div
      data-testid={`support-card-${roleContext}`}
      className="rounded-xl border border-blue-200 bg-blue-50/60 p-5"
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
            <HeartHandshake className="h-4 w-4 text-blue-900" aria-hidden="true" />
            Support the Developer &amp; Zero-Broker Mission
            {roleContext === 'owner'
              ? ' (Owner View)'
              : roleContext === 'tenant'
              ? ' (Tenant View)'
              : ''}
          </p>
          <p className="text-xs leading-relaxed text-slate-700">
            NivasDirect charges zero brokerage and holds zero escrow. Support ongoing platform
            maintenance, security audits, and free anti-broker tools created by{' '}
            <strong className="text-slate-900">Sarfaraz Qureshi</strong> via Razorpay:{' '}
            <span className="font-mono font-semibold text-blue-900">{RAZORPAY_DISPLAY_HANDLE}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={RAZORPAY_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
          >
            Support via Razorpay
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                Copy Link
              </>
            )}
          </button>
          {onOpenTeamDesk && (
            <button
              type="button"
              onClick={onOpenTeamDesk}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Contact Developer
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface SupportDeveloperViewProps {
  language: AppLanguage;
  ads?: AdvertiserAd[];
  onNavigateToDelegation: () => void;
  onNavigateToBrowse: () => void;
  onOpenBusinessContact?: () => void;
}

export const SupportDeveloperView: React.FC<SupportDeveloperViewProps> = ({
  language,
  ads = [],
  onNavigateToDelegation,
  onNavigateToBrowse,
  onOpenBusinessContact,
}) => {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-blue-900">
          Community-Supported · Independent Zero-Broker Infrastructure
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
          {t(language, 'supportHeading')}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          NivasDirect is built by Sarfaraz Qureshi to eliminate predatory real-estate brokerage and
          opaque pooling across India and NRI rentals. Voluntary contributions help sustain server
          hosting, automated statutory compliance updates, and free anti-broker tooling for Tenants
          and Owners alike.
        </p>
      </div>

      {/* Primary Razorpay Contribution Card */}
      <div className="rounded-xl border border-blue-200 bg-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="space-y-2 max-w-xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-blue-900">
              <HeartHandshake className="h-4 w-4" aria-hidden="true" />
              Official Developer Payment Link
            </div>
            <h2 className="font-display text-2xl font-bold text-slate-900">
              Contribute via Razorpay ({RAZORPAY_DISPLAY_HANDLE})
            </h2>
            <p className="text-sm leading-relaxed text-slate-700">
              Voluntary developer support goes directly to{' '}
              <strong className="text-slate-900">Sarfaraz Qureshi</strong> via Razorpay UPI / Card /
              NetBanking. It is strictly voluntary and is never tied to property escrow, security
              deposits, or rent transfers.
            </p>
          </div>

          <div className="flex flex-col gap-3 shrink-0">
            <a
              href={RAZORPAY_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-900 px-6 py-3.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
            >
              Open {RAZORPAY_DISPLAY_HANDLE}
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
            <span className="text-center font-mono text-xs text-slate-500">
              {RAZORPAY_SUPPORT_URL}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 md:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-4 space-y-1.5">
            <p className="text-xs font-bold text-slate-900">For Tenants &amp; PG Guests</p>
            <p className="text-xs leading-relaxed text-slate-600">
              Browse verified direct listings, save 1–2 months of brokerage, track non-escrow rent
              and deposit refunds cleanly, and calculate accurate state-wise stamp duty.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-4 space-y-1.5">
            <p className="text-xs font-bold text-slate-900">
              For Property Owners &amp; NRI Landlords
            </p>
            <p className="text-xs leading-relaxed text-slate-600">
              List residential, PG, and commercial assets with formal CTS/Survey schedules, enforce
              zero-broker pooling bans, and delegate biometric registration directly to Admin Desk.
            </p>
          </div>
        </div>
      </div>

      {/* Direct Developer & Legal Office Contact */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
          <ShieldCheck className="h-4 w-4 text-emerald-700" aria-hidden="true" />
          Direct Developer &amp; Paralegal Office Coordinates
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
          <a
            href="mailto:zsarfreelance@gmail.com?subject=NivasDirect%20Support%20%26%20Inquiry"
            className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4 hover:border-blue-900 transition-colors"
          >
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900">Email Developer / Admin</p>
              <p className="mt-0.5 font-mono text-slate-700">zsarfreelance@gmail.com</p>
            </div>
          </a>

          <a
            href="https://wa.me/918108470961?text=Hello%20Sarfaraz%2C%20I%20am%20reaching%20out%20from%20NivasDirect."
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-4 hover:border-emerald-700 transition-colors"
          >
            <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900">WhatsApp Direct Chat</p>
              <p className="mt-0.5 font-mono text-emerald-900">+91 8108470961</p>
            </div>
          </a>

          <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-4">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
            <div>
              <p className="font-semibold text-slate-900">Bandra East Office</p>
              <p className="mt-0.5 leading-relaxed text-slate-700">
                Office near Bandra JMFC, Anant Kanekar Marg, Bandra East, Mumbai - 400051
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="button"
            onClick={onNavigateToDelegation}
            className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
          >
            Open Team &amp; Delegation Desk
          </button>
          {onOpenBusinessContact && (
            <button
              type="button"
              onClick={onOpenBusinessContact}
              className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-900 hover:bg-blue-100 cursor-pointer"
            >
              Contact for Business &amp; Sponsorships
            </button>
          )}
          <button
            type="button"
            onClick={onNavigateToBrowse}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
          >
            Return to Properties
          </button>
        </div>
      </div>

      <SponsoredAdSlot
        ads={ads}
        placement="support_page"
        onOpenBusinessContact={onOpenBusinessContact}
      />
    </section>
  );
};
