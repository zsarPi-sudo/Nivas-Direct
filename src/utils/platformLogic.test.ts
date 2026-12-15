import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildUserExportPayload,
  calculateIndianStampDuty,
  canAccessRoleView,
  canAdvanceDealStatus,
  canProceedWithChecklist,
  computeNetRefundableDeposit,
  computeUpcomingReminders,
  filterListings,
  formatInr,
  isDeveloperEmail,
  isSafeHttpUrl,
  validateAcceptanceChecklist,
  validateAdminRegistration,
  validateAdvertiserAdInput,
  validateAntiBrokerListing,
  validateBusinessInquiryInput,
  validateFeedbackReview,
  validateUniqueRegistration,
} from './platformLogic';
import type {
  AdminRegistrationRequest,
  Deal,
  Listing,
  ListingFilters,
  RegisteredAccount,
} from '../types/domain';

const defaultFilters: ListingFilters = {
  searchQuery: '',
  city: 'All',
  premisesType: 'All',
  natureCategory: 'All',
  furnishing: 'All',
  tenantPreference: 'All',
  bedroomsBhk: 'All',
  agreementMode: 'All',
  minAreaSqFt: 0,
  maxRentInr: 0,
  maxDepositInr: 0,
  nriOnly: false,
  verifiedOnly: false,
  availableNowOnly: false,
  sortBy: 'newest',
};

const sampleListings: Listing[] = [
  {
    id: 'lst-1',
    propertyCode: 'ND-MUM-0101',
    ownerId: 'own-1',
    ownerName: 'Raghavendra Kulkarni',
    isNRIProperty: true,
    title: 'Sea-Facing 2BHK in Worli',
    city: 'Mumbai',
    locality: 'Worli',
    state: 'Maharashtra',
    premisesType: 'Apartment',
    natureCategory: 'Residential',
    furnishing: 'Furnished',
    carpetAreaSqFt: 980,
    bedroomsBhk: '2 BHK',
    floorInfo: '8th Floor, Wing B',
    availableFrom: 'Immediate',
    monthlyRentInr: 75000,
    depositInr: 150000,
    tenantPreference: 'Working Professionals',
    agreementMode: 'Leave & License',
    ownerVerified: true,
    antiBrokerDeclared: true,
    status: 'active',
    reportCount: 0,
    imageUrl: '/src/assets/images/hero_mumbai_apartment_1797164681907.jpg',
    description: 'Direct NRI owner flat.',
    features: ['Sea-facing Balcony', 'Covered Parking', '24x7 Security'],
    propertySchedule: {
      surveyOrCtsNumber: 'CTS 1408/B',
      societyOrBuildingName: 'Sagar Tarang CHS',
      municipalWardOrPin: 'G/South · 400018',
      boundaries: 'North: Promenade | South: Driveway',
      fixturesInventory: '2 ACs, Modular Kitchen',
      parkingSlot: 'Stilt P-14',
    },
    createdAt: '2026-11-01T00:00:00Z',
  },
  {
    id: 'lst-2',
    propertyCode: 'ND-PUN-0204',
    ownerId: 'own-2',
    ownerName: 'Meenakshi Deshmukh',
    isNRIProperty: false,
    title: 'Private PG Studio Koregaon Park',
    city: 'Pune',
    locality: 'Koregaon Park',
    state: 'Maharashtra',
    premisesType: 'Paying Guest (PG)',
    natureCategory: 'Shared / PG',
    furnishing: 'Furnished',
    carpetAreaSqFt: 280,
    bedroomsBhk: 'Studio / 1 RK',
    floorInfo: '2nd Floor',
    availableFrom: 'Immediate',
    monthlyRentInr: 18500,
    depositInr: 30000,
    tenantPreference: 'Students',
    agreementMode: 'PG Occupancy License',
    ownerVerified: true,
    antiBrokerDeclared: true,
    status: 'active',
    reportCount: 0,
    imageUrl: '/src/assets/images/listing_pune_pg_1797164682366.jpg',
    description: 'Direct PG suite.',
    features: ['Study Desk', 'Fiber Wi-Fi'],
    propertySchedule: {
      surveyOrCtsNumber: 'CTS 62/4',
      societyOrBuildingName: 'Gulmohar PG Annexe',
      municipalWardOrPin: 'Dhole Patil Ward · 411001',
      boundaries: 'East: Lane 6 | West: Garden',
      fixturesInventory: 'Single Bed, Wardrobe, Geyser',
      parkingSlot: 'Two-Wheeler Bay B-2',
    },
    createdAt: '2026-11-05T00:00:00Z',
  },
  {
    id: 'lst-3',
    propertyCode: 'ND-PUN-0999',
    ownerId: 'own-3',
    ownerName: 'Suspected Broker Account',
    isNRIProperty: false,
    title: 'Broker Removed Listing',
    city: 'Pune',
    locality: 'Baner',
    state: 'Maharashtra',
    premisesType: 'Apartment',
    natureCategory: 'Residential',
    furnishing: 'Semi-Furnished',
    carpetAreaSqFt: 850,
    bedroomsBhk: '2 BHK',
    floorInfo: '4th Floor',
    availableFrom: '2027-01-15',
    monthlyRentInr: 25000,
    depositInr: 50000,
    tenantPreference: 'Any',
    agreementMode: 'Leave & License',
    ownerVerified: false,
    antiBrokerDeclared: true,
    status: 'removed_broker',
    reportCount: 3,
    imageUrl: '/src/assets/images/listing_bengaluru_flat_1797164680690.jpg',
    description: 'Removed by admin.',
    features: ['Lift'],
    propertySchedule: {
      surveyOrCtsNumber: 'Survey 88',
      societyOrBuildingName: 'Removed CHS',
      municipalWardOrPin: '411045',
      boundaries: 'N/A',
      fixturesInventory: 'N/A',
      parkingSlot: 'None',
    },
    createdAt: '2026-11-02T00:00:00Z',
  },
];

