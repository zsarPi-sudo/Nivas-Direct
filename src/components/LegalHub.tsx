import React, { useEffect, useState } from 'react';
import { BookOpen, Calculator, CheckCircle2, Database, Scale, ShieldAlert, ShieldCheck } from 'lucide-react';
import { FALLBACK_INDIAN_LAWS } from '../data/seedData';
import type {
  AcceptanceChecklistState,
  AdvertiserAd,
  AppLanguage,
  IndianLawItem,
} from '../types/domain';
import { validateAcceptanceChecklist } from '../utils/platformLogic';
import { SponsoredAdSlot } from './SponsoredAdSlot';
import { StampDutyCalculator } from './StampDutyCalculator';

export type LegalHubTab = 'laws' | 'stampDuty' | 'disclaimer' | 'terms' | 'privacy' | 'retention';

interface LegalHubProps {
  language?: AppLanguage;
  initialTab?: LegalHubTab;
  checklist: AcceptanceChecklistState;
  ads?: AdvertiserAd[];
  onUpdateChecklist: (next: AcceptanceChecklistState) => void;
  onNavigateToDelegation?: () => void;
  onOpenTeamDesk?: () => void;
  onOpenBusinessContact?: () => void;
}

export const LegalHub: React.FC<LegalHubProps> = ({
  language = 'en',
  initialTab = 'laws',
  checklist,
  ads = [],
  onUpdateChecklist,
  onNavigateToDelegation,
  onOpenTeamDesk,
  onOpenBusinessContact,
}) => {
  const [laws, setLaws] = useState<IndianLawItem[]>(FALLBACK_INDIAN_LAWS);
  const [activeTab, setActiveTab] = useState<LegalHubTab>(initialTab);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let active = true;
    fetch('/api/legal/india-laws')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data?.laws && Array.isArray(data.laws)) {
          setLaws(data.laws);
        }
      })
      .catch(() => {
        // Offline / fallback already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const checkStatus = validateAcceptanceChecklist(checklist);

  return (
    <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <p className="text-xs font-semibold text-blue-900">
          Legal Awareness, Stamp Duty &amp; Data Governance · India &amp; NRI Rentals
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-900">
          Indian Tenancy Laws, Stamp Duty Calculator &amp; Governance Policies
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
          NivasDirect connects property owners and tenants directly while delegating physical agreement
          preparation, registration, police verification, consents, and terminations to the Admin Desk.
          Review statutory mandates, estimate state stamp duty, and inspect our DPDP data retention
          policy below.
        </p>

        {/* Sub-navigation Tabs */}
        <div className="mt-6 flex flex-wrap gap-2">
          {[
            { id: 'laws', label: 'Indian Rental Laws' },
            { id: 'stampDuty', label: 'Stamp Duty Calculator', icon: <Calculator className="h-3.5 w-3.5" aria-hidden="true" /> },
            { id: 'disclaimer', label: 'Admin Responsibilities & Checklist' },
            { id: 'terms', label: 'Terms & Conditions' },
            { id: 'privacy', label: 'Privacy Policy (DPDP)' },
            { id: 'retention', label: 'User Data Retention' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-testid={`legal-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id as LegalHubTab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === 'laws' && (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          {laws.map((law) => (
            <article
              key={law.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6"
            >
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                  <span>{law.section}</span>
                </div>
                <h2 className="mt-2 font-display text-lg font-bold text-slate-900">{law.statute}</h2>
                <p className="mt-1 text-xs font-medium text-slate-500">Applies to: {law.appliesTo}</p>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{law.summary}</p>
              </div>
              <div className="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-600">
                <strong className="text-slate-900">Platform Facilitation:</strong>{' '}
                {law.complianceAction}
              </div>
            </article>
          ))}
        </div>
      )}

      {activeTab === 'stampDuty' && (
        <div className="mt-8 space-y-6">
          <StampDutyCalculator
            language={language}
            onDelegateToAdmin={onNavigateToDelegation}
            onOpenTeamDesk={onOpenTeamDesk}
          />
          <SponsoredAdSlot
            placement="legal_calculator"
            ads={ads}
            onOpenBusinessContact={onOpenBusinessContact}
          />
        </div>
      )}

      {activeTab === 'disclaimer' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Clear Scope of Admin Responsibilities &amp; Non-Liability
              </div>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-slate-700">
                <li>
                  <strong>1. Not a Party to the Contract:</strong> NivasDirect and its Platform
                  Administrators are not landlords, tenants, brokers, or guarantors. All legal
                  rights, possession, rent obligations, and deposit liabilities rest strictly between
                  the Owner/Licensor and Tenant/Licensee.
                </li>
                <li>
                  <strong>2. Zero Financial Escrow or Payment Handling:</strong> The platform never
                  collects, holds, escrows, or disburses rent, security deposits, or maintenance.
                  Payment checklists serve purely as a mutual audit log.
                </li>
                <li>
                  <strong>3. Physical Execution by Delegation Only:</strong> When both parties opt to
                  delegate, the Admin Desk prepares physical Leave &amp; License deeds, lease
                  instruments, stamp duty challans, police verification filings, society NOCs,
                  consents, revocations, and termination deeds and hands over physical/digital
                  copies to the clients.
                </li>
                <li>
                  <strong>4. No Adverse Claims Against Admin:</strong> Clients indemnify Admin
                  personnel against disputes arising from unpaid rent, property damage, undisclosed
                  defects, or unilateral breaches of agreed license terms.
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Strict User Acceptance Checklist (5/5 Required)
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Confirm every acknowledgement before delegating Leave &amp; License or termination
                operations to the Admin Desk.
              </p>

              <div className="mt-4 space-y-3">
                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.noBrokerConfirmation}
                    onChange={(e) =>
                      onUpdateChecklist({ ...checklist, noBrokerConfirmation: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    Zero-Broker Declaration: I am not a real estate broker, sub-broker, or pooling
                    intermediary.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.noEscrowAcknowledgement}
                    onChange={(e) =>
                      onUpdateChecklist({ ...checklist, noEscrowAcknowledgement: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    Non-Escrow Acknowledgement: I settle all rent, deposits, and TDS directly with the
                    counterparty and understand the platform tracks status only.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.adminDelegationScope}
                    onChange={(e) =>
                      onUpdateChecklist({ ...checklist, adminDelegationScope: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    Delegation &amp; Waiver: Physical registration, deeds, consents, NOCs, and
                    terminations are delegated to Admin for facilitation without adverse claim
                    liability against Admin.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.indianLawCompliance}
                    onChange={(e) =>
                      onUpdateChecklist({ ...checklist, indianLawCompliance: e.target.checked })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    Statutory Compliance: I agree to provide authentic KYC for BNS Sec. 223 police
                    verification and comply with Registration Act &amp; FEMA/NRI TDS laws.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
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
                    Terms, Privacy &amp; Data Retention: I have read and strictly accept the Terms
                    &amp; Conditions, DPDP Privacy Policy, and Statutory Data Retention Policy.
                  </span>
                </label>
              </div>

              <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                {checkStatus.acceptedAll ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                    All 5 acknowledgements read &amp; checked. Ready to proceed.
                  </span>
                ) : (
                  <span className="font-medium text-amber-800">
                    {checkStatus.missingCount} checklist item(s) remaining—you must read and check
                    all items before proceeding to Admin delegation.
                  </span>
                )}
              </div>

              {onNavigateToDelegation && (
                <button
                  type="button"
                  disabled={!checkStatus.acceptedAll}
                  onClick={onNavigateToDelegation}
                  className="mt-4 w-full rounded-lg bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-45 cursor-pointer"
                >
                  {checkStatus.acceptedAll
                    ? 'Proceed to Admin Delegation & Stamp Desk'
                    : `Read & check ${checkStatus.missingCount} remaining item(s) to proceed`}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'terms' && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-slate-700">
          <div className="flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <BookOpen className="h-5 w-5 text-blue-900" aria-hidden="true" />
            Terms &amp; Conditions of Use (India &amp; NRI Direct Property Platform)
          </div>
          <p>
            <strong>1. Electronic Record &amp; Binding Acceptance (IT Act, 2000):</strong> This
            document constitutes an electronic record under the Information Technology Act, 2000 and
            the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules,
            2021. Creating an account, publishing a property, or delegating documentation requires
            affirmative acceptance of these Terms, our Privacy Policy, and our Data Retention Policy.
          </p>
          <p>
            <strong>2. Strict Anti-Broker &amp; Anti-Pooling Prohibition:</strong> NivasDirect
            exists solely to connect Property Owners (including NRIs) and Tenants/Paying Guests/Commercial
            Lessees directly without intermediaries. Real estate brokers, sub-agents, commission
            solicitors, and broker pooling syndicates are strictly barred. Creating multiple fake or
            duplicate accounts using the same phone number, email, KYC reference, or authentication ID
            is blocked and leads to immediate suspension.
          </p>
          <p>
            <strong>3. Direct Contracting &amp; Delegation to Admin Desk:</strong> Owners and Tenants
            negotiate rent, security deposit, and schedules directly. Physical preparation of Leave
            &amp; License deeds, Registered Leases, stamp duty challans, Police Verification (BNS
            Sec. 223), Society NOCs, premises improvement consents, and termination instruments may
            be delegated to our Admin &amp; Paralegal Desk (Sarfaraz Qureshi, Bandra East, Mumbai).
            Admin personnel act strictly as document facilitators and are indemnified against
            disputes over unpaid rent, title defects, or property damage.
          </p>
          <p>
            <strong>4. Non-Escrow Platform Architecture:</strong> NivasDirect does not accept, hold,
            escrow, or guarantee rent, security deposits, or purchase funds. Optional rent and
            deposit ledgers track mutually confirmed NEFT/UPI/NRO settlements for audit clarity only.
          </p>
          <p>
            <strong>5. Governing Law &amp; Exclusive Jurisdiction:</strong> Governed by the laws of
            the Republic of India (Indian Contract Act, 1872; Transfer of Property Act, 1882; Indian
            Easements Act, 1882; Registration Act, 1908; Bharatiya Nyaya Sanhita, 2023; DPDP Act,
            2023; and FEMA/Income Tax Act, 1961), with courts in Mumbai, Maharashtra having exclusive
            jurisdiction.
          </p>
        </div>
      )}

      {activeTab === 'privacy' && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-slate-700">
          <div className="flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <ShieldCheck className="h-5 w-5 text-blue-900" aria-hidden="true" />
            Privacy Policy (Digital Personal Data Protection Act, 2023 Compliant)
          </div>
          <p>
            <strong>1. Data Fiduciary &amp; Purpose-Limited Notice (DPDP Act Sec. 5 &amp; 6):</strong>{' '}
            NivasDirect processes personal data (legal name, email, phone, masked Aadhaar/Passport
            or CHS Title reference, property schedules, and deal records) strictly for verifying
            non-broker identity, enabling direct owner-tenant correspondence, dispatching automated
            due-date reminders, and executing delegated Leave &amp; License and Police Verification
            filings.
          </p>
          <p>
            <strong>2. Role-Isolated Storage &amp; Zero Broker Sharing:</strong> Account credentials
            and private contact PII are isolated per role. Tenants cannot access Owner-only controls
            or other tenants&apos; workspaces, and Owners cannot inspect unrelated transactions. Data
            is never sold, rented, or syndicated to real estate brokers, lead aggregators, or
            marketing networks.
          </p>
          <p>
            <strong>3. Data Principal Rights (DPDP Act Sec. 11–13):</strong> Registered users can
            export their scoped account, property, message, deposit, payment, and form records in
            machine-readable JSON or CSV format directly inside their secured Workspace (<em>Export My Data</em>).
            To request correction or post-closure erasure, contact our Grievance Officer below.
          </p>
          <p>
            <strong>4. Grievance Officer &amp; Contact:</strong> Sarfaraz Qureshi · Office near
            Bandra JMFC, Anant Kanekar Marg, Bandra East, Mumbai - 400051 ·{' '}
            <a href="mailto:zsarfreelance@gmail.com" className="font-mono text-blue-900 underline">
              zsarfreelance@gmail.com
            </a>{' '}
            · +91 8108470961.
          </p>
        </div>
      )}

      {activeTab === 'retention' && (
        <div className="mt-8 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 space-y-5 text-sm leading-relaxed text-slate-700">
          <div className="flex items-center gap-2 font-display text-xl font-bold text-slate-900">
            <Database className="h-5 w-5 text-blue-900" aria-hidden="true" />
            User Data Retention &amp; Statutory Archival Policy (Indian Law Mandate)
          </div>
          <p>
            Under <strong>Section 8(7) of the Digital Personal Data Protection Act, 2023</strong>,
            personal data must be erased once the specified purpose is no longer served unless
            retention is necessary for compliance with Indian law. NivasDirect follows fixed
            statutory retention schedules:
          </p>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
                <tr>
                  <th className="px-4 py-3 font-bold">Record Category</th>
                  <th className="px-4 py-3 font-bold">Retention Period</th>
                  <th className="px-4 py-3 font-bold">Governing Indian Statute</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    Active Profile, Property Listings &amp; Deal Chats
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-800">
                    Active Tenure + 180 Days post-closure
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    DPDP Act, 2023 Sec. 8(7) (Purpose Limitation)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    Authentication, Anti-Duplicate &amp; Moderation Logs
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-800">Minimum 180 Days (Rolling)</td>
                  <td className="px-4 py-3 text-slate-600">
                    IT Act, 2000 Sec. 67C &amp; CERT-In Directions (2022)
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    Registered Leave &amp; License Deeds, Police KYC &amp; NOCs
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-800">8 Years from Closure</td>
                  <td className="px-4 py-3 text-slate-600">
                    Registration Act, 1908 &amp; BNS Sec. 223 Verification Audit
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">
                    NRI Rent TDS (Sec. 195 / 197) &amp; Deposit Settlement Ledgers
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-800">8 Assessment Years</td>
                  <td className="px-4 py-3 text-slate-600">
                    Income Tax Act, 1961 (Sec. 149) &amp; FEMA Compliance
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <p>
            <strong>Erasure, Withdrawal &amp; Portability:</strong> Any registered Tenant, Owner,
            or Admin Staff member may export a complete personal archive using the{' '}
            <strong>Export My Data</strong> button in their Workspace, or submit a data-erasure
            request via <span className="font-mono">zsarfreelance@gmail.com</span> once active
            Leave &amp; License obligations and mandatory statutory retention windows are satisfied.
            Offline PWA caches are wiped automatically upon signing out.
          </p>
        </div>
      )}
    </section>
  );
};
