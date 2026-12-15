import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSignature,
  Flag,
  MapPin,
  MessageSquare,
  X,
} from 'lucide-react';
import type {
  AcceptanceChecklistState,
  DelegationType,
  Listing,
  ReportReason,
} from '../types/domain';
import { canProceedWithChecklist, formatInr, validateAcceptanceChecklist } from '../utils/platformLogic';

interface ListingDetailDrawerProps {
  listing: Listing;
  initialTab?: 'delegate' | 'message' | 'report';
  isAuthenticated: boolean;
  onRequireAuth: (mode?: 'register' | 'signin') => void;
  onClose: () => void;
  onCreateDealDelegation: (payload: {
    listing: Listing;
    tenureMonths: number;
    startDate: string;
    delegationType: DelegationType;
    checklist: AcceptanceChecklistState;
  }) => void;
  onSendInquiryMessage: (
    listing: Listing,
    body: string,
    checklist: AcceptanceChecklistState
  ) => void;
  onReportListing: (listing: Listing, reason: ReportReason, notes: string) => void;
}

const REPORT_REASONS: ReportReason[] = [
  'Suspected Broker / Intermediary',
  'Broker Pooling',
  'Fake / Misleading Photos',
  'Fraudulent Deposit Demand',
  'Already Occupied / Stale',
];