test('filterListings excludes removed_broker and supports expanded nature, area, deposit & sort filters', () => {
  const all = filterListings(sampleListings, defaultFilters);
  assert.equal(all.length, 2);

  const punePG = filterListings(sampleListings, {
    ...defaultFilters,
    city: 'Pune',
    natureCategory: 'Shared / PG',
    maxDepositInr: 40000,
    availableNowOnly: true,
  });
  assert.equal(punePG.length, 1);
  assert.equal(punePG[0].id, 'lst-2');

  const highArea = filterListings(sampleListings, {
    ...defaultFilters,
    minAreaSqFt: 500,
  });
  assert.equal(highArea.length, 1);
  assert.equal(highArea[0].id, 'lst-1');
});

test('validateAntiBrokerListing rejects missing declaration or missing property schedule ref', () => {
  const res1 = validateAntiBrokerListing({
    title: '2BHK Direct Flat',
    city: 'Bengaluru',
    locality: 'Indiranagar',
    monthlyRentInr: 38000,
    depositInr: 76000,
    antiBrokerDeclared: false,
  });
  assert.equal(res1.valid, false);

  const res2 = validateAntiBrokerListing({
    title: '2BHK Direct Flat',
    city: 'Bengaluru',
    locality: 'Indiranagar',
    monthlyRentInr: 38000,
    depositInr: 76000,
    carpetAreaSqFt: 900,
    surveyOrCtsNumber: ' ',
    antiBrokerDeclared: true,
  });
  assert.equal(res2.valid, false);
});

test('validateAcceptanceChecklist requires all 5 disclaimers and policies to be checked', () => {
  assert.deepEqual(
    validateAcceptanceChecklist({
      noBrokerConfirmation: true,
      noEscrowAcknowledgement: true,
      adminDelegationScope: false,
      indianLawCompliance: true,
      termsPrivacyRetentionAccepted: true,
    }),
    { acceptedAll: false, missingCount: 1 }
  );

  assert.deepEqual(
    validateAcceptanceChecklist({
      noBrokerConfirmation: true,
      noEscrowAcknowledgement: true,
      adminDelegationScope: true,
      indianLawCompliance: true,
      termsPrivacyRetentionAccepted: false,
    }),
    { acceptedAll: false, missingCount: 1 }
  );

  assert.deepEqual(
    validateAcceptanceChecklist({
      noBrokerConfirmation: true,
      noEscrowAcknowledgement: true,
      adminDelegationScope: true,
      indianLawCompliance: true,
      termsPrivacyRetentionAccepted: true,
    }),
    { acceptedAll: true, missingCount: 0 }
  );
});

