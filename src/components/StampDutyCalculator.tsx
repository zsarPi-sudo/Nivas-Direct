import React, { useMemo, useState } from 'react';
import { Calculator, FileText, Info, Mail, PhoneCall, Scale, Users } from 'lucide-react';
import type { AppLanguage, IndianStampState } from '../types/domain';
import { t } from '../utils/i18n';
import { calculateIndianStampDuty, formatInr } from '../utils/platformLogic';

interface StampDutyCalculatorProps {
  language?: AppLanguage;
  onDelegateToAdmin?: () => void;
  onOpenTeamDesk?: () => void;
}

const STATES: IndianStampState[] = [
  'Maharashtra',
  'Karnataka',
  'Delhi',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Gujarat',
  'Other Indian State',
];

export const StampDutyCalculator: React.FC<StampDutyCalculatorProps> = ({
  language = 'en',
  onDelegateToAdmin,
  onOpenTeamDesk,
}) => {
  const [state, setState] = useState<IndianStampState>('Maharashtra');
  const [propertyCategory, setPropertyCategory] = useState<'Residential / PG' | 'Commercial'>(
    'Residential / PG'
  );
  const [localityTier, setLocalityTier] = useState<'Urban / Metro' | 'Rural / Gram Panchayat'>(
    'Urban / Metro'
  );
  const [tenureMonths, setTenureMonths] = useState<number>(11);
  const [monthlyRentInr, setMonthlyRentInr] = useState<number>(45000);
  const [refundableDepositInr, setRefundableDepositInr] = useState<number>(100000);
  const [nonRefundableDepositInr, setNonRefundableDepositInr] = useState<number>(0);

  const result = useMemo(
    () =>
      calculateIndianStampDuty({
        state,
        propertyCategory,
        localityTier,
        tenureMonths,
        monthlyRentInr,
        refundableDepositInr,
        nonRefundableDepositInr,
      }),
    [
      state,
      propertyCategory,
      localityTier,
      tenureMonths,
      monthlyRentInr,
      refundableDepositInr,
      nonRefundableDepositInr,
    ]
  );

  return (
    <div
      data-testid="stamp-duty-calculator"
      className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
    >
      <div className="border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-blue-900">
            <Calculator className="h-4 w-4" aria-hidden="true" />
            Statutory Cost Estimator · Amended up to {result.effectiveAsOf}
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Portal: {result.competentPortal}
          </span>
        </div>
        <h2 className="mt-1 font-display text-xl font-bold text-slate-900">
          {t(language, 'stampDutyHeading')}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Compute estimated e-Stamp Duty and Sub-Registrar / Rent Authority registration fees across
          major Indian states as amended through {result.effectiveAsOf}—including Maharashtra Art. 36A
          notional interest, Karnataka Art. 30 residential caps, UP Sec. 9 rent concession slabs,
          and TNRRRLT STAR 3.0 compliance.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Inputs */}
        <div className="space-y-4 lg:col-span-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="sd-state" className="block text-xs font-medium text-slate-700">
                Property State / Jurisdiction
              </label>
              <select
                id="sd-state"
                value={state}
                onChange={(e) => setState(e.target.value as IndianStampState)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900"
              >
                {STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sd-category" className="block text-xs font-medium text-slate-700">
                Premises Nature
              </label>
              <select
                id="sd-category"
                value={propertyCategory}
                onChange={(e) =>
                  setPropertyCategory(e.target.value as 'Residential / PG' | 'Commercial')
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Residential / PG">Residential / PG / Co-Living</option>
                <option value="Commercial">Commercial / Office / Retail / Warehouse</option>
              </select>
            </div>

            <div>
              <label htmlFor="sd-locality" className="block text-xs font-medium text-slate-700">
                Municipal Tier
              </label>
              <select
                id="sd-locality"
                value={localityTier}
                onChange={(e) =>
                  setLocalityTier(e.target.value as 'Urban / Metro' | 'Rural / Gram Panchayat')
                }
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
              >
                <option value="Urban / Metro">Urban / Municipal Corp</option>
                <option value="Rural / Gram Panchayat">Rural / Gram Panchayat</option>
              </select>
            </div>

            <div>
              <label htmlFor="sd-tenure" className="block text-xs font-medium text-slate-700">
                Tenure (Months, 1–120)
              </label>
              <input
                id="sd-tenure"
                type="number"
                min={1}
                max={120}
                value={tenureMonths}
                onChange={(e) => setTenureMonths(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {[11, 12, 24, 36, 60].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setTenureMonths(m)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                  tenureMonths === m
                    ? 'bg-slate-900 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {m} Months
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="sd-rent" className="block text-xs font-medium text-slate-700">
                Monthly Rent (₹)
              </label>
              <input
                id="sd-rent"
                type="number"
                min={0}
                value={monthlyRentInr}
                onChange={(e) => setMonthlyRentInr(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="sd-ref-dep" className="block text-xs font-medium text-slate-700">
                Refundable Deposit (₹)
              </label>
              <input
                id="sd-ref-dep"
                type="number"
                min={0}
                value={refundableDepositInr}
                onChange={(e) => setRefundableDepositInr(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900"
              />
            </div>
            <div>
              <label htmlFor="sd-nonref-dep" className="block text-xs font-medium text-slate-700">
                Non-Refundable Deposit (₹)
              </label>
              <input
                id="sd-nonref-dep"
                type="number"
                min={0}
                value={nonRefundableDepositInr}
                onChange={(e) =>
                  setNonRefundableDepositInr(Math.max(0, Number(e.target.value) || 0))
                }
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900"
              />
            </div>
          </div>
        </div>

        {/* Statutory Output */}
        <div className="rounded-xl border border-slate-200 bg-[#FAFBFC] p-5 space-y-4 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-900">
              <Scale className="h-4 w-4" aria-hidden="true" />
              {result.state} Statutory Estimate ({result.effectiveAsOf})
            </span>
            <span
              className={`text-xs font-semibold ${
                result.compulsoryRegistration ? 'text-amber-800' : 'text-emerald-800'
              }`}
            >
              {result.compulsoryRegistration
                ? 'Compulsory Sub-Registrar Registration'
                : 'e-Stamp / Authority Filing Recommended'}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <p className="text-[11px] text-slate-500">Stamp Duty</p>
              <p
                data-testid="sd-duty-amount"
                className="font-mono text-base font-bold tabular-nums text-slate-900"
              >
                {formatInr(result.stampDutyInr)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Reg. Fee</p>
              <p className="font-mono text-base font-bold tabular-nums text-slate-900">
                {formatInr(result.registrationFeeInr)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">DHC / Pasting</p>
              <p className="font-mono text-base font-bold tabular-nums text-slate-900">
                {formatInr(result.dhcHandlingInr)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Total Statutory</p>
              <p
                data-testid="sd-total-amount"
                className="font-mono text-lg font-bold tabular-nums text-blue-900"
              >
                {formatInr(result.totalStatutoryCostInr)}
              </p>
            </div>
          </div>

          <div className="space-y-2 border-t border-slate-200 pt-3 text-xs text-slate-700">
            <p>
              <strong className="text-slate-900">Recommended Instrument:</strong>{' '}
              {result.instrumentRequired}
            </p>
            <p>
              <strong className="text-slate-900">Formula Applied:</strong> {result.formulaSummary}
            </p>
            <p>
              <strong className="text-slate-900">Governing Statute:</strong> {result.statuteReference}
            </p>
            {result.advisoryNotes.map((note, idx) => (
              <p key={idx} className="flex items-start gap-1.5 text-[11px] text-slate-600">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-900" aria-hidden="true" />
                <span>{note}</span>
              </p>
            ))}
          </div>

          {onDelegateToAdmin && (
            <button
              type="button"
              onClick={onDelegateToAdmin}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Delegate e-Stamp &amp; Physical Registration to Admin Desk
            </button>
          )}
        </div>
      </div>

      {/* How Stamp Duty Is Calculated + Statutory Entities Used (Dec 2026) */}
      <div
        data-testid="stamp-duty-methodology"
        className="grid grid-cols-1 gap-6 border-t border-slate-200 pt-6 lg:grid-cols-12"
      >
        <div className="space-y-3 lg:col-span-6">
          <h3 className="font-display text-base font-bold text-slate-900">
            Statutory Entities Evaluated ({result.effectiveAsOf} Rules)
          </h3>
          <p className="text-xs leading-relaxed text-slate-600">
            Indian state Stamp Acts calculate duty using specific statutory components rather than
            monthly rent alone. Below are the exact legal entities currently evaluated for{' '}
            <strong>{result.state}</strong>:
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {result.entitiesUsed.map((entity) => (
              <div
                key={entity.label}
                className="rounded-lg border border-slate-200 bg-[#FAFBFC] p-3"
              >
                <p className="text-[11px] font-medium text-slate-500">{entity.label}</p>
                <p className="mt-0.5 font-mono text-xs font-bold text-slate-900">
                  {entity.value}
                </p>
                {entity.lawNote && (
                  <p className="mt-1 text-[11px] leading-snug text-slate-600">{entity.lawNote}</p>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 lg:col-span-6">
          <h3 className="font-display text-base font-bold text-slate-900">
            How Stamp Duty Is Computed Step-by-Step
          </h3>
          <ol className="space-y-2.5">
            {result.calculationSteps.map((step) => (
              <li
                key={step.step}
                className="rounded-lg border border-slate-200 bg-white p-3.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    Step {step.step}. {step.title}
                  </span>
                  {step.amountInr !== undefined && (
                    <span className="font-mono font-bold tabular-nums text-blue-900">
                      {formatInr(step.amountInr)}
                    </span>
                  )}
                </div>
                <p className="mt-1 leading-relaxed text-slate-600">{step.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>

      {/* Consult Our Team, Your Lawyer, or Contact Us Advisory */}
      <div
        data-testid="stamp-duty-consult-advisory"
        className="flex flex-col justify-between gap-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center"
      >
        <div className="space-y-1 text-xs text-slate-800">
          <p className="font-bold text-slate-900">
            Legal Advisory · Consult Our Team, Your Lawyer, or Contact Us
          </p>
          <p className="leading-relaxed text-slate-700">{result.legalConsultationNote}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenTeamDesk && (
            <button
              type="button"
              onClick={onOpenTeamDesk}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Consult Paralegal Team
            </button>
          )}
          <a
            href="mailto:zsarfreelance@gmail.com?subject=NivasDirect%20Stamp%20Duty%20Legal%20Review"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
          >
            <Mail className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
            Email Desk
          </a>
          <a
            href="tel:+918108470961"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap"
          >
            <PhoneCall className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
            +91 8108470961
          </a>
        </div>
      </div>
    </div>
  );
};