export const ListingDetailDrawer: React.FC<ListingDetailDrawerProps> = ({
  listing,
  initialTab = 'delegate',
  isAuthenticated,
  onRequireAuth,
  onClose,
  onCreateDealDelegation,
  onSendInquiryMessage,
  onReportListing,
}) => {
  const [activeTab, setActiveTab] = useState<'delegate' | 'message' | 'report'>(initialTab);

  // Delegation state
  const [tenureMonths, setTenureMonths] = useState(11);
  const [startDate, setStartDate] = useState('2027-01-01');
  const [delegationType, setDelegationType] = useState<DelegationType>(
    listing.premisesType === 'Paying Guest (PG)'
      ? 'PG License & Verification'
      : 'Leave & License Registration'
  );
  const [checklist, setChecklist] = useState<AcceptanceChecklistState>({
    noBrokerConfirmation: false,
    noEscrowAcknowledgement: false,
    adminDelegationScope: false,
    indianLawCompliance: false,
    termsPrivacyRetentionAccepted: false,
  });
  const [checklistReadConfirmed, setChecklistReadConfirmed] = useState(false);
  const [delegateError, setDelegateError] = useState<string | null>(null);

  // Direct Message state
  const [inquiryText, setInquiryText] = useState('');
  const [inquiryError, setInquiryError] = useState<string | null>(null);
  const [inquirySent, setInquirySent] = useState(false);

  // Report state
  const [reportReason, setReportReason] = useState<ReportReason>('Suspected Broker / Intermediary');
  const [reportNotes, setReportNotes] = useState('');
  const [reportError, setReportError] = useState<string | null>(null);

  const checklistGate = canProceedWithChecklist([
    checklist.noBrokerConfirmation,
    checklist.noEscrowAcknowledgement,
    checklist.adminDelegationScope,
    checklist.indianLawCompliance,
    Boolean(checklist.termsPrivacyRetentionAccepted),
    checklistReadConfirmed,
  ]);

  const handleDelegateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setDelegateError('Register first or sign in to access the secured Workspace and delegate agreements.');
      onRequireAuth('register');
      return;
    }
    const check = validateAcceptanceChecklist(checklist);
    if (!check.acceptedAll || !checklistReadConfirmed) {
      setDelegateError(
        `Read and check every item in the list before proceeding (${checklistGate.remainingCount} remaining).`
      );
      return;
    }
    setDelegateError(null);
    onCreateDealDelegation({
      listing,
      tenureMonths,
      startDate,
      delegationType,
      checklist,
    });
  };

  const handleInquirySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      setInquiryError('Register first or sign in to send direct owner messages in Workspace.');
      onRequireAuth('register');
      return;
    }
    const check = validateAcceptanceChecklist(checklist);
    if (!check.acceptedAll || !checklistReadConfirmed) {
      setInquiryError(
        `Read and check all required zero-broker, non-escrow & policy items before messaging (${checklistGate.remainingCount} remaining).`
      );
      return;
    }
    if (inquiryText.trim().length < 8) {
      setInquiryError('Please enter at least 8 characters to message the property owner directly.');
      return;
    }
    setInquiryError(null);
    onSendInquiryMessage(listing, inquiryText.trim(), checklist);
    setInquiryText('');
    setInquirySent(true);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (reportNotes.trim().length < 8) {
      setReportError('Provide brief details (at least 8 characters) to assist Admin moderation.');
      return;
    }
    setReportError(null);
    onReportListing(listing, reportReason, reportNotes.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-listing-title"
        className="flex h-full w-full max-w-2xl flex-col overflow-y-auto bg-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-6">
          <div>
            <p className="text-xs font-medium text-slate-500">
              <span className="font-mono font-semibold text-blue-900">{listing.propertyCode}</span> ·{' '}
              {listing.natureCategory} · {listing.premisesType} · {listing.agreementMode}
              {listing.isNRIProperty ? ' · NRI Owner' : ''}
            </p>
            <h2
              id="drawer-listing-title"
              className="mt-1 font-display text-xl font-bold text-slate-900"
            >
              {listing.title}
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Direct Owner: <span className="font-semibold text-slate-900">{listing.ownerName}</span>{' '}
              · {listing.locality}, {listing.city}, {listing.state}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close property details"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Pricing, Area & Configuration Summary */}
        <div className="grid grid-cols-2 divide-x divide-y divide-slate-200 border-b border-slate-200 bg-slate-50 sm:grid-cols-4 sm:divide-y-0">
          <div className="p-3.5">
            <p className="text-[11px] text-slate-500">Monthly Rent / Fee</p>
            <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-900">
              {formatInr(listing.monthlyRentInr)}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] text-slate-500">Security Deposit</p>
            <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-slate-900">
              {formatInr(listing.depositInr)}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] text-slate-500">Area &amp; Config</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-900">
              {listing.carpetAreaSqFt} sq.ft · {listing.bedroomsBhk}
            </p>
          </div>
          <div className="p-3.5">
            <p className="text-[11px] text-slate-500">Floor &amp; Availability</p>
            <p className="mt-0.5 text-xs font-semibold text-slate-900">
              {listing.floorInfo} · {listing.availableFrom}
            </p>
          </div>
        </div>

        {/* Expanded Description, Features & Formal Property Schedule */}
        <div className="border-b border-slate-200 px-6 py-4 space-y-4">
          <p className="text-sm leading-relaxed text-slate-700">{listing.description}</p>

          {listing.features.length > 0 && (
            <div>
              <p className="text-xs font-bold text-slate-900">Property Features &amp; Amenities</p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {listing.features.map((feat) => (
                  <span
                    key={feat}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700"
                  >
                    {feat}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Formal Property Schedule */}
          <div className="rounded-xl border border-slate-200 bg-[#FAFBFC] p-4 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
              <MapPin className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
              Formal Property Schedule (For Registered Instrument)
            </div>
            <dl className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
              <div>
                <dt className="text-slate-500">CTS / Survey / Khata No.</dt>
                <dd className="font-mono font-semibold text-slate-900">
                  {listing.propertySchedule.surveyOrCtsNumber}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Society / Building Name</dt>
                <dd className="font-medium text-slate-900">
                  {listing.propertySchedule.societyOrBuildingName}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Municipal Ward / PIN</dt>
                <dd className="font-medium text-slate-900">
                  {listing.propertySchedule.municipalWardOrPin}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Parking Allocation</dt>
                <dd className="font-medium text-slate-900">
                  {listing.propertySchedule.parkingSlot}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">4-Direction Demarcation Boundaries</dt>
                <dd className="font-medium text-slate-900">
                  {listing.propertySchedule.boundaries}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Fixtures &amp; Fittings Inventory (Annexure-B)</dt>
                <dd className="font-medium text-slate-900">
                  {listing.propertySchedule.fixturesInventory}
                </dd>
              </div>
            </dl>
          </div>

          {listing.isNRIProperty && (
            <div className="rounded-lg border border-blue-200 bg-blue-50/70 p-3 text-xs leading-relaxed text-blue-950">
              <strong>NRI Compliance Advisory:</strong> Under Income Tax Act Section 195 and FEMA,
              tenants must remit rent directly to the NRI owner&apos;s NRO bank account and deduct TDS
              (or apply a Section 197 Lower Deduction Certificate). NivasDirect tracks compliance
              records only and never handles funds.
            </div>
          )}
        </div>

        {/* Action Mode Tabs */}
        <div className="flex border-b border-slate-200 px-6 pt-3 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('delegate')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'delegate'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSignature className="h-3.5 w-3.5" aria-hidden="true" />
            Delegate to Admin
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('message')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'message'
                ? 'border-blue-900 text-blue-900'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Direct Message Owner
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('report')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'report'
                ? 'border-red-700 text-red-700'
                : 'border-transparent text-slate-600 hover:text-red-700'
            }`}
          >
            <Flag className="h-3.5 w-3.5" aria-hidden="true" />
            Report Broker / Fraud
          </button>
        </div>

        {/* Tab Bodies */}
        <div className="flex-1 p-6">
          {activeTab === 'delegate' && (
            <form onSubmit={handleDelegateSubmit} className="space-y-5">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Delegate Leave &amp; License Registration to Admin Desk
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Once you and the owner agree directly, the Admin Desk prepares physical contracts
                  incorporating this Property Schedule, coordinates stamp duty, files police
                  verification (BNS Sec. 223), and tracks deposit settlement.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label htmlFor="deal-tenure" className="block text-xs font-medium text-slate-700">
                    Tenure (Months)
                  </label>
                  <select
                    id="deal-tenure"
                    value={tenureMonths}
                    onChange={(e) => setTenureMonths(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value={6}>6 Months</option>
                    <option value={11}>11 Months</option>
                    <option value={24}>24 Months (Reg.)</option>
                    <option value={36}>36 Months (Reg.)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="deal-start" className="block text-xs font-medium text-slate-700">
                    Proposed Start Date
                  </label>
                  <input
                    id="deal-start"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    required
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  />
                </div>

                <div>
                  <label htmlFor="deal-mode" className="block text-xs font-medium text-slate-700">
                    Admin Delegation Scope
                  </label>
                  <select
                    id="deal-mode"
                    value={delegationType}
                    onChange={(e) => setDelegationType(e.target.value as DelegationType)}
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                  >
                    <option value="Leave & License Registration">Leave &amp; License Registration</option>
                    <option value="PG License & Verification">PG License &amp; Verification</option>
                    <option value="Renewal / Addendum">Renewal / Addendum</option>
                  </select>
                </div>
              </div>

              {/* Mandatory Disclaimer & Acceptance Checklist */}
              <div
                data-testid="delegate-mandatory-checklist"
                className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">
                    Mandatory Disclaimer &amp; Acceptance List (Read &amp; Check All 6 Items)
                  </p>
                  <span className="font-mono text-[11px] font-semibold text-blue-900">
                    {6 - checklistGate.remainingCount}/6 checked
                  </span>
                </div>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.noBrokerConfirmation}
                    onChange={(e) =>
                      setChecklist((prev) => ({
                        ...prev,
                        noBrokerConfirmation: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    <strong>1. Zero-Broker Declaration:</strong> I confirm I am acting directly as a
                    tenant/guest or owner without any broker, sub-agent, or broker pooling
                    arrangement.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.noEscrowAcknowledgement}
                    onChange={(e) =>
                      setChecklist((prev) => ({
                        ...prev,
                        noEscrowAcknowledgement: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    <strong>2. Non-Escrow Boundary:</strong> I understand NivasDirect does NOT hold
                    escrow or process rent/deposit funds; payment and deposit ledgers only track
                    direct owner-tenant settlements.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.adminDelegationScope}
                    onChange={(e) =>
                      setChecklist((prev) => ({
                        ...prev,
                        adminDelegationScope: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    <strong>3. Physical Execution Mandate:</strong> I delegate physical agreement
                    preparation, stamp duty execution, police verification, consents/NOCs, and
                    termination handover to the Admin team, and waive adverse contractual claims
                    against the Admin facilitator.
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.indianLawCompliance}
                    onChange={(e) =>
                      setChecklist((prev) => ({
                        ...prev,
                        indianLawCompliance: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    <strong>4. Statutory Compliance:</strong> I accept applicable Indian laws
                    (Registration Act Sec. 17, Indian Easements Act Sec. 52, BNS Sec. 223, and NRI
                    Sec. 195 TDS where applicable).
                  </span>
                </label>

                <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(checklist.termsPrivacyRetentionAccepted)}
                    onChange={(e) =>
                      setChecklist((prev) => ({
                        ...prev,
                        termsPrivacyRetentionAccepted: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>
                    <strong>5. Terms, DPDP Privacy &amp; Retention:</strong> I strictly accept the
                    Terms &amp; Conditions, DPDP Privacy Policy, and User Data Retention Policy
                    (180-day security logs &amp; 8-year deed archival).
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-lg border border-blue-200 bg-blue-50/70 p-2.5 text-xs font-medium leading-relaxed text-blue-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklistReadConfirmed}
                    onChange={(e) => setChecklistReadConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-blue-400 text-blue-900"
                  />
                  <span>
                    <strong>6. Final Read Confirmation:</strong> I have read every clause above in
                    full before proceeding to Admin Delegation.
                  </span>
                </label>
              </div>

              {delegateError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                  {delegateError}
                </div>
              )}

              <button
                type="submit"
                data-testid="submit-delegation-btn"
                disabled={!checklistGate.ready}
                className="w-full rounded-lg bg-blue-900 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
              >
                {checklistGate.ready
                  ? 'Submit Delegation to Admin Desk'
                  : `Read & Check All List Items to Proceed (${checklistGate.remainingCount} left)`}
              </button>
            </form>
          )}

          {activeTab === 'message' && (
            <form onSubmit={handleInquirySubmit} className="space-y-4">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Direct Message {listing.ownerName}
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Communicate directly with the property owner without intermediaries. Messages open a
                  secured Workspace thread after reading &amp; checking the required compliance list.
                </p>
              </div>

              {inquirySent && (
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
                  <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                  Message delivered to {listing.ownerName}. View the full thread in your Workspace.
                </div>
              )}

              <div>
                <label htmlFor="direct-inquiry-msg" className="block text-xs font-medium text-slate-700">
                  Your Message
                </label>
                <textarea
                  id="direct-inquiry-msg"
                  rows={4}
                  value={inquiryText}
                  onChange={(e) => setInquiryText(e.target.value)}
                  placeholder="Introduce yourself, preferred move-in date, occupancy details, and any questions on Leave & License registration..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-slate-900">
                    Direct Contact Checklist ({6 - checklistGate.remainingCount}/6 checked)
                  </p>
                  {!checklistGate.ready && (
                    <button
                      type="button"
                      onClick={() => setActiveTab('delegate')}
                      className="text-[11px] font-semibold text-blue-900 underline cursor-pointer"
                    >
                      Open full 6-item list
                    </button>
                  )}
                </div>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.noBrokerConfirmation}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, noBrokerConfirmation: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>1. Direct client only (no broker or sub-agent).</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.noEscrowAcknowledgement}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, noEscrowAcknowledgement: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>2. Zero platform escrow; all payments occur directly with owner.</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.adminDelegationScope}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, adminDelegationScope: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>3. Admin executes formal Leave &amp; License &amp; Police KYC when finalized.</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklist.indianLawCompliance}
                    onChange={(e) =>
                      setChecklist((prev) => ({ ...prev, indianLawCompliance: e.target.checked }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>4. Accepted Indian tenancy laws (Registration Act, Easements Act, BNS 223).</span>
                </label>
                <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(checklist.termsPrivacyRetentionAccepted)}
                    onChange={(e) =>
                      setChecklist((prev) => ({
                        ...prev,
                        termsPrivacyRetentionAccepted: e.target.checked,
                      }))
                    }
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                  />
                  <span>5. Accepted Terms, DPDP Privacy &amp; Data Retention policies.</span>
                </label>
                <label className="flex items-start gap-2 text-xs font-medium text-blue-950 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checklistReadConfirmed}
                    onChange={(e) => setChecklistReadConfirmed(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-blue-400 text-blue-900"
                  />
                  <span>6. I have read and verified all 5 items above.</span>
                </label>
              </div>

              {inquiryError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                  {inquiryError}
                </div>
              )}

              <button
                type="submit"
                data-testid="submit-direct-message-btn"
                disabled={!checklistGate.ready}
                className="w-full rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
              >
                {checklistGate.ready
                  ? 'Send Direct Message'
                  : `Read & Check All List Items to Message (${checklistGate.remainingCount} left)`}
              </button>
            </form>
          )}

          {activeTab === 'report' && (
            <form onSubmit={handleReportSubmit} className="space-y-4">
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  Anti-Broker &amp; Fraud Protection
                </div>
                <p className="mt-1">
                  Brokers, broker pooling, and fake listings are strictly banned. Flagging places this
                  listing under immediate Admin audit for removal from Browse.
                </p>
              </div>

              <div>
                <label htmlFor="report-reason" className="block text-xs font-medium text-slate-700">
                  Violation Category
                </label>
                <select
                  id="report-reason"
                  value={reportReason}
                  onChange={(e) => setReportReason(e.target.value as ReportReason)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  {REPORT_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-notes" className="block text-xs font-medium text-slate-700">
                  Evidence / Details
                </label>
                <textarea
                  id="report-notes"
                  rows={3}
                  value={reportNotes}
                  onChange={(e) => setReportNotes(e.target.value)}
                  placeholder="Describe why you suspect a broker, pooling ring, or fraudulent listing..."
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-red-700 focus:outline-none"
                />
              </div>

              {reportError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                  {reportError}
                </div>
              )}

              <button
                type="submit"
                className="w-full rounded-lg bg-red-700 px-5 py-3 text-sm font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                Flag Listing for Admin Removal
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