test('computeNetRefundableDeposit computes deposit + top-up minus deductions cleanly', () => {
  assert.equal(computeNetRefundableDeposit(150000, 10000, 12500), 147500);
  assert.equal(computeNetRefundableDeposit(50000, 0, 80000), 0);
});

test('canAccessRoleView blocks pending admin applicants until an existing admin approves them', () => {
  const pendingReq: AdminRegistrationRequest = {
    id: 'adm-req-1',
    applicantUid: 'u-para-1',
    applicantName: 'Neha Deshpande',
    applicantEmail: 'neha.para@example.in',
    phone: '+91 9820011223',
    requestedSubRole: 'Paralegal',
    credentialRef: 'MAH/4412/2023',
    jurisdictionCity: 'Mumbai',
    notes: 'Bandra SRO drafting desk',
    status: 'pending_approval',
    createdAt: '2026-12-10T10:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
  };

  const blocked = canAccessRoleView({
    requestedRole: 'admin',
    currentEmail: 'neha.para@example.in',
    bootstrapAdminEmail: 'zsarfreelance@gmail.com',
    isLiveAuth: false,
    isLiveAdminDoc: false,
    adminRequests: [pendingReq],
  });
  assert.equal(blocked.allowed, false);

  const approved = canAccessRoleView({
    requestedRole: 'admin',
    currentEmail: 'neha.para@example.in',
    bootstrapAdminEmail: 'zsarfreelance@gmail.com',
    isLiveAuth: false,
    isLiveAdminDoc: false,
    adminRequests: [{ ...pendingReq, status: 'approved', reviewedBy: 'zsarfreelance@gmail.com' }],
  });
  assert.equal(approved.allowed, true);

  const bootstrap = canAccessRoleView({
    requestedRole: 'admin',
    currentEmail: 'zsarfreelance@gmail.com',
    bootstrapAdminEmail: 'zsarfreelance@gmail.com',
    isLiveAuth: false,
    isLiveAdminDoc: false,
    adminRequests: [],
  });
  assert.equal(bootstrap.allowed, true);
});

test('validateAdminRegistration & validateFeedbackReview enforce required inputs', () => {
  assert.equal(
    validateAdminRegistration({
      applicantName: 'Neha Deshpande',
      applicantEmail: 'neha@nivasdirect.in',
      phone: '+91 9820011223',
      requestedSubRole: 'Paralegal',
      credentialRef: 'MAH/1234',
      jurisdictionCity: 'Mumbai',
    }).valid,
    true
  );

  assert.equal(
    validateFeedbackReview({
      authorName: 'Rohan',
      rating: 5,
      headline: 'Zero broker experience',
      comment: 'Completed Worli Leave & License smoothly without any broker fee.',
      propertyType: 'Apartment',
    }).valid,
    true
  );
});

test('computeUpcomingReminders detects rent due, renewal window, and NRI TDS obligations', () => {
  const deals: Deal[] = [
    {
      id: 'deal-1',
      listingId: 'lst-1',
      propertyCode: 'ND-MUM-0101',
      propertyTitle: 'Sea-Facing 2BHK in Worli',
      city: 'Mumbai',
      ownerId: 'own-1',
      ownerName: 'Raghavendra Kulkarni',
      tenantId: 'ten-1',
      tenantName: 'Ananya Sharma',
      monthlyRentInr: 75000,
      depositInr: 150000,
      tenureMonths: 11,
      startDate: '2026-02-01',
      endDate: '2026-12-31',
      rentDueDay: 15,
      isNRIOwner: true,
      delegationType: 'Leave & License Registration',
      status: 'active_registered',
      policeVerificationStatus: 'acknowledged',
      disclaimerAccepted: true,
      createdAt: '2026-02-01T00:00:00Z',
      updatedAt: '2026-12-01T00:00:00Z',
    },
  ];
  const reminders = computeUpcomingReminders(deals, '2026-12-13T00:00:00Z');
  assert.equal(reminders.length, 3);
  assert.ok(reminders.some((r) => r.kind === 'Rent Due Reminder' && r.daysUntil === 2));
  assert.ok(reminders.some((r) => r.kind === 'Lease Renewal Window' && r.daysUntil === 18));
  assert.ok(reminders.some((r) => r.kind === 'NRI TDS Compliance'));
});

