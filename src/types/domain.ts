export type UserRole = 'owner' | 'tenant' | 'admin';

export type AdminSubRole =
  | 'Super Admin'
  | 'Paralegal'
  | 'Field Registrar'
  | 'Compliance Officer'
  | 'Verification Officer';

export type AppLanguage = 'en' | 'hi' | 'mr' | 'ta' | 'kn';

export type PremisesType =
  | 'Apartment'
  | 'Paying Guest (PG)'
  | 'Shared Co-Living'
  | 'Independent House'
  | 'Commercial Studio'
  | 'Commercial Office'
  | 'Retail Shop / Showroom'
  | 'Warehouse / Godown'
  | 'Coworking / Managed Desk'
  | 'Service Apartment'
  | 'Farmhouse / Agricultural';

export type PropertyNatureCategory =
  | 'Residential'
  | 'Shared / PG'
  | 'Commercial'
  | 'Landed / Estate';

export type FurnishingType = 'Furnished' | 'Semi-Furnished' | 'Unfurnished';
export type TenantPreference = 'Any' | 'Family' | 'Working Professionals' | 'Students';
export type AgreementMode =
  | 'Leave & License'
  | 'Registered Lease'
  | 'PG Occupancy License'
  | 'Service Occupancy';
export type ListingStatus = 'active' | 'under_review' | 'removed_broker' | 'leased';

export type DealStatus =
  | 'delegated_to_admin'
  | 'tenant_verification'
  | 'drafting_deed'
  | 'biometric_registration'
  | 'active_registered'
  | 'notice_served'
  | 'terminated_closed';

export type DelegationType =
  | 'Leave & License Registration'
  | 'PG License & Verification'
  | 'Renewal / Addendum'
  | 'Termination & Revocation';

export type PoliceVerificationStatus = 'pending' | 'submitted' | 'acknowledged';

export type DocumentType =
  | 'Leave & License Deed'
  | 'Police Verification Ack'
  | 'Stamp Duty Receipt'
  | 'Society NOC'
  | 'Consent Letter'
  | 'Termination Deed'
  | 'NRI TDS Form 197';

export type DocumentStatus = 'draft_prepared' | 'under_review' | 'executed_handed_over';

export type RequestCategory =
  | 'Premises Improvement'
  | 'Document Obtainment'
  | 'Society / Utility NOC'
  | 'Sub-License / Guest Consent'
  | 'Termination Notice';

export type RequestStatus =
  | 'requested'
  | 'owner_approved'
  | 'delegated_to_admin'
  | 'completed'
  | 'declined';

export type ReportReason =
  | 'Suspected Broker / Intermediary'
  | 'Broker Pooling'
  | 'Fake / Misleading Photos'
  | 'Fraudulent Deposit Demand'
  | 'Already Occupied / Stale';

export type AlertChannel = 'push' | 'email' | 'sms';

export type AlertType =
  | 'Rent Due Reminder'
  | 'Lease Renewal Window'
  | 'Status Update'
  | 'Police Verification Alert'
  | 'NRI TDS Compliance';

export interface PropertySchedule {
  surveyOrCtsNumber: string;
  societyOrBuildingName: string;
  municipalWardOrPin: string;
  boundaries: string;
  fixturesInventory: string;
  parkingSlot: string;
}

export interface PropertyDefinition {
  type: PremisesType;
  category: PropertyNatureCategory;
  legalDefinition: string;
  natureAndPossession: string;
  typicalInstrument: AgreementMode;
  statutoryNote: string;
}

export interface RegisteredAccount {
  id: string;
  authUid?: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  isNRI: boolean;
  country: string;
  city: string;
  kycRef: string;
  occupancyOrOwnershipProfile: string;
  antiBrokerAccepted: boolean;
  disclaimerAccepted: boolean;
  termsPrivacyRetentionAccepted?: boolean;
  accountStatus?: 'active' | 'suspended';
  verificationStatus?: 'unverified' | 'pending' | 'verified';
  createdAt: string;
}

export interface AuthSessionUser {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: UserRole;
  adminSubRole?: AdminSubRole;
  isApprovedAdmin: boolean;
  isNRI: boolean;
  city: string;
  country: string;
  kycRef: string;
  authProvider: 'server' | 'google';
}

export interface AdminRegistrationRequest {
  id: string;
  applicantUid: string;
  applicantName: string;
  applicantEmail: string;
  phone: string;
  requestedSubRole: AdminSubRole;
  credentialRef: string;
  jurisdictionCity: string;
  notes: string;
  status: 'pending_approval' | 'approved' | 'rejected';
  reviewedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  role: 'owner' | 'tenant';
  isNRI: boolean;
  verificationStatus: 'unverified' | 'pending' | 'verified';
  city: string;
  country: string;
  pushEnabled: boolean;
  emailAlertsEnabled: boolean;
  smsAlertsEnabled: boolean;
}

