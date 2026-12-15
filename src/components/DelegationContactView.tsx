import React, { useState } from 'react';
import {
  Briefcase,
  Building2,
  CheckCircle2,
  FileCheck2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Scale,
  Send,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import type {
  AcceptanceChecklistState,
  AppLanguage,
  BusinessPartnerCategory,
  UserRole,
} from '../types/domain';
import { t } from '../utils/i18n';
import {
  canProceedWithChecklist,
  validateAcceptanceChecklist,
  validateBusinessInquiryInput,
} from '../utils/platformLogic';

interface DelegationContactViewProps {
  language: AppLanguage;
  activeRole: UserRole;
  checklist: AcceptanceChecklistState;
  onUpdateChecklist: (next: AcceptanceChecklistState) => void;
  onSubmitAdminDelegationTicket: (payload: {
    clientRole: 'Owner' | 'Buyer' | 'Tenant / PG Guest';
    operationType: string;
    city: string;
    notes: string;
  }) => void;
  onSubmitBusinessInquiry?: (payload: {
    contactName: string;
    companyName: string;
    email: string;
    phone: string;
    category: BusinessPartnerCategory;
    targetSection: string;
    budgetOrPortfolioNote: string;
    message: string;
  }) => Promise<{ mailtoHref: string; targetEmail: string; inquiryId: string } | void>;
}

const BUSINESS_CATEGORIES: BusinessPartnerCategory[] = [
  'Sponsor / Brand Partner',
  'Advertiser / Ad Agency',
  'Cross-Promotion Firm',
  'Real Estate / Legal Agency',
  'Property Manager / Portfolio Operator',
];

export const DelegationContactView: React.FC<DelegationContactViewProps> = ({
  language,
  checklist,
  onUpdateChecklist,
  onSubmitAdminDelegationTicket,
  onSubmitBusinessInquiry,
}) => {
  const [clientRole, setClientRole] = useState<'Owner' | 'Buyer' | 'Tenant / PG Guest'>('Owner');
  const [operationType, setOperationType] = useState('Physical Leave & License Registration');
  const [city, setCity] = useState('Mumbai');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  // Contact for Business form state
  const [bizContactName, setBizContactName] = useState('');
  const [bizCompanyName, setBizCompanyName] = useState('');
  const [bizEmail, setBizEmail] = useState('');
  const [bizPhone, setBizPhone] = useState('');
  const [bizCategory, setBizCategory] =
    useState<BusinessPartnerCategory>('Sponsor / Brand Partner');
  const [bizPlacement, setBizPlacement] = useState('Browse Hero & Banner');
  const [bizBudget, setBizBudget] = useState('');
  const [bizMessage, setBizMessage] = useState('');
  const [bizChecklistNoBroker, setBizChecklistNoBroker] = useState(false);
  const [bizChecklistTerms, setBizChecklistTerms] = useState(false);
  const [bizSubmitting, setBizSubmitting] = useState(false);
  const [bizError, setBizError] = useState<string | null>(null);
  const [bizSuccess, setBizSuccess] = useState<{
    inquiryId: string;
    mailtoHref: string;
    targetEmail: string;
  } | null>(null);

  const delegationChecklistGate = canProceedWithChecklist([
    checklist.noBrokerConfirmation,
    checklist.noEscrowAcknowledgement,
    checklist.adminDelegationScope,
    checklist.indianLawCompliance,
    Boolean(checklist.termsPrivacyRetentionAccepted),
  ]);

  const businessChecklistGate = canProceedWithChecklist([
    bizChecklistNoBroker,
    bizChecklistTerms,
  ]);

  const emailSubject = encodeURIComponent(
    `[NivasDirect ${clientRole}] ${operationType} (${city || 'India'})`
  );
  const emailBody = encodeURIComponent(
    `Hello Sarfaraz Qureshi (NivasDirect Admin & Paralegal Desk),\n\nClient Capacity: ${clientRole}\nDelegated Operation: ${operationType}\nJurisdiction City: ${city}\n\nProperty Code / Schedule & Instructions:\n${notes.trim() || '(Please describe your property address, property code, and required document handover)'}\n\nConfirmed: Zero-Broker & Non-Escrow Platform Terms.`
  );
  const mailtoHref = `mailto:zsarfreelance@gmail.com?subject=${emailSubject}&body=${emailBody}`;

  const whatsappText = encodeURIComponent(
    `Hello Sarfaraz, I am contacting NivasDirect (${clientRole}) regarding ${operationType} in ${city}.${notes.trim() ? ` Details: ${notes.trim()}` : ''}`
  );
  const whatsappHref = `https://wa.me/918108470961?text=${whatsappText}`;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAcceptanceChecklist(checklist);
    if (!check.acceptedAll) {
      setError(
        `Read and check all 5 Admin Delegation, Terms, Privacy & Data Retention items before proceeding (${check.missingCount} remaining).`
      );
      return;
    }
    if (notes.trim().length < 10) {
      setError('Please describe the property and physical documentation needed (at least 10 characters).');
      return;
    }
    setError(null);
    onSubmitAdminDelegationTicket({
      clientRole,
      operationType,
      city,
      notes: notes.trim(),
    });
    setSubmittedRef(`ADM-${Date.now().toString(36).toUpperCase()}`);
    setNotes('');
  };

  const handleBusinessSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessChecklistGate.ready) {
      setBizError(
        `Read and check both Business & Anti-Broker declarations before submitting (${businessChecklistGate.remainingCount} remaining).`
      );
      return;
    }
    const validation = validateBusinessInquiryInput({
      contactName: bizContactName,
      companyName: bizCompanyName,
      email: bizEmail,
      phone: bizPhone,
      category: bizCategory,
      targetSection: bizPlacement,
      message: bizMessage,
    });
    if (!validation.valid) {
      setBizError(validation.error || 'Verify all business inquiry fields.');
      return;
    }

    setBizError(null);
    setBizSubmitting(true);
    try {
      const payload = {
        contactName: bizContactName.trim(),
        companyName: bizCompanyName.trim(),
        email: bizEmail.trim(),
        phone: bizPhone.trim(),
        category: bizCategory,
        targetSection: bizPlacement,
        budgetOrPortfolioNote: bizBudget.trim(),
        message: bizMessage.trim(),
      };
      const result = onSubmitBusinessInquiry
        ? await onSubmitBusinessInquiry(payload)
        : undefined;

      const fallbackSubject = encodeURIComponent(
        `[NivasDirect Business · ${payload.category}] ${payload.companyName}`
      );
      const fallbackBody = encodeURIComponent(
        `From: ${payload.contactName} (${payload.companyName})\nEmail: ${payload.email}\nPhone: ${payload.phone}\nPlacement/Scope: ${payload.targetSection}\n\n${payload.message}`
      );

      setBizSuccess({
        inquiryId: result?.inquiryId || `BIZ-${Date.now().toString(36).toUpperCase()}`,
        targetEmail: result?.targetEmail || 'zsarfreelance@gmail.com',
        mailtoHref:
          result?.mailtoHref ||
          `mailto:zsarfreelance@gmail.com?subject=${fallbackSubject}&body=${fallbackBody}`,
      });
      setBizMessage('');
      setBizBudget('');
    } catch {
      setBizError('Unable to submit inquiry right now. Please try again or email zsarfreelance@gmail.com.');
    } finally {
      setBizSubmitting(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-10">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-blue-900">
          Direct Client-to-Admin &amp; Legal Execution Desk
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
          {t(language, 'teamHeading')}
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          Reach our platform developer, authorized Admin Desk, and paralegal registration team
          directly—with zero brokerage intermediaries. Connect via your email client, direct
          WhatsApp chat, log a tracked delegation ticket, or submit a{' '}
          <a href="#contact-for-business" className="font-semibold text-blue-900 underline">
            Business / Sponsorship Inquiry
          </a>{' '}
          below.
        </p>
      </div>

      {/* Primary Contact & Office Directory Card */}
      <div className="rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-900">
              Principal Contact · Developer, Platform Admin &amp; Paralegal Head
            </p>
            <h2 className="font-display text-2xl font-bold text-slate-900">Sarfaraz Qureshi</h2>
            <p className="text-xs text-slate-600">
              Oversees platform engineering, Leave &amp; License physical execution, NRI POA filings,
              and Bandra Court / Sub-Registrar paralegal coordination.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:max-w-4xl">
            <a
              href={mailtoHref}
              data-testid="team-mailto-link"
              className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 p-3.5 text-xs hover:border-blue-900 transition-colors"
            >
              <Mail className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">Open Email Client</p>
                <p className="mt-0.5 font-mono text-blue-950 truncate">
                  zsarfreelance@gmail.com
                </p>
              </div>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="team-whatsapp-link"
              className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs hover:border-emerald-700 transition-colors"
            >
              <MessageCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900">Chat on WhatsApp</p>
                <p className="mt-0.5 font-mono text-emerald-900">+91 8108470961</p>
              </div>
            </a>

            <a
              href="tel:+918108470961"
              className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs hover:border-blue-900 transition-colors"
            >
              <Phone className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900">Call Direct Phone</p>
                <p className="mt-0.5 font-mono text-slate-700">+91 8108470961</p>
              </div>
            </a>

            <div className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
              <div>
                <p className="font-semibold text-slate-900">Legal &amp; Admin Office</p>
                <p className="mt-0.5 leading-relaxed text-slate-700">
                  Office near Bandra JMFC, Anant Kanekar Marg, Bandra East, Mumbai - 400051
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated 3-Desk Operational Breakdown */}
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-200 pt-5 md:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Terminal className="h-4 w-4 text-blue-900" aria-hidden="true" />
              Platform Developer Desk
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Technical support, role security verification, NRI multi-device access, and advertiser
              / business sponsorship management ·{' '}
              <a href="mailto:zsarfreelance@gmail.com" className="font-mono text-blue-900 underline">
                zsarfreelance@gmail.com
              </a>
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Building2 className="h-4 w-4 text-blue-900" aria-hidden="true" />
              Admin &amp; SRO Registration Desk
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Biometric Aadhaar e-Registration, GRAS e-Challan stamp duty calculation, Admin staff
              confirmation, and anti-broker enforcement ·{' '}
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-emerald-800 underline"
              >
                WhatsApp +91 8108470961
              </a>
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-4">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Scale className="h-4 w-4 text-blue-900" aria-hidden="true" />
              Paralegal &amp; Bandra East Chamber
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
              Drafting Leave &amp; License schedules, BNS Sec. 223 police verification, revocation
              notices, and deposit refund deeds · Bandra East, Mumbai - 400051
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: How Delegation Works */}
        <div className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Physical Execution Scope
            </h2>
            <div className="space-y-3 text-xs leading-relaxed text-slate-700">
              <div className="flex items-start gap-2.5">
                <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
                <div>
                  <strong className="text-slate-900">Leave &amp; License / Commercial Leases:</strong>{' '}
                  Drafting with verified Property Schedules, stamp duty assessment, biometric Aadhaar
                  e-Registration, and physical delivery to both parties.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
                <div>
                  <strong className="text-slate-900">Mandatory Tenant Police Verification:</strong>{' '}
                  Filing KYC with local Commissionerate portals under Section 223 BNS and archiving
                  acknowledgement receipts in your Vault.
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <FileCheck2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-900" aria-hidden="true" />
                <div>
                  <strong className="text-slate-900">Consents, NOCs, Deposits &amp; Terminations:</strong>{' '}
                  Preparing premises improvement consents, society NOCs, security deposit settlement
                  deeds, and registered revocation or termination instruments.
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-xs leading-relaxed text-slate-700">
            <strong className="text-slate-900">Non-Escrow Boundary:</strong> NivasDirect never
            receives or holds rent, deposits, or purchase consideration. All financial settlements
            occur directly between owner/buyer and tenant, tracked optionally via the Workspace
            payment and deposit ledgers.
          </div>
        </div>

        {/* Right: Direct Admin Contact / Delegation Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <h2 className="font-display text-xl font-bold text-slate-900">
              Send Direct Delegation Request to Admin &amp; Paralegal Desk
            </h2>

            {submittedRef && (
              <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-xs font-medium text-emerald-900">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                <span>
                  Delegation ticket <strong className="font-mono">{submittedRef}</strong> routed to
                  Sarfaraz Qureshi&apos;s Admin Desk and logged in your Workspace Alerts.
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label htmlFor="del-client-role" className="block text-xs font-medium text-slate-700">
                  Client Capacity
                </label>
                <select
                  id="del-client-role"
                  value={clientRole}
                  onChange={(e) => setClientRole(e.target.value as typeof clientRole)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Owner">Owner / NRI Landlord</option>
                  <option value="Tenant / PG Guest">Tenant / PG Guest</option>
                  <option value="Buyer">Buyer (Direct)</option>
                </select>
              </div>
              <div>
                <label htmlFor="del-op-type" className="block text-xs font-medium text-slate-700">
                  Delegated Operation
                </label>
                <select
                  id="del-op-type"
                  value={operationType}
                  onChange={(e) => setOperationType(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Physical Leave & License Registration">
                    Physical Leave &amp; License Registration
                  </option>
                  <option value="Commercial Lease & Stamp Duty Filing">
                    Commercial Lease &amp; Stamp Duty Filing
                  </option>
                  <option value="Tenant Police Verification Filing">
                    Tenant Police Verification Filing
                  </option>
                  <option value="Deposit Refund & Move-Out Deed">
                    Deposit Refund &amp; Move-Out Deed
                  </option>
                  <option value="Termination & Revocation Deed">
                    Termination &amp; Revocation Deed
                  </option>
                  <option value="Society NOC / Consent Letter">
                    Society NOC / Consent Letter
                  </option>
                  <option value="NRI Power of Attorney & Form 197">
                    NRI Power of Attorney &amp; Form 197
                  </option>
                </select>
              </div>
              <div>
                <label htmlFor="del-city" className="block text-xs font-medium text-slate-700">
                  Jurisdiction City
                </label>
                <input
                  id="del-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="del-notes" className="block text-xs font-medium text-slate-700">
                Property Code / Schedule, Counterparty Name &amp; Instructions
              </label>
              <textarea
                id="del-notes"
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Provide property code (e.g. MUM-WRL-101), address, agreed rent/tenure, or physical document handover instructions..."
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
              />
            </div>

            {/* Strict 5-Item Acceptance Checklist */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">
                  Strict Acceptance List (Read &amp; Check All 5 Items)
                </p>
                <span className="font-mono text-[11px] font-semibold text-blue-900">
                  {5 - delegationChecklistGate.remainingCount}/5 checked
                </span>
              </div>
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.noBrokerConfirmation}
                  onChange={(e) =>
                    onUpdateChecklist({ ...checklist, noBrokerConfirmation: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>1. Direct owner/tenant/buyer interaction only (zero broker involvement).</span>
              </label>
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.noEscrowAcknowledgement}
                  onChange={(e) =>
                    onUpdateChecklist({ ...checklist, noEscrowAcknowledgement: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>2. Platform does not handle money or escrow; all payments occur directly.</span>
              </label>
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.adminDelegationScope}
                  onChange={(e) =>
                    onUpdateChecklist({ ...checklist, adminDelegationScope: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>3. Admin facilitates physical documentation &amp; handover with no adverse claims.</span>
              </label>
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.indianLawCompliance}
                  onChange={(e) =>
                    onUpdateChecklist({ ...checklist, indianLawCompliance: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>4. Agreed to Indian statutory registration, Police KYC, &amp; NRI TDS mandates.</span>
              </label>
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(checklist.termsPrivacyRetentionAccepted)}
                  onChange={(e) =>
                    onUpdateChecklist({
                      ...checklist,
                      termsPrivacyRetentionAccepted: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  5. Strictly accepted Terms &amp; Conditions, Privacy Policy, and Indian User Data
                  Retention Policy (DPDP Act, 2023 &amp; IT Act).
                </span>
              </label>
            </div>

            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                {error}
              </div>
            )}

            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="submit"
                disabled={!delegationChecklistGate.ready}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-900 px-5 py-3 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {delegationChecklistGate.ready
                  ? 'Log In-App Delegation Ticket'
                  : `Check All 5 List Items First (${delegationChecklistGate.remainingCount} left)`}
              </button>
              <a
                href={delegationChecklistGate.ready ? mailtoHref : '#contact-for-business'}
                onClick={(e) => {
                  if (!delegationChecklistGate.ready) {
                    e.preventDefault();
                    setError(
                      `Read and check all 5 list items above before emailing delegation instructions (${delegationChecklistGate.remainingCount} left).`
                    );
                  }
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-xs font-semibold ${
                  delegationChecklistGate.ready
                    ? 'border-slate-300 bg-white text-slate-900 hover:bg-slate-50'
                    : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <Mail className="h-4 w-4 text-blue-900" aria-hidden="true" />
                Compose in Email Client
              </a>
              <a
                href={delegationChecklistGate.ready ? whatsappHref : '#contact-for-business'}
                target={delegationChecklistGate.ready ? '_blank' : undefined}
                rel={delegationChecklistGate.ready ? 'noopener noreferrer' : undefined}
                onClick={(e) => {
                  if (!delegationChecklistGate.ready) {
                    e.preventDefault();
                    setError(
                      `Read and check all 5 list items above before launching WhatsApp delegation (${delegationChecklistGate.remainingCount} left).`
                    );
                  }
                }}
                className={`inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-xs font-semibold ${
                  delegationChecklistGate.ready
                    ? 'border-emerald-700 bg-emerald-700 text-white hover:bg-emerald-800'
                    : 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp Direct
              </a>
            </div>
          </form>
        </div>
      </div>

      {/* CONTACT FOR BUSINESS: Sponsors, Advertisers, Cross-Promotion Firms, Agencies & Property Managers */}
      <div
        id="contact-for-business"
        data-testid="contact-for-business-section"
        className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-center">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-blue-900">
              <Briefcase className="h-3.5 w-3.5" aria-hidden="true" />
              Contact for Business &amp; Revenue Partnerships
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-slate-900">
              Sponsors, Advertisers, Cross-Promotion Firms &amp; Property Managers
            </h2>
            <p className="mt-1 max-w-3xl text-xs leading-relaxed text-slate-600">
              Partner directly with developer &amp; principal admin{' '}
              <strong className="text-slate-900">Sarfaraz Qureshi</strong> to run curated ad links
              on NivasDirect, propose B2B cross-promotion, sponsor regional compliance tools, or
              onboard verified multi-unit institutional rental portfolios.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0 text-xs">
            <a
              href="mailto:zsarfreelance@gmail.com?subject=%5BNivasDirect%20Business%5D%20Sponsorship%20%2F%20Ad%20Partnership"
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-2 font-semibold text-blue-900 hover:bg-blue-100"
            >
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              Email Business Desk
            </a>
            <a
              href="https://wa.me/918108470961?text=Hello%20Sarfaraz%2C%20I%20would%20like%20to%20discuss%20a%20Business%20%2F%20Advertising%20partnership%20on%20NivasDirect."
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2 font-semibold text-emerald-900 hover:bg-emerald-100"
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              WhatsApp +91 8108470961
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4 text-xs">
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-3.5">
            <p className="font-bold text-slate-900">1. Sponsors &amp; Advertisers</p>
            <p className="mt-1 text-slate-600">
              Direct sponsored cards across Browse, Stamp Duty Calculator, FAQ, Support &amp; Workspace.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-3.5">
            <p className="font-bold text-slate-900">2. Cross-Promotion Firms</p>
            <p className="mt-1 text-slate-600">
              Co-marketing for relocation packers, home broadband, furniture rental &amp; fintech insurance.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-3.5">
            <p className="font-bold text-slate-900">3. Legal &amp; Media Agencies</p>
            <p className="mt-1 text-slate-600">
              Compliance campaign placements, e-Stamp partnerships &amp; city micro-site campaigns.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-3.5">
            <p className="font-bold text-slate-900">4. Property Managers</p>
            <p className="mt-1 text-slate-600">
              Bulk Leave &amp; License drafting, PG hostel compliance &amp; direct portfolio onboarding (zero brokerage).
            </p>
          </div>
        </div>

        <form onSubmit={handleBusinessSubmit} className="space-y-4">
          {bizSuccess && (
            <div
              data-testid="business-inquiry-success"
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-950 space-y-1.5"
            >
              <div className="flex items-center gap-2 font-bold">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                Business Inquiry Recorded ({bizSuccess.inquiryId})
              </div>
              <p>
                Your partnership proposal has been routed to{' '}
                <strong className="font-mono">{bizSuccess.targetEmail}</strong> and queued in the
                Platform Admin Business Inbox.{' '}
                <a href={bizSuccess.mailtoHref} className="font-semibold text-blue-900 underline">
                  Also send via your email client
                </a>
                .
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="biz-name" className="block text-xs font-medium text-slate-700">
                Your Full Name
              </label>
              <input
                id="biz-name"
                type="text"
                value={bizContactName}
                onChange={(e) => setBizContactName(e.target.value)}
                placeholder="e.g. Rohan Mehta"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="biz-company" className="block text-xs font-medium text-slate-700">
                Company / Agency / Brand Name
              </label>
              <input
                id="biz-company"
                type="text"
                value={bizCompanyName}
                onChange={(e) => setBizCompanyName(e.target.value)}
                placeholder="e.g. SafeMove Relocations Pvt Ltd"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="biz-category" className="block text-xs font-medium text-slate-700">
                Partner Category
              </label>
              <select
                id="biz-category"
                value={bizCategory}
                onChange={(e) => setBizCategory(e.target.value as BusinessPartnerCategory)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="biz-email" className="block text-xs font-medium text-slate-700">
                Business Email
              </label>
              <input
                id="biz-email"
                type="email"
                value={bizEmail}
                onChange={(e) => setBizEmail(e.target.value)}
                placeholder="partnerships@company.in"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="biz-phone" className="block text-xs font-medium text-slate-700">
                Phone / WhatsApp Number
              </label>
              <input
                id="biz-phone"
                type="tel"
                value={bizPhone}
                onChange={(e) => setBizPhone(e.target.value)}
                placeholder="+91 98200 11223"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="biz-placement" className="block text-xs font-medium text-slate-700">
                Target Ad Placement / Portfolio Scope
              </label>
              <select
                id="biz-placement"
                value={bizPlacement}
                onChange={(e) => setBizPlacement(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Browse Hero & Banner">Browse Banner Slot</option>
                <option value="Legal & Stamp Duty Calculator">Stamp Duty &amp; Legal Hub Slot</option>
                <option value="FAQ & Reviews Section">FAQ &amp; Reviews Slot</option>
                <option value="Support Developer Mission">Support Mission Slot</option>
                <option value="Workspace Footer Slot">Authenticated Workspace Slot</option>
                <option value="Multi-Slot Cross Promotion">Multi-Slot Cross Promotion</option>
                <option value="Managed Property Portfolio">Managed Property Portfolio (Zero-Broker)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="biz-budget" className="block text-xs font-medium text-slate-700">
                Campaign Budget or Portfolio Size (Optional)
              </label>
              <input
                id="biz-budget"
                type="text"
                value={bizBudget}
                onChange={(e) => setBizBudget(e.target.value)}
                placeholder="e.g. ₹25,000/mo or 18 managed units"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="biz-message" className="block text-xs font-medium text-slate-700">
                Campaign Brief, Advertiser URL, or Partnership Details
              </label>
              <textarea
                id="biz-message"
                rows={3}
                value={bizMessage}
                onChange={(e) => setBizMessage(e.target.value)}
                placeholder="Share your destination landing page, campaign goals, cross-promotion offer, or managed property schedule details..."
                className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <p className="text-xs font-bold text-slate-900">
              Business &amp; Advertising Compliance List ({2 - businessChecklistGate.remainingCount}/2 checked)
            </p>
            <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={bizChecklistNoBroker}
                onChange={(e) => setBizChecklistNoBroker(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
              />
              <span>
                1. We confirm this inquiry does not involve residential/commercial brokerage pooling,
                hidden commissions, or deceptive property listings.
              </span>
            </label>
            <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={bizChecklistTerms}
                onChange={(e) => setBizChecklistTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
              />
              <span>
                2. We agree to editorial approval and placement standards set solely by Developer
                Sarfaraz Qureshi (zsarfreelance@gmail.com) under Indian law.
              </span>
            </label>
          </div>

          {bizError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
              {bizError}
            </div>
          )}

          <button
            type="submit"
            disabled={bizSubmitting || !businessChecklistGate.ready}
            data-testid="submit-business-inquiry-btn"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-6 py-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            {bizSubmitting
              ? 'Dispatching Business Inquiry...'
              : businessChecklistGate.ready
              ? 'Send Business / Sponsorship Inquiry'
              : `Check Both Declarations to Submit (${businessChecklistGate.remainingCount} left)`}
          </button>
        </form>
      </div>
    </section>
  );
};