test('canAdvanceDealStatus restricts registration stages to admin and allows notice_served for owner/tenant', () => {
  assert.equal(canAdvanceDealStatus('tenant', 'delegated_to_admin', 'active_registered'), false);
  assert.equal(canAdvanceDealStatus('owner', 'active_registered', 'notice_served'), true);
  assert.equal(canAdvanceDealStatus('admin', 'delegated_to_admin', 'biometric_registration'), true);
});

test('formatInr formats Indian currency grouping cleanly', () => {
  assert.equal(formatInr(150000), '₹1,50,000');
});

test('canAccessRoleView enforces pre-login workspace lock and post-login role isolation', () => {
  const preLogin = canAccessRoleView({
    requestedRole: 'tenant',
    currentEmail: '',
    bootstrapAdminEmail: 'zsarfreelance@gmail.com',
    isAuthenticated: false,
    isLiveAuth: false,
    isLiveAdminDoc: false,
    adminRequests: [],
  });
  assert.equal(preLogin.allowed, false);

  const tenantTryingOwner = canAccessRoleView({
    requestedRole: 'owner',
    currentEmail: 'tenant@example.in',
    bootstrapAdminEmail: 'zsarfreelance@gmail.com',
    isAuthenticated: true,
    userRole: 'tenant',
    isLiveAuth: false,
    isLiveAdminDoc: false,
    adminRequests: [],
  });
  assert.equal(tenantTryingOwner.allowed, false);

  const ownerOwnView = canAccessRoleView({
    requestedRole: 'owner',
    currentEmail: 'owner@example.in',
    bootstrapAdminEmail: 'zsarfreelance@gmail.com',
    isAuthenticated: true,
    userRole: 'owner',
    isLiveAuth: false,
    isLiveAdminDoc: false,
    adminRequests: [],
  });
  assert.equal(ownerOwnView.allowed, true);
});

test('validateUniqueRegistration blocks duplicate email, normalized phone, KYC ref, and authUid', () => {
  const existing: RegisteredAccount[] = [
    {
      id: 'acc-1',
      authUid: 'uid-google-101',
      displayName: 'Rohan Joshi',
      email: 'rohan.joshi@example.in',
      phone: '+91 98201 11223',
      role: 'tenant',
      isNRI: false,
      country: 'India',
      city: 'Mumbai',
      kycRef: 'XXXX-4455-8899',
      occupancyOrOwnershipProfile: 'Working Professional',
      antiBrokerAccepted: true,
      disclaimerAccepted: true,
      termsPrivacyRetentionAccepted: true,
      createdAt: '2026-12-01T00:00:00Z',
    },
  ];

  // Duplicate email (different casing)
  assert.equal(
    validateUniqueRegistration(
      { email: 'ROHAN.JOSHI@example.in', phone: '+91 99999 00001' },
      existing
    ).conflictField,
    'email'
  );

  // Duplicate phone (different formatting)
  assert.equal(
    validateUniqueRegistration(
      { email: 'other@example.in', phone: '9820111223' },
      existing
    ).conflictField,
    'phone'
  );

  // Duplicate KYC ref
  assert.equal(
    validateUniqueRegistration(
      { email: 'other2@example.in', phone: '+91 98888 77665', kycRef: 'xxxx44558899' },
      existing
    ).conflictField,
    'kycRef'
  );

  // Duplicate authUid
  assert.equal(
    validateUniqueRegistration(
      { email: 'other3@example.in', phone: '+91 98888 77664', authUid: 'uid-google-101' },
      existing
    ).conflictField,
    'authUid'
  );

  // Distinct user passes cleanly
  assert.equal(
    validateUniqueRegistration(
      { email: 'fresh@example.in', phone: '+91 98765 43210', kycRef: 'XXXX-9999-1111' },
      existing
    ).valid,
    true
  );
});