export interface Listing {
  id: string;
  propertyCode: string;
  ownerId: string;
  ownerName: string;
  isNRIProperty: boolean;
  title: string;
  city: string;
  locality: string;
  state: string;
  premisesType: PremisesType;
  natureCategory: PropertyNatureCategory;
  furnishing: FurnishingType;
  carpetAreaSqFt: number;
  bedroomsBhk: string;
  floorInfo: string;
  availableFrom: string;
  monthlyRentInr: number;
  depositInr: number;
  tenantPreference: TenantPreference;
  agreementMode: AgreementMode;
  ownerVerified: boolean;
  antiBrokerDeclared: boolean;
  status: ListingStatus;
  reportCount: number;
  imageUrl: string;
  description: string;
  features: string[];
  propertySchedule: PropertySchedule;
  createdAt: string;
}

export interface HeroSlide {
  id: string;
  imageUrl: string;
  tag: string;
  city: string;
  title: string;
  subtitle: string;
  propertyCode: string;
  natureFilter?: string;
  premisesFilter?: string;
}

export interface ListingFilters {
  searchQuery: string;
  city: string;
  premisesType: string;
  natureCategory: string;
  furnishing: string;
  tenantPreference: string;
  bedroomsBhk: string;
  agreementMode: string;
  minAreaSqFt: number;
  maxRentInr: number;
  maxDepositInr: number;
  nriOnly: boolean;
  verifiedOnly: boolean;
  availableNowOnly: boolean;
  sortBy: 'newest' | 'rent_asc' | 'rent_desc' | 'area_desc';
}

