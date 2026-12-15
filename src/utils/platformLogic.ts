import type {
  AcceptanceChecklistState,
  AdPlacement,
  AdminRegistrationRequest,
  AdminSubRole,
  BusinessPartnerCategory,
  Deal,
  DealDocument,
  DealMessage,
  DealRequest,
  DealStatus,
  DepositOperation,
  Listing,
  ListingFilters,
  PaymentEntry,
  PremisesType,
  PropertyFormSubmission,
  RegisteredAccount,
  ReminderAlert,
  StampDutyEntity,
  StampDutyInput,
  StampDutyResult,
  StampDutyStep,
  UserRole,
} from '../types/domain';

export function formatInr(amount: number): string {
  if (!Number.isFinite(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function filterListings(listings: Listing[], filters: ListingFilters): Listing[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const matching = listings.filter((item) => {
    // Broker/fraud removed listings and leased listings never appear in active browse
    if (item.status === 'removed_broker' || item.status === 'leased') {
      return false;
    }

    if (filters.city !== 'All' && item.city !== filters.city) {
      return false;
    }

    if (filters.premisesType !== 'All' && item.premisesType !== filters.premisesType) {
      return false;
    }

    if (filters.natureCategory !== 'All' && item.natureCategory !== filters.natureCategory) {
      return false;
    }

    if (filters.furnishing !== 'All' && item.furnishing !== filters.furnishing) {
      return false;
    }

    if (filters.tenantPreference !== 'All' && item.tenantPreference !== filters.tenantPreference) {
      return false;
    }

    if (filters.bedroomsBhk !== 'All' && item.bedroomsBhk !== filters.bedroomsBhk) {
      return false;
    }

    if (filters.agreementMode !== 'All' && item.agreementMode !== filters.agreementMode) {
      return false;
    }

    if (filters.minAreaSqFt > 0 && item.carpetAreaSqFt < filters.minAreaSqFt) {
      return false;
    }

    if (filters.maxRentInr > 0 && item.monthlyRentInr > filters.maxRentInr) {
      return false;
    }

    if (filters.maxDepositInr > 0 && item.depositInr > filters.maxDepositInr) {
      return false;
    }

    if (filters.nriOnly && !item.isNRIProperty) {
      return false;
    }

    if (filters.verifiedOnly && !item.ownerVerified) {
      return false;
    }

    if (filters.availableNowOnly && item.availableFrom.toLowerCase() !== 'immediate') {
      return false;
    }

    if (query) {
      const featureStr = item.features.join(' ');
      const scheduleStr = `${item.propertySchedule.societyOrBuildingName} ${item.propertySchedule.surveyOrCtsNumber}`;
      const haystack = `${item.title} ${item.propertyCode} ${item.city} ${item.locality} ${item.state} ${item.premisesType} ${item.natureCategory} ${item.ownerName} ${featureStr} ${scheduleStr}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });

  return [...matching].sort((a, b) => {
    switch (filters.sortBy) {
      case 'rent_asc':
        return a.monthlyRentInr - b.monthlyRentInr;
      case 'rent_desc':
        return b.monthlyRentInr - a.monthlyRentInr;
      case 'area_desc':
        return b.carpetAreaSqFt - a.carpetAreaSqFt;
      case 'newest':
      default:
        return b.createdAt.localeCompare(a.createdAt);
    }
  });
}

export interface NewListingValidationInput {
  title: string;
  city: string;
  locality: string;
  monthlyRentInr: number;
  depositInr: number;
  carpetAreaSqFt?: number;
  surveyOrCtsNumber?: string;
  antiBrokerDeclared: boolean;
}

export function validateAntiBrokerListing(input: NewListingValidationInput): {
  valid: boolean;
  error?: string;
} {
  if (!input.antiBrokerDeclared) {
    return {
      valid: false,
      error: 'You must declare that you are the direct property owner/manager and not a broker or intermediary.',
    };
  }
  if (input.title.trim().length < 4) {
    return { valid: false, error: 'Property title must be at least 4 characters.' };
  }
  if (input.city.trim().length < 2 || input.locality.trim().length < 2) {
    return { valid: false, error: 'City and locality are required.' };
  }
  if (!Number.isFinite(input.monthlyRentInr) || input.monthlyRentInr < 1000) {
    return { valid: false, error: 'Monthly rent must be at least ₹1,000.' };
  }
  if (!Number.isFinite(input.depositInr) || input.depositInr < 0) {
    return { valid: false, error: 'Security deposit cannot be negative.' };
  }
  if (input.carpetAreaSqFt !== undefined && (!Number.isFinite(input.carpetAreaSqFt) || input.carpetAreaSqFt < 60)) {
    return { valid: false, error: 'Carpet area must be at least 60 sq. ft.' };
  }
  if (input.surveyOrCtsNumber !== undefined && input.surveyOrCtsNumber.trim().length < 3) {
    return { valid: false, error: 'Property Schedule Survey / CTS / Flat number is required.' };
  }
  return { valid: true };
}

export function validateAcceptanceChecklist(checklist: AcceptanceChecklistState): {
  acceptedAll: boolean;
  missingCount: number;
} {
  const flags = [
    checklist.noBrokerConfirmation,
    checklist.noEscrowAcknowledgement,
    checklist.adminDelegationScope,
    checklist.indianLawCompliance,
    Boolean(checklist.termsPrivacyRetentionAccepted),
  ];
  const missingCount = flags.filter((v) => !v).length;
  return {
    acceptedAll: missingCount === 0,
    missingCount,
  };
}

export function computeNetRefundableDeposit(
  agreedDepositInr: number,
  topUpInr: number,
  proposedDeductionInr: number
): number {
  const gross = Math.max(0, Number(agreedDepositInr) || 0) + Math.max(0, Number(topUpInr) || 0);
  const ded = Math.max(0, Number(proposedDeductionInr) || 0);
  return Math.max(0, gross - ded);
}

export function validateAdminRegistration(input: {
  applicantName: string;
  applicantEmail: string;
  phone: string;
  requestedSubRole: AdminSubRole;
  credentialRef: string;
  jurisdictionCity: string;
}): { valid: boolean; error?: string } {
  if (input.applicantName.trim().length < 2) {
    return { valid: false, error: 'Full legal name is required.' };
  }
  if (!input.applicantEmail.includes('@')) {
    return { valid: false, error: 'Valid official email address is required.' };
  }
  if (input.phone.trim().length < 8) {
    return { valid: false, error: 'Valid contact phone number is required.' };
  }
  if (input.credentialRef.trim().length < 3) {
    return { valid: false, error: 'Bar / Paralegal / Registrar credential reference is required.' };
  }
  if (input.jurisdictionCity.trim().length < 2) {
    return { valid: false, error: 'Jurisdiction city is required.' };
  }
  return { valid: true };
}

export function validateFeedbackReview(input: {
  authorName: string;
  rating: number;
  headline: string;
  comment: string;
  propertyType: PremisesType;
}): { valid: boolean; error?: string } {
  if (input.authorName.trim().length < 2) {
    return { valid: false, error: 'Please enter your name.' };
  }
  if (!Number.isFinite(input.rating) || input.rating < 1 || input.rating > 5) {
    return { valid: false, error: 'Rating must be between 1 and 5 stars.' };
  }
  if (input.headline.trim().length < 4) {
    return { valid: false, error: 'Please enter a short review headline (min 4 characters).' };
  }
  if (input.comment.trim().length < 10) {
    return { valid: false, error: 'Please share at least 10 characters of feedback.' };
  }
  return { valid: true };
}

export function canAccessRoleView(params: {
  requestedRole: UserRole;
  currentEmail: string;
  bootstrapAdminEmail: string;
  isAuthenticated?: boolean;
  userRole?: UserRole;
  isLiveAuth: boolean;
  isLiveAdminDoc: boolean;
  adminRequests: AdminRegistrationRequest[];
}): { allowed: boolean; reason?: string } {
  // Pre-login lock: when authentication state is explicitly false, workspace views are blocked
  if (params.isAuthenticated === false) {
    return {
      allowed: false,
      reason: 'Register first or sign in to access the secured Workspace.',
    };
  }

  // Post-login role isolation: non-admin users cannot enter other role views
  if (params.userRole && params.userRole !== 'admin' && params.requestedRole !== params.userRole) {
    return {
      allowed: false,
      reason: `Secured role isolation: your ${params.userRole.toUpperCase()} account can only access the ${params.userRole.toUpperCase()} Workspace view.`,
    };
  }

  if (params.requestedRole !== 'admin') {
    return { allowed: true };
  }

  // Bootstrapped super-admin is always permitted when signed in as bootstrap email
  if (
    params.currentEmail &&
    params.currentEmail.toLowerCase() === params.bootstrapAdminEmail.toLowerCase()
  ) {
    return { allowed: true };
  }

  if (params.isLiveAuth && params.isLiveAdminDoc) {
    return { allowed: true };
  }

  // Check if an admin has approved this user's admin-side registration request
  const matchingApproved = params.adminRequests.some(
    (req) =>
      req.applicantEmail.toLowerCase() === params.currentEmail.toLowerCase() &&
      req.status === 'approved'
  );
  if (matchingApproved) {
    return { allowed: true };
  }

  const pendingReq = params.adminRequests.find(
    (req) =>
      req.applicantEmail.toLowerCase() === params.currentEmail.toLowerCase() &&
      req.status === 'pending_approval'
  );

  return {
    allowed: false,
    reason: pendingReq
      ? `Your ${pendingReq.requestedSubRole} registration is awaiting confirmation by an existing Platform Admin.`
      : 'Admin Desk is secured. Submit an Admin-side staff registration and await Admin confirmation.',
  };
}

export function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

export function normalizeIdentityRef(ref: string): string {
  return ref.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

const GENERIC_KYC_REFS = new Set(['', 'KYCPENDING', 'TITLEPENDING', 'NA', 'NONE', 'PENDING']);

export function validateUniqueRegistration(
  candidate: {
    email: string;
    phone: string;
    kycRef?: string;
    authUid?: string;
  },
  existingAccounts: RegisteredAccount[],
  existingAdminRequests: AdminRegistrationRequest[] = []
): { valid: boolean; error?: string; conflictField?: 'email' | 'phone' | 'kycRef' | 'authUid' } {
  const emailNorm = candidate.email.trim().toLowerCase();
  const phoneNorm = normalizePhoneDigits(candidate.phone);
  const kycNorm = normalizeIdentityRef(candidate.kycRef || '');
  const uidNorm = candidate.authUid?.trim() || '';

  for (const acc of existingAccounts) {
    if (acc.email.trim().toLowerCase() === emailNorm) {
      return {
        valid: false,
        conflictField: 'email',
        error:
          'An account with this email address already exists. Sign in with your existing credentials instead of creating duplicate accounts.',
      };
    }
    if (phoneNorm.length >= 8 && normalizePhoneDigits(acc.phone) === phoneNorm) {
      return {
        valid: false,
        conflictField: 'phone',
        error:
          'This mobile/WhatsApp number is already linked to a registered account. Duplicate accounts using the same identity data are blocked.',
      };
    }
    const existingKyc = normalizeIdentityRef(acc.kycRef || '');
    if (kycNorm.length >= 5 && !GENERIC_KYC_REFS.has(kycNorm) && existingKyc === kycNorm) {
      return {
        valid: false,
        conflictField: 'kycRef',
        error:
          'This Aadhaar / Passport / Property Title KYC reference has already been used by an existing registered account.',
      };
    }
    if (uidNorm && acc.authUid && acc.authUid === uidNorm) {
      return {
        valid: false,
        conflictField: 'authUid',
        error:
          'This authentication ID has already registered an active profile. Sign in with your existing account.',
      };
    }
  }

  for (const adm of existingAdminRequests) {
    if (adm.applicantEmail.trim().toLowerCase() === emailNorm) {
      return {
        valid: false,
        conflictField: 'email',
        error:
          'This email is already registered in the Admin/Paralegal verification queue.',
      };
    }
    if (phoneNorm.length >= 8 && normalizePhoneDigits(adm.phone) === phoneNorm) {
      return {
        valid: false,
        conflictField: 'phone',
        error:
          'This phone number is already associated with an Admin staff registration.',
      };
    }
  }

  return { valid: true };
}

export function isSafeHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 500) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isDeveloperEmail(
  email: string | null | undefined,
  developerEmail = 'zsarfreelance@gmail.com'
): boolean {
  return Boolean(email && email.trim().toLowerCase() === developerEmail.toLowerCase());
}

export function canProceedWithChecklist(items: boolean[]): {
  ready: boolean;
  remainingCount: number;
} {
  const remainingCount = items.filter((checked) => !checked).length;
  return {
    ready: remainingCount === 0,
    remainingCount,
  };
}

export function validateAdvertiserAdInput(input: {
  advertiserName: string;
  headline: string;
  description: string;
  targetUrl: string;
  ctaLabel: string;
  placement: AdPlacement;
  imageUrl?: string;
}): { valid: boolean; error?: string } {
  if (input.advertiserName.trim().length < 2 || input.advertiserName.trim().length > 80) {
    return { valid: false, error: 'Advertiser / brand name must be 2–80 characters.' };
  }
  if (input.headline.trim().length < 4 || input.headline.trim().length > 120) {
    return { valid: false, error: 'Ad headline must be 4–120 characters.' };
  }
  if (input.description.trim().length < 8 || input.description.trim().length > 260) {
    return { valid: false, error: 'Ad copy description must be 8–260 characters.' };
  }
  if (!isSafeHttpUrl(input.targetUrl)) {
    return { valid: false, error: 'Paste a valid advertiser destination URL starting with https:// or http://.' };
  }
  if (input.imageUrl && input.imageUrl.trim().length > 0 && !isSafeHttpUrl(input.imageUrl)) {
    return { valid: false, error: 'Banner image URL must be empty or a valid https:// / http:// image link.' };
  }
  if (input.ctaLabel.trim().length < 2 || input.ctaLabel.trim().length > 32) {
    return { valid: false, error: 'CTA button label must be 2–32 characters.' };
  }
  return { valid: true };
}

export function validateBusinessInquiryInput(input: {
  contactName: string;
  companyName: string;
  email: string;
  phone: string;
  category: BusinessPartnerCategory;
  targetSection: string;
  message: string;
}): { valid: boolean; error?: string } {
  if (input.contactName.trim().length < 2) {
    return { valid: false, error: 'Contact person full name is required.' };
  }
  if (input.companyName.trim().length < 2) {
    return { valid: false, error: 'Firm / brand / agency name is required.' };
  }
  if (!input.email.includes('@') || input.email.trim().length < 5) {
    return { valid: false, error: 'Valid business email address is required.' };
  }
  if (normalizePhoneDigits(input.phone).length < 8) {
    return { valid: false, error: 'Valid contact phone / WhatsApp number is required.' };
  }
  if (input.message.trim().length < 10) {
    return { valid: false, error: 'Please describe your sponsorship, ad placement, or portfolio inquiry (min 10 characters).' };
  }
  return { valid: true };
}

export function calculateIndianStampDuty(input: StampDutyInput): StampDutyResult {
  const months = Math.max(1, Math.min(120, Math.round(Number(input.tenureMonths) || 11)));
  const monthlyRent = Math.max(0, Number(input.monthlyRentInr) || 0);
  const refundableDep = Math.max(0, Number(input.refundableDepositInr) || 0);
  const nonRefundableDep = Math.max(0, Number(input.nonRefundableDepositInr) || 0);

  const totalRent = monthlyRent * months;
  const years = months / 12;
  const avgAnnualRent = totalRent / Math.max(1, years);
  const compulsoryRegistration = input.state === 'Maharashtra' || months >= 12;

  let stampDutyInr = 0;
  let registrationFeeInr = 0;
  let dhcHandlingInr = 0;
  let taxableBaseInr = totalRent + nonRefundableDep;
  let formulaSummary = '';
  let statuteReference = '';
  let competentPortal = 'SHCIL e-Stamping / State IGRS';
  const advisoryNotes: string[] = [];
  const entitiesUsed: StampDutyEntity[] = [];
  const calculationSteps: StampDutyStep[] = [];

  entitiesUsed.push(
    {
      label: 'Monthly Rent / License Fee',
      value: formatInr(monthlyRent),
      lawNote: 'Periodic consideration payable directly between licensee and licensor',
    },
    {
      label: 'Tenure Duration',
      value: `${months} month${months === 1 ? '' : 's'} (${years.toFixed(2)} yrs)`,
      lawNote: months >= 12 ? 'Triggers Sec. 17(1)(d) Registration Act (except short-term exemption)' : 'Under 12-month Leave & License threshold',
    },
    {
      label: 'Refundable Security Deposit',
      value: formatInr(refundableDep),
      lawNote: input.state === 'Maharashtra' ? 'Taxed via 10% p.a. notional simple interest' : 'Included under state advance/security covenant rules',
    },
    {
      label: 'Non-Refundable Deposit / Premium',
      value: formatInr(nonRefundableDep),
      lawNote: 'Added at 100% value to the statutory taxable consideration',
    },
    {
      label: 'Premises & Locality Class',
      value: `${input.propertyCategory} · ${input.localityTier}`,
      lawNote: 'Governs municipal vs gram-panchayat registration slab and residential caps',
    }
  );

  switch (input.state) {
    case 'Maharashtra': {
      // Article 36A Maharashtra Stamp Act (<=60m Leave & License):
      // 0.25% of (Total Rent + Non-refundable deposit + 10% p.a. notional simple interest on refundable deposit)
      const notionalInterest = Math.round(refundableDep * 0.1 * years);
      taxableBaseInr = totalRent + nonRefundableDep + notionalInterest;
      const rawDuty = Math.round(taxableBaseInr * 0.0025);
      stampDutyInr = Math.max(100, Math.ceil(rawDuty / 100) * 100);
      registrationFeeInr = input.localityTier === 'Urban / Metro' ? 1000 : 500;
      dhcHandlingInr = 300;
      competentPortal = 'IGR Maharashtra e-Filing & GRAS e-Challan';
      formulaSummary = `0.25% × (₹${totalRent.toLocaleString('en-IN')} rent + ₹${nonRefundableDep.toLocaleString('en-IN')} non-ref + ₹${notionalInterest.toLocaleString('en-IN')} notional 10% p.a. deposit interest)`;
      statuteReference = 'Maharashtra Stamp Act Art. 36A (as amended Dec 2026) & Maharashtra Rent Control Act Sec. 55';
      entitiesUsed.push({
        label: '10% p.a. Notional Deposit Interest',
        value: formatInr(notionalInterest),
        lawNote: 'Art. 36A deems 10% p.a. simple interest on refundable deposit for period in years',
      });
      calculationSteps.push(
        {
          step: 1,
          title: 'Compute Deemed Taxable Consideration',
          detail: `Total License Fee (${formatInr(totalRent)}) + Non-Refundable Premium (${formatInr(nonRefundableDep)}) + 10% p.a. Notional Deposit Interest (${formatInr(notionalInterest)}).`,
          amountInr: taxableBaseInr,
        },
        {
          step: 2,
          title: 'Apply Art. 36A Flat 0.25% Stamp Duty',
          detail: `0.25% of ${formatInr(taxableBaseInr)} = ${formatInr(rawDuty)}, rounded upward to the next ₹100 (minimum ₹100). Note: >60 months converts to Art. 36 Lease rates.`,
          amountInr: stampDutyInr,
        },
        {
          step: 3,
          title: 'Add Statutory Registration & DHC Charges',
          detail: `${input.localityTier === 'Urban / Metro' ? 'Municipal Corporation urban slab ₹1,000' : 'Gram Panchayat rural slab ₹500'} + ₹300 Document Handling Charges (DHC) via GRAS.`,
          amountInr: registrationFeeInr + dhcHandlingInr,
        }
      );
      advisoryNotes.push('Registration is compulsory in Maharashtra regardless of tenure (Sec. 55 Maharashtra Rent Control Act).');
      advisoryNotes.push('Under-stamping attracts 2% per month statutory penalty under Section 34 of the Maharashtra Stamp Act.');
      break;
    }
    case 'Karnataka': {
      // Karnataka Stamp Act, 1957 Art. 30 (incl. 2024/2025 e-Stamping digital amendments)
      competentPortal = 'Kaveri 2.0 & Sec. 10 Digital e-Stamping';
      if (months <= 12) {
        taxableBaseInr = Math.round(avgAnnualRent + refundableDep + nonRefundableDep);
        const rawDuty = Math.max(100, Math.round(taxableBaseInr * 0.005));
        stampDutyInr = input.propertyCategory === 'Residential / PG' ? Math.min(500, rawDuty) : rawDuty;
        registrationFeeInr = months === 12 ? Math.max(500, Math.round(taxableBaseInr * 0.01)) : 0;
        formulaSummary =
          input.propertyCategory === 'Residential / PG'
            ? `0.5% × (Avg Annual Rent + Deposit + Premium), capped at ₹500 for <= 1 yr Residential`
            : `0.5% × (Avg Annual Rent + Deposit + Premium) for <= 1 yr Commercial`;
        calculationSteps.push(
          {
            step: 1,
            title: 'Aggregate Annual Rent & Advance Deposit',
            detail: `Avg Annual Rent (${formatInr(Math.round(avgAnnualRent))}) + Refundable Deposit (${formatInr(refundableDep)}) + Premium (${formatInr(nonRefundableDep)}).`,
            amountInr: taxableBaseInr,
          },
          {
            step: 2,
            title: 'Apply Art. 30 (<= 1 Year) 0.5% Rate',
            detail:
              input.propertyCategory === 'Residential / PG'
                ? `Calculated 0.5% (${formatInr(rawDuty)}) capped by statutory ₹500 residential ceiling.`
                : `Commercial unit <= 1 yr carries 0.5% without the ₹500 residential ceiling.`,
            amountInr: stampDutyInr,
          },
          {
            step: 3,
            title: 'Sub-Registrar Fee Assessment',
            detail:
              months < 12
                ? 'Optional registration for <= 11 months (Kaveri 2.0 Sec. 10 digital e-stamp sufficient).'
                : '12-month instrument uses 1% Registration Fee on Kaveri 2.0.',
            amountInr: registrationFeeInr,
          }
        );
      } else {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep + refundableDep);
        stampDutyInr = Math.max(500, Math.round(taxableBaseInr * 0.01));
        registrationFeeInr = Math.max(500, Math.round(taxableBaseInr * 0.01));
        formulaSummary = `1% Stamp Duty + 1% Registration Fee on Avg Annual Rent & Deposit (1–10 Years)`;
        calculationSteps.push(
          {
            step: 1,
            title: 'Compute Annualized Lease Value + Advance',
            detail: `Avg Annual Rent (${formatInr(Math.round(avgAnnualRent))}) + Deposits & Premiums (${formatInr(refundableDep + nonRefundableDep)}).`,
            amountInr: taxableBaseInr,
          },
          {
            step: 2,
            title: 'Apply Art. 30 Multi-Year Slab (1%)',
            detail: '1% Stamp Duty for 1–10 year terms (2% applies 10–20 yrs; 3% for 20–30 yrs).',
            amountInr: stampDutyInr,
          },
          {
            step: 3,
            title: 'Add Compulsory 1% Registration Fee',
            detail: 'Compulsory Kaveri 2.0 Sub-Registrar presentation under Sec. 17.',
            amountInr: registrationFeeInr,
          }
        );
      }
      statuteReference = 'Karnataka Stamp Act, 1957 (Art. 30) & Karnataka Stamp Amendment Acts 2024–2025';
      advisoryNotes.push(months <= 11 ? 'Aadhaar e-Sign and Sec. 10 digital e-Stamping via Kaveri 2.0 eliminate physical franking delays.' : 'Compulsory Sub-Registrar registration for leases of 12 months or longer.');
      break;
    }
    case 'Delhi': {
      competentPortal = 'DORIS Delhi & SHCIL e-Stamping';
      if (months <= 11) {
        taxableBaseInr = totalRent;
        stampDutyInr = 100;
        registrationFeeInr = 0;
        formulaSummary = `₹100 SHCIL Non-Judicial e-Stamp Paper (nominal <= 11 months)`;
        calculationSteps.push(
          { step: 1, title: 'Assess Short-Term Leave & License (< 12 Months)', detail: `Total Rent = ${formatInr(totalRent)}. Exempt from Sec. 17 compulsory SRO registration.`, amountInr: totalRent },
          { step: 2, title: 'Apply Standard ₹100 e-Stamp Rate', detail: 'Executed on ₹100 SHCIL e-Stamp paper with witness attestation.', amountInr: 100 }
        );
      } else if (months <= 60) {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
        stampDutyInr = Math.max(500, Math.round(taxableBaseInr * 0.02)) + Math.round(refundableDep * 0.01);
        registrationFeeInr = 1100;
        dhcHandlingInr = 100;
        formulaSummary = `2% of Avg Annual Rent (+ 1% security deposit covenant) + ₹1,100 Reg Fee + ₹100 Pasting`;
        calculationSteps.push(
          { step: 1, title: 'Compute Average Annual Rent Base', detail: `${formatInr(Math.round(avgAnnualRent))} Avg Annual Rent + ${formatInr(nonRefundableDep)} premium.`, amountInr: taxableBaseInr },
          { step: 2, title: 'Apply Art. 35 (1–5 Year) 2% Duty', detail: `2% of annual base + 1% refundable security deposit covenant (${formatInr(refundableDep)}).`, amountInr: stampDutyInr },
          { step: 3, title: 'Add DORIS Registration & Pasting Fee', detail: 'Flat ₹1,100 registration + ₹100 pasting charge at Delhi Sub-Registrar.', amountInr: 1200 }
        );
      } else {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
        stampDutyInr = Math.max(1000, Math.round(taxableBaseInr * 0.03)) + Math.round(refundableDep * 0.01);
        registrationFeeInr = 1100;
        dhcHandlingInr = 100;
        formulaSummary = `3% of Avg Annual Rent (5–10 yr term) + ₹1,100 Reg Fee + ₹100 Pasting`;
        calculationSteps.push(
          { step: 1, title: 'Compute Average Annual Rent Base', detail: `${formatInr(Math.round(avgAnnualRent))} Avg Annual Rent + ${formatInr(nonRefundableDep)} premium.`, amountInr: taxableBaseInr },
          { step: 2, title: 'Apply Art. 35 (5–10 Year) 3% Duty', detail: '3% of Avg Annual Rent (+ 1% security deposit covenant). Beyond 10 years rises to 6%.', amountInr: stampDutyInr },
          { step: 3, title: 'Add DORIS Registration & Pasting Fee', detail: 'Flat ₹1,100 registration + ₹100 pasting fee.', amountInr: 1200 }
        );
      }
      statuteReference = 'Indian Stamp (Delhi Amendment) Act Art. 35 (as amended Dec 2026) & DORIS';
      advisoryNotes.push('Delhi Police Suraksha KYC verification is mandatory under BNS Sec. 223 in addition to SHCIL e-Stamp.');
      break;
    }
    case 'Tamil Nadu': {
      // TNREGINET STAR 3.0: 1% on Total Rent + Deposit/Advance (stamp duty capped at ₹20,000; Reg fee 1% capped at ₹40,000 if >=12m)
      competentPortal = 'TNREGINET STAR 3.0 & TN Rent Authority Portal';
      taxableBaseInr = totalRent + refundableDep + nonRefundableDep;
      stampDutyInr = Math.min(20000, Math.max(100, Math.round(taxableBaseInr * 0.01)));
      registrationFeeInr =
        months >= 12 ? Math.min(40000, Math.max(200, Math.round(taxableBaseInr * 0.01))) : 0;
      formulaSummary = `1% × (Total Rent + Deposit) capped at ₹20,000${months >= 12 ? ' + 1% Reg Fee (capped ₹40,000)' : ''}`;
      statuteReference = 'Tamil Nadu Stamp Act Art. 35 & TNRRRLT Act, 2017 (STAR 3.0)';
      calculationSteps.push(
        { step: 1, title: 'Total Consideration + Security Advance', detail: `Total Rent (${formatInr(totalRent)}) + Refundable Deposit (${formatInr(refundableDep)}) + Premium (${formatInr(nonRefundableDep)}).`, amountInr: taxableBaseInr },
        { step: 2, title: 'Apply Art. 35 1% Stamp Duty (Cap ₹20,000)', detail: 'Flat 1% across term up to statutory ₹20,000 ceiling.', amountInr: stampDutyInr },
        { step: 3, title: 'Assess Registration & Rent Authority Filing', detail: months >= 12 ? 'Compulsory 1% Registration Fee (capped ₹40,000) under STAR 3.0.' : 'Optional SRO reg for <12m, but TNRRRLT online authority registration is mandatory.', amountInr: registrationFeeInr }
      );
      advisoryNotes.push('Under the TNRRRLT Act, ALL written rental agreements in Tamil Nadu must be registered with the Rent Authority portal regardless of tenure.');
      break;
    }
    case 'Telangana': {
      competentPortal = 'IGRS Telangana Portal';
      if (months < 12) {
        taxableBaseInr = totalRent;
        stampDutyInr = Math.max(50, Math.round(totalRent * 0.004));
        registrationFeeInr = 0;
        formulaSummary = `0.4% × Total Rent for < 12 months (minimum ₹50)`;
        calculationSteps.push(
          { step: 1, title: 'Calculate Total Term Rent', detail: `${months} months × ${formatInr(monthlyRent)} = ${formatInr(totalRent)}.`, amountInr: totalRent },
          { step: 2, title: 'Apply Art. 31 Short-Term 0.4% Rate', detail: '0.4% of total license fee (< 1 year), minimum ₹50.', amountInr: stampDutyInr }
        );
      } else {
        const rate = input.propertyCategory === 'Commercial' ? 0.01 : 0.005;
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
        stampDutyInr = Math.max(500, Math.round(taxableBaseInr * rate));
        registrationFeeInr = Math.max(1000, Math.round(taxableBaseInr * 0.002));
        formulaSummary = `${rate * 100}% of Avg Annual Rent (${input.propertyCategory}) + 0.2% Reg Fee (min ₹1,000)`;
        calculationSteps.push(
          { step: 1, title: 'Compute Avg Annual Rent + Premium', detail: `Avg Annual Rent ${formatInr(Math.round(avgAnnualRent))} + Premium ${formatInr(nonRefundableDep)}.`, amountInr: taxableBaseInr },
          { step: 2, title: `Apply Art. 31 (${rate * 100}%) Stamp Duty`, detail: `${input.propertyCategory} multi-year slab on annualized consideration.`, amountInr: stampDutyInr },
          { step: 3, title: 'Add IGRS Telangana Registration Fee', detail: '0.2% registration charge (minimum ₹1,000).', amountInr: registrationFeeInr }
        );
      }
      statuteReference = 'Telangana Stamp Act Art. 31 & IGRS Telangana';
      break;
    }
    case 'Uttar Pradesh': {
      // UP Govt Concession Rent Slabs (Indian Stamp Act Sec. 9 UP Notification 2025-2026)
      competentPortal = 'IGRSUP & SHCIL e-Stamping';
      taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
      if (taxableBaseInr <= 200000) {
        stampDutyInr = months <= 12 ? 500 : months <= 60 ? 1500 : 2000;
        formulaSummary = `UP Sec. 9 Rent Slab (<= ₹2,00,000/yr): fixed ₹${stampDutyInr.toLocaleString('en-IN')} (${months <= 12 ? '<=1 yr' : months <= 60 ? '1–5 yrs' : '5–10 yrs'})`;
      } else if (taxableBaseInr <= 600000) {
        stampDutyInr = months <= 12 ? 1500 : months <= 60 ? 4500 : 7500;
        formulaSummary = `UP Sec. 9 Rent Slab (₹2L–₹6L/yr): fixed ₹${stampDutyInr.toLocaleString('en-IN')} (${months <= 12 ? '<=1 yr' : months <= 60 ? '1–5 yrs' : '5–10 yrs'})`;
      } else if (taxableBaseInr <= 1000000) {
        stampDutyInr = months <= 12 ? 2500 : months <= 60 ? 10000 : 13000;
        formulaSummary = `UP Sec. 9 Rent Slab (₹6L–₹10L/yr): fixed ₹${stampDutyInr.toLocaleString('en-IN')} (${months <= 12 ? '<=1 yr' : months <= 60 ? '1–5 yrs' : '5–10 yrs'})`;
      } else {
        const rate = months <= 11 ? 0.01 : 0.02;
        stampDutyInr = Math.round(taxableBaseInr * rate);
        formulaSummary = `Above ₹10L/yr rent threshold: ${rate * 100}% on Avg Annual Rent (${months <= 11 ? 'short-term' : 'registered >=12m'})`;
      }
      registrationFeeInr = months >= 12 ? Math.max(1000, Math.round(taxableBaseInr * 0.01)) : 0;
      statuteReference = 'Indian Stamp Act Sec. 9 (UP Rent Slab Concession 2025–2026) & UP Urban Tenancy Act';
      calculationSteps.push(
        { step: 1, title: 'Determine Annualized Rent Tier', detail: `Avg Annual Rent + Non-Ref Deposit = ${formatInr(taxableBaseInr)}/yr over ${months} months.`, amountInr: taxableBaseInr },
        { step: 2, title: 'Apply UP Reduced Flat Rent Slab (up to ₹10L/yr)', detail: formulaSummary, amountInr: stampDutyInr },
        { step: 3, title: 'Add IGRSUP Registration Fee (>= 12 Months)', detail: months >= 12 ? '1% registration fee (min ₹1,000) for compulsory Sub-Registrar execution.' : 'Registration optional for <= 11 months.', amountInr: registrationFeeInr }
      );
      advisoryNotes.push('UP slashed proportional ad-valorem stamp duty up to ₹10L annual rent to flat bracket slabs to encourage written registration.');
      break;
    }
    case 'Gujarat': {
      competentPortal = 'GARVI Gujarat & SHCIL e-Stamping';
      if (months < 12) {
        taxableBaseInr = totalRent;
        stampDutyInr = input.propertyCategory === 'Commercial' ? 1000 : 500;
        registrationFeeInr = 0;
        formulaSummary = `Fixed ₹${stampDutyInr} for < 12 months (${input.propertyCategory})`;
        calculationSteps.push(
          { step: 1, title: 'Confirm Tenure < 12 Months', detail: 'Exempt from compulsory registration under Sec. 17 Registration Act.', amountInr: totalRent },
          { step: 2, title: 'Apply Fixed Art. 30 Short-Term Rate', detail: `Fixed ₹500 (Residential) or ₹1,000 (Commercial).`, amountInr: stampDutyInr }
        );
      } else {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
        const rate = months <= 60 ? 0.01 : 0.02;
        const floorDuty = input.propertyCategory === 'Commercial' ? 5000 : months <= 60 ? 1000 : 10000;
        stampDutyInr = Math.max(floorDuty, Math.round(taxableBaseInr * rate));
        registrationFeeInr = Math.max(500, Math.round(taxableBaseInr * 0.01));
        formulaSummary = `${rate * 100}% of Avg Annual Rent (min ${formatInr(floorDuty)}) + 1% Reg Fee`;
        calculationSteps.push(
          { step: 1, title: 'Compute Avg Annual Rent + Premium', detail: `${formatInr(Math.round(avgAnnualRent))} + ${formatInr(nonRefundableDep)}.`, amountInr: taxableBaseInr },
          { step: 2, title: `Apply Art. 30 (${rate * 100}%) Rate`, detail: `Subject to statutory floor of ${formatInr(floorDuty)}.`, amountInr: stampDutyInr },
          { step: 3, title: 'Add GARVI Registration Fee (1%)', detail: 'Minimum ₹500 for registered multi-year leases.', amountInr: registrationFeeInr }
        );
      }
      statuteReference = 'Gujarat Stamp Act Art. 30 & GARVI e-Registration';
      break;
    }
    default: {
      taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
      stampDutyInr = months <= 11 ? 100 : Math.max(500, Math.round(taxableBaseInr * 0.02));
      registrationFeeInr = months >= 12 ? 1100 : 0;
      formulaSummary = months <= 11 ? 'Standard ₹100 Non-Judicial Stamp Paper' : '2% Avg Annual Rent (Indian Stamp Act baseline) + ₹1,100 Reg';
      statuteReference = 'Indian Stamp Act, 1899 & Registration Act, 1908 Sec. 17(1)(d)';
      calculationSteps.push(
        { step: 1, title: 'Compute Baseline Annual Consideration', detail: `Avg Annual Rent + Premium = ${formatInr(taxableBaseInr)}.`, amountInr: taxableBaseInr },
        { step: 2, title: 'Apply Baseline Duty Slab', detail: formulaSummary, amountInr: stampDutyInr },
        { step: 3, title: 'Sub-Registrar Charge', detail: months >= 12 ? 'Compulsory registration >= 12 months.' : 'Optional for <= 11 months.', amountInr: registrationFeeInr }
      );
      break;
    }
  }

  if (input.propertyCategory === 'Commercial' && input.state !== 'Maharashtra' && months >= 12) {
    advisoryNotes.push('Commercial leases >= ₹50,000/month may attract GST or Sec. 194-I / NRI Sec. 195 TDS checks.');
  }

  const instrumentRequired: StampDutyResult['instrumentRequired'] =
    input.state === 'Maharashtra'
      ? 'Leave & License (Compulsory e-Registration)'
      : months >= 12
      ? 'Registered Lease (Sec. 17 Registration Act)'
      : 'Leave & License / Short-Term Rental Agreement';

  return {
    state: input.state,
    instrumentRequired,
    compulsoryRegistration,
    stampDutyInr,
    registrationFeeInr,
    dhcHandlingInr,
    totalStatutoryCostInr: stampDutyInr + registrationFeeInr + dhcHandlingInr,
    taxableBaseInr,
    formulaSummary,
    statuteReference,
    effectiveAsOf: 'December 2026',
    competentPortal,
    legalConsultationNote:
      'Figures reflect statutory rules as amended up to December 2026 for guidance only. Always consult our NivasDirect Paralegal Team (Sarfaraz Qureshi, Bandra East), your own advocate/lawyer, or contact zsarfreelance@gmail.com (+91 8108470961) before purchasing e-Stamp paper or paying GRAS/SRO challans.',
    entitiesUsed,
    calculationSteps,
    advisoryNotes,
  };
}

export function buildUserExportPayload(params: {
  role: UserRole;
  userId: string;
  userName: string;
  userEmail: string;
  listings: Listing[];
  deals: Deal[];
  messages: DealMessage[];
  documents: DealDocument[];
  requests: DealRequest[];
  payments: PaymentEntry[];
  depositOps: DepositOperation[];
  formSubmissions: PropertyFormSubmission[];
  reminders: ReminderAlert[];
  checklist: AcceptanceChecklistState;
}) {
  const scopedDeals =
    params.role === 'admin'
      ? params.deals
      : params.deals.filter((d) =>
          params.role === 'owner'
            ? Boolean(params.userId) && d.ownerId === params.userId
            : Boolean(params.userId) && d.tenantId === params.userId
        );
  const dealIds = new Set(scopedDeals.map((d) => d.id));

  return {
    exportedAt: new Date().toISOString(),
    statuteNotice: 'Exported under DPDP Act, 2023 Section 11 Right to Access Personal Data',
    account: {
      uid: params.userId,
      role: params.role,
      displayName: params.userName,
      email: params.userEmail,
    },
    acceptanceChecklist: params.checklist,
    ownedListings:
      params.role === 'admin'
        ? params.listings
        : params.role === 'owner'
        ? params.listings.filter((l) => Boolean(params.userId) && l.ownerId === params.userId)
        : [],
    deals: scopedDeals,
    messages: params.messages.filter((m) => dealIds.has(m.dealId)),
    documents: params.documents.filter((d) => dealIds.has(d.dealId)),
    requests: params.requests.filter((r) => dealIds.has(r.dealId)),
    payments: params.payments.filter((p) => dealIds.has(p.dealId)),
    depositOperations: params.depositOps.filter((op) => dealIds.has(op.dealId)),
    statutoryForms: params.formSubmissions.filter((f) => dealIds.has(f.dealId)),
    reminders:
      params.role === 'admin'
        ? params.reminders
        : params.reminders.filter((r) => dealIds.has(r.dealId) || r.userId === params.userId),
  };
}

export interface ComputedReminder {
  dealId: string;
  propertyTitle: string;
  kind: 'Rent Due Reminder' | 'Lease Renewal Window' | 'NRI TDS Compliance';
  dueDate: string;
  daysUntil: number;
  summary: string;
}

export function computeUpcomingReminders(deals: Deal[], referenceDateIso: string): ComputedReminder[] {
  const refDate = new Date(referenceDateIso);
  if (Number.isNaN(refDate.getTime())) return [];

  const reminders: ComputedReminder[] = [];

  for (const deal of deals) {
    if (deal.status === 'terminated_closed') continue;

    // 1. Next Rent Due Date calculation
    const year = refDate.getUTCFullYear();
    const month = refDate.getUTCMonth();
    let candidate = new Date(Date.UTC(year, month, deal.rentDueDay));
    if (candidate.getTime() < refDate.getTime() - 86400000) {
      candidate = new Date(Date.UTC(year, month + 1, deal.rentDueDay));
    }
    const diffDaysRent = Math.ceil((candidate.getTime() - refDate.getTime()) / 86400000);
    if (diffDaysRent >= 0 && diffDaysRent <= 10) {
      reminders.push({
        dealId: deal.id,
        propertyTitle: deal.propertyTitle,
        kind: 'Rent Due Reminder',
        dueDate: candidate.toISOString().slice(0, 10),
        daysUntil: diffDaysRent,
        summary: `Monthly rent of ${formatInr(deal.monthlyRentInr)} due directly to owner (non-escrow tracking).`,
      });
    }

    // 2. Lease Renewal / Termination Notice Window (within 45 days of endDate)
    const endDate = new Date(deal.endDate);
    if (!Number.isNaN(endDate.getTime())) {
      const diffDaysEnd = Math.ceil((endDate.getTime() - refDate.getTime()) / 86400000);
      if (diffDaysEnd >= 0 && diffDaysEnd <= 45) {
        reminders.push({
          dealId: deal.id,
          propertyTitle: deal.propertyTitle,
          kind: 'Lease Renewal Window',
          dueDate: deal.endDate,
          daysUntil: diffDaysEnd,
          summary: `Leave & License expires in ${diffDaysEnd} days. Delegate renewal or termination notice to Admin Desk.`,
        });
      }
    }

    // 3. NRI TDS Section 195 reminder
    if (deal.isNRIOwner) {
      reminders.push({
        dealId: deal.id,
        propertyTitle: deal.propertyTitle,
        kind: 'NRI TDS Compliance',
        dueDate: candidate.toISOString().slice(0, 10),
        daysUntil: diffDaysRent,
        summary: 'NRI landlord: remit rent to NRO account and apply Sec. 195 TDS / Sec. 197 LDC compliance.',
      });
    }
  }

  return reminders.sort((a, b) => a.daysUntil - b.daysUntil);
}

const DEAL_STAGE_ORDER: DealStatus[] = [
  'delegated_to_admin',
  'tenant_verification',
  'drafting_deed',
  'biometric_registration',
  'active_registered',
  'notice_served',
  'terminated_closed',
];

export function canAdvanceDealStatus(
  role: UserRole,
  currentStatus: DealStatus,
  nextStatus: DealStatus
): boolean {
  if (currentStatus === nextStatus) return false;
  if (role === 'admin') {
    return DEAL_STAGE_ORDER.includes(nextStatus);
  }
  if ((role === 'owner' || role === 'tenant') && currentStatus === 'active_registered' && nextStatus === 'notice_served') {
    return true;
  }
  return false;
}

export const DEAL_STATUS_LABELS: Record<DealStatus, string> = {
  delegated_to_admin: 'Delegated to Admin',
  tenant_verification: 'Tenant Police Verification',
  drafting_deed: 'Drafting Leave & License',
  biometric_registration: 'Biometric & Stamp Duty',
  active_registered: 'Active & Handed Over',
  notice_served: 'Termination Notice Served',
  terminated_closed: 'Revoked & Closed',
};