test('calculateIndianStampDuty computes Dec 2026 Maharashtra, Karnataka, UP, Delhi & Tamil Nadu rules with entities & steps', () => {
  // Maharashtra 11m @ Rs 50,000/mo + Rs 1,00,000 refundable deposit -> base = 5,50,000 + round(1,00,000*0.1*(11/12))=9167 -> 5,59,167 * 0.25% = 1,398 -> ceil to 100 = 1,400 + 1,000 reg + 300 dhc
  const mh = calculateIndianStampDuty({
    state: 'Maharashtra',
    propertyCategory: 'Residential / PG',
    localityTier: 'Urban / Metro',
    tenureMonths: 11,
    monthlyRentInr: 50000,
    refundableDepositInr: 100000,
    nonRefundableDepositInr: 0,
  });
  assert.equal(mh.compulsoryRegistration, true);
  assert.equal(mh.stampDutyInr, 1400);
  assert.equal(mh.registrationFeeInr, 1000);
  assert.equal(mh.totalStatutoryCostInr, 2700);
  assert.equal(mh.effectiveAsOf, 'December 2026');
  assert.ok(mh.entitiesUsed.length >= 4);
  assert.ok(mh.calculationSteps.length >= 3);
  assert.ok(mh.legalConsultationNote.includes('zsarfreelance@gmail.com'));

  // Karnataka 11m Residential cap at Rs 500 under Art. 30 vs Commercial uncapped
  const kaRes = calculateIndianStampDuty({
    state: 'Karnataka',
    propertyCategory: 'Residential / PG',
    localityTier: 'Urban / Metro',
    tenureMonths: 11,
    monthlyRentInr: 45000,
    refundableDepositInr: 200000,
    nonRefundableDepositInr: 0,
  });
  assert.equal(kaRes.stampDutyInr, 500);
  assert.equal(kaRes.compulsoryRegistration, false);

  const kaCom = calculateIndianStampDuty({
    state: 'Karnataka',
    propertyCategory: 'Commercial',
    localityTier: 'Urban / Metro',
    tenureMonths: 11,
    monthlyRentInr: 45000,
    refundableDepositInr: 200000,
    nonRefundableDepositInr: 0,
  });
  assert.ok(kaCom.stampDutyInr > 500);

  // Uttar Pradesh Sec. 9 Rent Slab 2025-2026 (<= ₹2L/yr @ 24 months => ₹1,500)
  const upSlab = calculateIndianStampDuty({
    state: 'Uttar Pradesh',
    propertyCategory: 'Residential / PG',
    localityTier: 'Urban / Metro',
    tenureMonths: 24,
    monthlyRentInr: 15000,
    refundableDepositInr: 30000,
    nonRefundableDepositInr: 0,
  });
  assert.equal(upSlab.stampDutyInr, 1500);
  assert.equal(upSlab.compulsoryRegistration, true);

  // Delhi 11m nominal Rs 100
  const dl11 = calculateIndianStampDuty({
    state: 'Delhi',
    propertyCategory: 'Residential / PG',
    localityTier: 'Urban / Metro',
    tenureMonths: 11,
    monthlyRentInr: 35000,
    refundableDepositInr: 70000,
    nonRefundableDepositInr: 0,
  });
  assert.equal(dl11.stampDutyInr, 100);
  assert.equal(dl11.compulsoryRegistration, false);

  // Tamil Nadu 24m Commercial: 1% on total rent + deposit
  const tn24 = calculateIndianStampDuty({
    state: 'Tamil Nadu',
    propertyCategory: 'Commercial',
    localityTier: 'Urban / Metro',
    tenureMonths: 24,
    monthlyRentInr: 50000,
    refundableDepositInr: 200000,
    nonRefundableDepositInr: 0,
  });
  assert.equal(tn24.compulsoryRegistration, true);
  assert.equal(tn24.stampDutyInr, 14000);
  assert.equal(tn24.registrationFeeInr, 14000);
});