export interface Deal {
  id: string;
  listingId: string;
  propertyCode: string;
  propertyTitle: string;
  city: string;
  ownerId: string;
  ownerName: string;
  tenantId: string;
  tenantName: string;
  monthlyRentInr: number;
  depositInr: number;
  tenureMonths: number;
  startDate: string;
  endDate: string;
  rentDueDay: number;
  isNRIOwner: boolean;
  delegationType: DelegationType;
  status: DealStatus;
  policeVerificationStatus: PoliceVerificationStatus;
  disclaimerAccepted: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DealMessage {
  id: string;
  dealId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  body: string;
  createdAt: string;
}

export interface DealDocument {
  id: string;
  dealId: string;
  title: string;
  docType: DocumentType;
  uploadedBy: string;
  issuerRole: UserRole;
  status: DocumentStatus;
  referenceCode: string;
  createdAt: string;
}

export interface DealRequest {
  id: string;
  dealId: string;
  requesterId: string;
  requesterRole: 'owner' | 'tenant';
  category: RequestCategory;
  title: string;
  details: string;
  status: RequestStatus;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentEntry {
  id: string;
  dealId: string;
  label: string;
  dueDate: string;
  amountInr: number;
  tenantMarkedPaid: boolean;
  ownerConfirmedReceived: boolean;
  referenceNote: string;
  updatedAt: string;
}

export type DepositOperationType =
  | 'initial_deposit_tracking'
  | 'topup_request'
  | 'deduction_proposal'
  | 'refund_settlement';

export type DepositOperationStatus =
  | 'pending'
  | 'owner_confirmed'
  | 'dual_confirmed'
  | 'deduction_proposed'
  | 'refund_initiated'
  | 'settled_closed';

export interface DepositOperation {
  id: string;
  dealId: string;
  listingId: string;
  propertyTitle: string;
  opType: DepositOperationType;
  agreedDepositInr: number;
  topUpInr: number;
  proposedDeductionInr: number;
  deductionReason: string;
  netRefundableInr: number;
  tenantConfirmed: boolean;
  ownerConfirmed: boolean;
  adminVerified: boolean;
  settlementRef: string;
  status: DepositOperationStatus;
  updatedAt: string;
}

export interface PropertyFormSubmission {
  id: string;
  dealId: string;
  listingId: string;
  propertyTitle: string;
  submitterId: string;
  submitterName: string;
  submitterRole: UserRole;
  formKind: string;
  referenceCode: string;
  summary: string;
  fields: Record<string, string>;
  status: 'submitted' | 'reviewed_by_owner' | 'processed_by_admin';
  createdAt: string;
}

export interface ListingReport {
  id: string;
  listingId: string;
  listingTitle: string;
  reporterId: string;
  reporterName: string;
  reason: ReportReason;
  notes: string;
  status: 'open' | 'removed_listing' | 'dismissed';
  createdAt: string;
}

export interface ReminderAlert {
  id: string;
  userId: string;
  dealId: string;
  propertyTitle: string;
  alertType: AlertType;
  channel: AlertChannel;
  title: string;
  message: string;
  dueDate: string;
  delivered: boolean;
  referenceId?: string;
  createdAt: string;
}

export interface HistoryRecord {
  id: string;
  propertyTitle: string;
  city: string;
  ownerName: string;
  tenantName: string;
  period: string;
  instrument: string;
  outcome: string;
}

export interface FeedbackReview {
  id: string;
  authorId: string;
  authorName: string;
  authorCapacity: 'Property Owner' | 'NRI Landlord' | 'Tenant / PG Guest' | 'Admin Client';
  city: string;
  propertyType: PremisesType;
  rating: number;
  headline: string;
  comment: string;
  createdAt: string;
}

export interface FaqItem {
  id: string;
  category: 'Zero-Broker & Safety' | 'Property & Schedules' | 'Deposits & Non-Escrow' | 'Admin Registration & NRI';
  question: string;
  answer: string;
}

export interface AcceptanceChecklistState {
  noBrokerConfirmation: boolean;
  noEscrowAcknowledgement: boolean;
  adminDelegationScope: boolean;
  indianLawCompliance: boolean;
  termsPrivacyRetentionAccepted?: boolean;
}

export interface IndianLawItem {
  id: string;
  statute: string;
  section: string;
  appliesTo: string;
  summary: string;
  complianceAction: string;
}

export type IndianStampState =
  | 'Maharashtra'
  | 'Karnataka'
  | 'Delhi'
  | 'Tamil Nadu'
  | 'Telangana'
  | 'Uttar Pradesh'
  | 'Gujarat'
  | 'Other Indian State';

export interface StampDutyInput {
  state: IndianStampState;
  propertyCategory: 'Residential / PG' | 'Commercial';
  localityTier: 'Urban / Metro' | 'Rural / Gram Panchayat';
  tenureMonths: number;
  monthlyRentInr: number;
  refundableDepositInr: number;
  nonRefundableDepositInr: number;
}

export interface StampDutyEntity {
  label: string;
  value: string;
  lawNote?: string;
}

export interface StampDutyStep {
  step: number;
  title: string;
  detail: string;
  amountInr?: number;
}

export interface StampDutyResult {
  state: IndianStampState;
  instrumentRequired: 'Leave & License (Compulsory e-Registration)' | 'Registered Lease (Sec. 17 Registration Act)' | 'Leave & License / Short-Term Rental Agreement';
  compulsoryRegistration: boolean;
  stampDutyInr: number;
  registrationFeeInr: number;
  dhcHandlingInr: number;
  totalStatutoryCostInr: number;
  taxableBaseInr: number;
  formulaSummary: string;
  statuteReference: string;
  effectiveAsOf: string;
  competentPortal: string;
  legalConsultationNote: string;
  entitiesUsed: StampDutyEntity[];
  calculationSteps: StampDutyStep[];
  advisoryNotes: string[];
}

export interface AssistantSuggestedFilters {
  searchQuery?: string;
  city?: string;
  premisesType?: string;
  natureCategory?: string;
  maxRentInr?: number;
  maxDepositInr?: number;
  nriOnly?: boolean;
  verifiedOnly?: boolean;
}

export type OfflineSyncEntityKind =
  | 'listing'
  | 'deal'
  | 'message'
  | 'document'
  | 'request'
  | 'payment'
  | 'depositOp'
  | 'form'
  | 'report'
  | 'review'
  | 'adminAction'
  | 'adConfig'
  | 'businessInquiry';

export interface OfflineSyncQueueItem {
  id: string;
  entityKind: OfflineSyncEntityKind;
  operation: 'create' | 'update' | 'delete';
  collectionPath: string;
  docId: string;
  payload: Record<string, unknown>;
  label: string;
  createdAt: string;
  attempts: number;
  lastError?: string;
}

export interface OfflineSyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  lastSyncedAt: string | null;
  lastError: string | null;
}

export type AdPlacement =
  | 'browse_banner'
  | 'legal_calculator'
  | 'faq_reviews'
  | 'support_page'
  | 'workspace_footer';

export interface AdvertiserAd {
  id: string;
  advertiserName: string;
  headline: string;
  description: string;
  targetUrl: string;
  ctaLabel: string;
  placement: AdPlacement;
  imageUrl?: string;
  active: boolean;
  createdByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export type BusinessPartnerCategory =
  | 'Sponsor / Brand Partner'
  | 'Advertiser / Ad Agency'
  | 'Cross-Promotion Firm'
  | 'Property Manager / Portfolio Operator'
  | 'Real Estate / Legal Agency';

export interface BusinessInquiry {
  id: string;
  contactName: string;
  companyName: string;
  email: string;
  phone: string;
  category: BusinessPartnerCategory;
  targetSection: string;
  budgetOrPortfolioNote: string;
  message: string;
  status: 'new' | 'reviewed' | 'responded';
  createdAt: string;
}
