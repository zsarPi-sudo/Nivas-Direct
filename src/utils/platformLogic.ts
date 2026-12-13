import type {
  AcceptanceChecklistState,
  AdminRegistrationRequest,
  AdminSubRole,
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
  StampDutyInput,
  StampDutyResult,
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
  const advisoryNotes: string[] = [];

  switch (input.state) {
    case 'Maharashtra': {
      // Article 36A Maharashtra Stamp Act: 0.25% of (Total Rent + Non-refundable deposit + 10% p.a. simple notional interest on refundable deposit for term years)
      const notionalInterest = Math.round(refundableDep * 0.1 * years);
      taxableBaseInr = totalRent + nonRefundableDep + notionalInterest;
      const rawDuty = Math.round(taxableBaseInr * 0.0025);
      // Rounded up to nearest 100 or minimum 100
      stampDutyInr = Math.max(100, Math.ceil(rawDuty / 100) * 100);
      registrationFeeInr = input.localityTier === 'Urban / Metro' ? 1000 : 500;
      dhcHandlingInr = 300;
      formulaSummary = `0.25% × (₹${totalRent.toLocaleString('en-IN')} rent + ₹${nonRefundableDep.toLocaleString('en-IN')} non-ref + ₹${notionalInterest.toLocaleString('en-IN')} notional 10% p.a. deposit interest)`;
      statuteReference = 'Maharashtra Stamp Act Art. 36A & Maharashtra Rent Control Act Sec. 55';
      advisoryNotes.push('Registration is compulsory in Maharashtra regardless of tenure (even <= 11 months).');
      advisoryNotes.push('IGR e-Registration biometric submission incurs ₹300 DHC & GRAS e-challan.');
      break;
    }
    case 'Karnataka': {
      // Karnataka Stamp Act Article 30: up to 11m: 0.5% of (total rent + deposit), 1-10 yrs: 1% of avg annual rent (+ deposit/premium)
      if (months <= 11) {
        taxableBaseInr = totalRent + refundableDep + nonRefundableDep;
        stampDutyInr = Math.max(200, Math.round(taxableBaseInr * 0.005));
        registrationFeeInr = 0;
        formulaSummary = `0.5% × (Total Rent + Deposit) under 11-month concession (min ₹200)`;
      } else {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep + refundableDep * 0.5);
        stampDutyInr = Math.max(500, Math.round(taxableBaseInr * 0.01));
        registrationFeeInr = Math.max(500, Math.round(taxableBaseInr * 0.01));
        formulaSummary = `1% Stamp Duty + 1% Registration Fee on Avg Annual Rent & Premium (>= 12 months)`;
      }
      statuteReference = 'Karnataka Stamp Act, 1957 (Article 30) & Kaveri-2 e-Stamp Portal';
      advisoryNotes.push(months <= 11 ? 'Registration is optional for <= 11 months, but Aadhaar e-Sign/notarization is advised.' : 'Registration is compulsory for leases >= 12 months at Sub-Registrar.');
      break;
    }
    case 'Delhi': {
      // Delhi Indian Stamp Act: <=11 months nominal Rs. 100 e-stamp; 1-5 yrs: 2% of Avg Annual Rent (+ Rs 1,100 reg + Rs 100 pasting); >5-10 yrs: 3% of Avg Annual Rent
      if (months <= 11) {
        taxableBaseInr = totalRent;
        stampDutyInr = 100;
        registrationFeeInr = 0;
        formulaSummary = `₹100 SHCIL e-Stamp Paper (nominal for <= 11 months)`;
      } else if (months <= 60) {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
        stampDutyInr = Math.max(500, Math.round(taxableBaseInr * 0.02)) + Math.round(refundableDep * 0.01);
        registrationFeeInr = 1100;
        dhcHandlingInr = 100;
        formulaSummary = `2% of Avg Annual Rent (+ 1% security deposit covenant if registered) + ₹1,100 Reg Fee + ₹100 Pasting`;
      } else {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
        stampDutyInr = Math.max(1000, Math.round(taxableBaseInr * 0.03)) + Math.round(refundableDep * 0.01);
        registrationFeeInr = 1100;
        dhcHandlingInr = 100;
        formulaSummary = `3% of Avg Annual Rent (5–10 yr term) + ₹1,100 Reg Fee + ₹100 Pasting`;
      }
      statuteReference = 'Indian Stamp (Delhi Amendment) Act & DORIS / SHCIL e-Stamping';
      advisoryNotes.push('Delhi Police Suraksha KYC verification is mandatory in addition to stamp paper.');
      break;
    }
    case 'Tamil Nadu': {
      // TNREGINET: 1% of (Total Rent + Deposit/Advance) for < 30 years; Reg fee 1% capped at ₹40,000 for >=12m
      taxableBaseInr = totalRent + refundableDep + nonRefundableDep;
      stampDutyInr = Math.max(100, Math.round(taxableBaseInr * 0.01));
      registrationFeeInr =
        months >= 12 ? Math.min(40000, Math.max(200, Math.round(taxableBaseInr * 0.01))) : 0;
      formulaSummary = `1% × (Total Rent + Deposit)${months >= 12 ? ' + 1% Reg Fee (capped ₹40,000)' : ''}`;
      statuteReference = 'Tamil Nadu Stamp Act Art. 35 & TNRRRLT Act, 2017 Mandatory Authority Registration';
      advisoryNotes.push('Under TNRRRLT Act, ALL written rental agreements in Tamil Nadu must be registered with the Rent Authority portal regardless of tenure.');
      break;
    }
    case 'Telangana': {
      // Telangana: <12m: 0.4% of total rent (min Rs. 50); 1-5 yrs: 0.5% of avg annual rent; Reg 0.2% >= 12m (min 1000)
      if (months < 12) {
        taxableBaseInr = totalRent;
        stampDutyInr = Math.max(50, Math.round(totalRent * 0.004));
        registrationFeeInr = 0;
        formulaSummary = `0.4% × Total Rent for < 12 months (minimum ₹50)`;
      } else {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
        stampDutyInr = Math.max(500, Math.round(taxableBaseInr * 0.005));
        registrationFeeInr = Math.max(1000, Math.round(taxableBaseInr * 0.002));
        formulaSummary = `0.5% of Avg Annual Rent Stamp Duty + 0.2% Reg Fee (min ₹1,000)`;
      }
      statuteReference = 'Telangana Stamp Act & IGRS Telangana';
      break;
    }
    case 'Uttar Pradesh': {
      // UP IGRSUP slab structure by avg annual rent & tenure
      taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
      if (months <= 11) {
        stampDutyInr = taxableBaseInr <= 200000 ? 500 : Math.round(taxableBaseInr * 0.01);
        registrationFeeInr = 0;
        formulaSummary = `Slab Stamp Duty (₹500 up to ₹2L/yr) for <= 11 months`;
      } else {
        const slabDuty =
          taxableBaseInr <= 200000
            ? months <= 24
              ? 2000
              : 3000
            : Math.round(taxableBaseInr * 0.02);
        stampDutyInr = slabDuty;
        registrationFeeInr = Math.max(1000, Math.round(taxableBaseInr * 0.01));
        formulaSummary = `IGRSUP Slab / 2% on Avg Annual Rent + 1% Reg Fee (>= 12 months)`;
      }
      statuteReference = 'Indian Stamp (UP Amendment) Act Art. 35 & IGRSUP Rent Control';
      break;
    }
    case 'Gujarat': {
      if (months < 12) {
        taxableBaseInr = totalRent;
        stampDutyInr = input.propertyCategory === 'Commercial' ? 1000 : 500;
        registrationFeeInr = 0;
        formulaSummary = `Fixed ₹${stampDutyInr} for < 12 months (${input.propertyCategory})`;
      } else {
        taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
        const rate = months <= 60 ? 0.01 : 0.02;
        stampDutyInr = Math.max(months <= 60 ? 1000 : 10000, Math.round(taxableBaseInr * rate));
        registrationFeeInr = Math.max(500, Math.round(taxableBaseInr * 0.01));
        formulaSummary = `${rate * 100}% of Avg Annual Rent + 1% Reg Fee (GARVI Gujarat)`;
      }
      statuteReference = 'Gujarat Stamp Act & GARVI e-Registration';
      break;
    }
    default: {
      taxableBaseInr = Math.round(avgAnnualRent + nonRefundableDep);
      stampDutyInr = months <= 11 ? 100 : Math.max(500, Math.round(taxableBaseInr * 0.02));
      registrationFeeInr = months >= 12 ? 1100 : 0;
      formulaSummary = months <= 11 ? 'Standard ₹100 Non-Judicial Stamp Paper' : '2% Avg Annual Rent (Indian Stamp Act baseline) + ₹1,100 Reg';
      statuteReference = 'Indian Stamp Act, 1899 & Registration Act, 1908 Sec. 17(1)(d)';
      break;
    }
  }

  if (input.propertyCategory === 'Commercial' && input.state !== 'Maharashtra' && months >= 12) {
    advisoryNotes.push('Commercial leases >= ₹50,000/month may attract GST or Sec. 194-I TDS check.');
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