test('buildUserExportPayload scopes records strictly to the requesting user role', () => {
  const deals: Deal[] = [
    {
      id: 'd-own',
      listingId: 'lst-1',
      propertyCode: 'MUM-1',
      propertyTitle: 'Owned Flat',
      city: 'Mumbai',
      ownerId: 'uid-owner-a',
      ownerName: 'Owner A',
      tenantId: 'uid-tenant-b',
      tenantName: 'Tenant B',
      monthlyRentInr: 30000,
      depositInr: 60000,
      tenureMonths: 11,
      startDate: '2026-01-01',
      endDate: '2026-11-30',
      rentDueDay: 5,
      isNRIOwner: false,
      delegationType: 'Leave & License Registration',
      status: 'active_registered',
      policeVerificationStatus: 'acknowledged',
      disclaimerAccepted: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
    {
      id: 'd-other',
      listingId: 'lst-2',
      propertyCode: 'BLR-2',
      propertyTitle: 'Unrelated Flat',
      city: 'Bengaluru',
      ownerId: 'uid-owner-z',
      ownerName: 'Owner Z',
      tenantId: 'uid-tenant-z',
      tenantName: 'Tenant Z',
      monthlyRentInr: 40000,
      depositInr: 80000,
      tenureMonths: 11,
      startDate: '2026-01-01',
      endDate: '2026-11-30',
      rentDueDay: 5,
      isNRIOwner: false,
      delegationType: 'Leave & License Registration',
      status: 'active_registered',
      policeVerificationStatus: 'acknowledged',
      disclaimerAccepted: true,
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z',
    },
  ];

  const tenantExport = buildUserExportPayload({
    role: 'tenant',
    userId: 'uid-tenant-b',
    userName: 'Tenant B',
    userEmail: 'b@example.in',
    listings: sampleListings,
    deals,
    messages: [],
    documents: [],
    requests: [],
    payments: [],
    depositOps: [],
    formSubmissions: [],
    reminders: [],
    checklist: {
      noBrokerConfirmation: true,
      noEscrowAcknowledgement: true,
      adminDelegationScope: true,
      indianLawCompliance: true,
      termsPrivacyRetentionAccepted: true,
    },
  });

  assert.equal(tenantExport.deals.length, 1);
  assert.equal(tenantExport.deals[0].id, 'd-own');
  assert.equal(tenantExport.ownedListings.length, 0);

  // Display name collision with a distinct userId must NOT expose another user's deal
  const impersonatingExport = buildUserExportPayload({
    role: 'tenant',
    userId: 'uid-impostor',
    userName: 'Tenant B',
    userEmail: 'impostor@example.in',
    listings: sampleListings,
    deals,
    messages: [],
    documents: [],
    requests: [],
    payments: [],
    depositOps: [],
    formSubmissions: [],
    reminders: [],
    checklist: {
      noBrokerConfirmation: true,
      noEscrowAcknowledgement: true,
      adminDelegationScope: true,
      indianLawCompliance: true,
      termsPrivacyRetentionAccepted: true,
    },
  });
  assert.equal(impersonatingExport.deals.length, 0);
});

test('checklist progression lock, safe URL validator, developer gating, ad & business validation enforce strict invariants', () => {
  assert.deepEqual(canProceedWithChecklist([true, true, false]), { ready: false, remainingCount: 1 });
  assert.deepEqual(canProceedWithChecklist([true, true, true]), { ready: true, remainingCount: 0 });

  assert.equal(isSafeHttpUrl('https://partner.example.in/offer?utm=nivas'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<h1>x</h1>'), false);

  assert.equal(isDeveloperEmail('zsarfreelance@gmail.com'), true);
  assert.equal(isDeveloperEmail('ZSARFREELANCE@GMAIL.COM '), true);
  assert.equal(isDeveloperEmail('rohan.paralegal@nivasdirect.in'), false);
  assert.equal(isDeveloperEmail(''), false);

  assert.equal(
    validateAdvertiserAdInput({
      advertiserName: 'HomeShield Insurance',
      headline: 'Zero-Broker Home Contents Cover for Tenants',
      description: 'Protect appliances and deposits with instant digital policy issuance.',
      targetUrl: 'javascript:void(0)',
      ctaLabel: 'Explore',
      placement: 'browse_banner',
    }).valid,
    false
  );
  assert.equal(
    validateAdvertiserAdInput({
      advertiserName: 'HomeShield Insurance',
      headline: 'Zero-Broker Home Contents Cover for Tenants',
      description: 'Protect appliances and deposits with instant digital policy issuance.',
      targetUrl: 'https://homeshield.example.in',
      ctaLabel: 'Learn More',
      placement: 'browse_banner',
    }).valid,
    true
  );

  assert.equal(
    validateBusinessInquiryInput({
      contactName: 'Aditi Rao',
      companyName: 'FinServe Ads',
      email: 'aditi@finserve.in',
      phone: '+91 98200 11223',
      category: 'Advertiser / Ad Agency',
      targetSection: 'Browse Sponsored Strip',
      message: 'We would like a monthly sponsorship slot for NRI tax advisory services.',
    }).valid,
    true
  );
});


