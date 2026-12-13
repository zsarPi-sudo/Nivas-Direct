import React, { useState } from 'react';
import {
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
import type { AcceptanceChecklistState, AppLanguage, UserRole } from '../types/domain';
import { t } from '../utils/i18n';
import { validateAcceptanceChecklist } from '../utils/platformLogic';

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
}

export const DelegationContactView: React.FC<DelegationContactViewProps> = ({
  language,
  checklist,
  onUpdateChecklist,
  onSubmitAdminDelegationTicket,
}) => {
  const [clientRole, setClientRole] = useState<'Owner' | 'Buyer' | 'Tenant / PG Guest'>('Owner');
  const [operationType, setOperationType] = useState('Physical Leave & License Registration');
  const [city, setCity] = useState('Mumbai');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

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
        `Please accept all 5 Admin Delegation, Terms, Privacy & Data Retention disclaimers (${check.missingCount} remaining).`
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

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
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
          WhatsApp chat, or log a tracked delegation ticket below.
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
              Technical support, role security verification, NRI multi-device access, and custom
              housing society integration requests ·{' '}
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
              <p className="text-xs font-bold text-slate-900">
                Strict Acceptance Checklist (5/5 Required)
              </p>
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={checklist.noBrokerConfirmation}
                  onChange={(e) =>
                    onUpdateChecklist({ ...checklist, noBrokerConfirmation: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>Direct owner/tenant/buyer interaction only (zero broker involvement).</span>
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
                <span>Platform does not handle money or escrow; all payments occur directly.</span>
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
                <span>Admin facilitates physical documentation &amp; handover with no adverse claims.</span>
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
                <span>Agreed to Indian statutory registration, Police KYC, &amp; NRI TDS mandates.</span>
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
                  Strictly accepted Terms &amp; Conditions, Privacy Policy, and Indian User Data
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
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-900 px-5 py-3 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Log In-App Delegation Ticket
              </button>
              <a
                href={mailtoHref}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-900 hover:bg-slate-50"
              >
                <Mail className="h-4 w-4 text-blue-900" aria-hidden="true" />
                Compose in Email Client
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-emerald-700 bg-emerald-700 px-4 py-3 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                WhatsApp Direct
              </a>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
};
