import React, { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Bell,
  Briefcase,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  Download,
  ExternalLink,
  FileText,
  FolderLock,
  LayoutDashboard,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type {
  AdPlacement,
  AdminRegistrationRequest,
  AdvertiserAd,
  AlertChannel,
  AppLanguage,
  BusinessInquiry,
  Deal,
  DealDocument,
  DealMessage,
  DealRequest,
  DealStatus,
  DepositOperation,
  DepositOperationType,
  DocumentType,
  FeedbackReview,
  HistoryRecord,
  Listing,
  ListingReport,
  OfflineSyncStatus,
  PaymentEntry,
  PoliceVerificationStatus,
  PropertyFormSubmission,
  RegisteredAccount,
  ReminderAlert,
  RequestCategory,
  UserRole,
} from '../types/domain';
import { t } from '../utils/i18n';
import {
  canAccessRoleView,
  canAdvanceDealStatus,
  computeNetRefundableDeposit,
  computeUpcomingReminders,
  DEAL_STATUS_LABELS,
  formatInr,
  isDeveloperEmail,
  validateAdvertiserAdInput,
} from '../utils/platformLogic';
import { PWAInstallButton } from './PWAInstallButton';
import { SponsoredAdSlot } from './SponsoredAdSlot';
import { SupportDeveloperCard } from './SupportDeveloperView';

export type WorkspaceTab =
  | 'overview'
  | 'messages'
  | 'vault'
  | 'payments'
  | 'deposits'
  | 'forms'
  | 'requests'
  | 'reminders'
  | 'admin';

interface WorkspaceViewProps {
  language: AppLanguage;
  isAuthenticated: boolean;
  userRole: UserRole;
  activeRole: UserRole;
  initialTab?: WorkspaceTab;
  isLiveAuth: boolean;
  isAdminAllowed: boolean;
  bootstrapAdminEmail: string;
  currentUserId: string;
  currentUserName: string;
  currentUserEmail: string;
  onSwitchRole: (role: UserRole) => void;
  onOpenRegister: (mode?: 'register' | 'signin') => void;
  onOpenTeamDesk: () => void;
  onOpenBrowse: () => void;
  onOpenBusinessContact?: () => void;
  onExportData: (format: 'json' | 'csv') => void;
  syncStatus?: OfflineSyncStatus;
  onTriggerManualSync?: () => void;
  listings: Listing[];
  deals: Deal[];
  messages: DealMessage[];
  documents: DealDocument[];
  requests: DealRequest[];
  payments: PaymentEntry[];
  depositOps: DepositOperation[];
  formSubmissions: PropertyFormSubmission[];
  adminRequests: AdminRegistrationRequest[];
  managedUsers?: RegisteredAccount[];
  businessInquiries?: BusinessInquiry[];
  reviews?: FeedbackReview[];
  ads?: AdvertiserAd[];
  reports: ListingReport[];
  reminders: ReminderAlert[];
  historyRecords: HistoryRecord[];
  onOpenPostModal: () => void;
  onSendMessage: (dealId: string, body: string) => void;
  onAddDocument: (doc: Omit<DealDocument, 'id' | 'createdAt'>) => void;
  onMarkDocumentHandedOver: (docId: string) => void;
  onToggleTenantPaid: (paymentId: string, note: string) => void;
  onToggleOwnerConfirmed: (paymentId: string) => void;
  onAddPaymentEntry: (dealId: string, label: string, dueDate: string, amountInr: number) => void;
  onAddDepositOp: (op: Omit<DepositOperation, 'id' | 'netRefundableInr' | 'updatedAt'>) => void;
  onUpdateDepositOpAction: (
    opId: string,
    action: 'tenant_confirm' | 'owner_confirm' | 'admin_verify' | 'settle_close'
  ) => void;
  onSubmitPropertyForm: (
    form: Omit<PropertyFormSubmission, 'id' | 'status' | 'createdAt'>
  ) => void;
  onUpdateFormStatus: (
    formId: string,
    nextStatus: PropertyFormSubmission['status']
  ) => void;
  onReviewAdminRequest: (reqId: string, decision: 'approved' | 'rejected') => void;
  onManageUser?: (
    userKey: string,
    patch: {
      verificationStatus?: 'verified' | 'pending' | 'unverified';
      accountStatus?: 'active' | 'suspended';
      role?: 'owner' | 'tenant';
      isNRI?: boolean;
    }
  ) => Promise<void> | void;
  onDeleteUser?: (userKey: string) => Promise<void> | void;
  onAdminSetListingStatus?: (listingId: string, status: Listing['status']) => void;
  onAdminDeleteListing?: (listingId: string) => void;
  onAdminDeleteReview?: (reviewId: string) => void;
  onUpdateBusinessInquiryStatus?: (
    inquiryId: string,
    status: BusinessInquiry['status']
  ) => Promise<void> | void;
  onCreateAd?: (
    payload: Omit<AdvertiserAd, 'id' | 'createdByEmail' | 'createdAt' | 'updatedAt'>
  ) => Promise<{ ok: boolean; error?: string } | void>;
  onToggleAd?: (adId: string, active: boolean) => Promise<void> | void;
  onDeleteAd?: (adId: string) => Promise<void> | void;
  onCreateRequest: (payload: {
    dealId: string;
    category: RequestCategory;
    title: string;
    details: string;
  }) => void;
  onUpdateRequestStatus: (requestId: string, nextStatus: DealRequest['status']) => void;
  onAdvanceDealStatus: (
    dealId: string,
    nextStatus: DealStatus,
    policeStatus?: PoliceVerificationStatus
  ) => void;
  onModerateReport: (reportId: string, action: 'remove_listing' | 'dismiss') => void;
  onToggleVerifyListingOwner: (listingId: string) => void;
  onDispatchAlert: (payload: {
    dealId: string;
    propertyTitle: string;
    alertType: ReminderAlert['alertType'];
    channel: AlertChannel;
    title: string;
    message: string;
    dueDate: string;
  }) => Promise<void>;
}

const FORMS_BY_ROLE: Record<UserRole, string[]> = {
  tenant: [
    'Tenant Police Verification KYC Form (BNS Sec. 223)',
    'Move-In Fixtures & Inventory Inspection Form (Annexure-B)',
    'Security Deposit Refund & 30-Day Move-Out Notice Form',
  ],
  owner: [
    'Property Title, CTS Schedule & Anti-Broker Affidavit',
    'Society NOC & Utility Transfer Authorization Form',
    'NRI FEMA / NRO Account & Sec. 197 TDS Mandate',
  ],
  admin: [
    'Sub-Registrar Biometric Appointment & Stamp Duty Challan',
    'Executed Deed & Deposit Settlement Handover Certificate',
  ],
};

export const WorkspaceView: React.FC<WorkspaceViewProps> = ({
  language,
  isAuthenticated,
  userRole,
  activeRole,
  initialTab,
  isLiveAuth,
  isAdminAllowed,
  bootstrapAdminEmail,
  currentUserId,
  currentUserName,
  currentUserEmail,
  onSwitchRole,
  onOpenRegister,
  onOpenTeamDesk,
  onOpenBrowse,
  onOpenBusinessContact,
  onExportData,
  syncStatus,
  onTriggerManualSync,
  listings,
  deals,
  messages,
  documents,
  requests,
  payments,
  depositOps,
  formSubmissions,
  adminRequests,
  managedUsers = [],
  businessInquiries = [],
  reviews = [],
  ads = [],
  reports,
  reminders,
  historyRecords,
  onOpenPostModal,
  onSendMessage,
  onAddDocument,
  onMarkDocumentHandedOver,
  onToggleTenantPaid,
  onToggleOwnerConfirmed,
  onAddPaymentEntry,
  onAddDepositOp,
  onUpdateDepositOpAction,
  onSubmitPropertyForm,
  onUpdateFormStatus,
  onReviewAdminRequest,
  onManageUser,
  onDeleteUser,
  onAdminSetListingStatus,
  onAdminDeleteListing,
  onAdminDeleteReview,
  onUpdateBusinessInquiryStatus,
  onCreateAd,
  onToggleAd,
  onDeleteAd,
  onCreateRequest,
  onUpdateRequestStatus,
  onAdvanceDealStatus,
  onModerateReport,
  onToggleVerifyListingOwner,
  onDispatchAlert,
}) => {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(
    initialTab || (activeRole === 'admin' ? 'admin' : 'overview')
  );
  const [selectedDealId, setSelectedDealId] = useState<string>(deals[0]?.id ?? '');

  useEffect(() => {
    if (initialTab) {
      if (initialTab === 'admin' && activeRole !== 'admin') {
        setActiveTab('overview');
      } else {
        setActiveTab(initialTab);
      }
    }
  }, [initialTab, activeRole]);

  // Strict Pre-Login + Role Isolation + Admin Approval Access Check
  const roleAccess = canAccessRoleView({
    requestedRole: activeRole,
    currentEmail: currentUserEmail,
    bootstrapAdminEmail,
    isAuthenticated,
    userRole,
    isLiveAuth,
    isLiveAdminDoc: isAdminAllowed,
    adminRequests,
  });

  useEffect(() => {
    if (activeRole === 'admin' && roleAccess.allowed && !initialTab) {
      setActiveTab('admin');
    } else if (activeRole !== 'admin' && activeTab === 'admin') {
      setActiveTab('overview');
    }
  }, [activeRole, roleAccess.allowed, initialTab]);

  // Messaging form
  const [msgText, setMsgText] = useState('');

  // Document Vault form
  const [docTitle, setDocTitle] = useState('');
  const [docType, setDocType] = useState<DocumentType>('Consent Letter');
  const [docRefCode, setDocRefCode] = useState('');

  // Payment entry form
  const [payLabel, setPayLabel] = useState('');
  const [payDueDate, setPayDueDate] = useState('2027-01-15');
  const [payAmount, setPayAmount] = useState(25000);
  const [payRefByEntry, setPayRefByEntry] = useState<Record<string, string>>({});

  // Deposit Operations form
  const activeDeal = deals.find((d) => d.id === selectedDealId) || deals[0] || null;
  const activeListing = activeDeal
    ? listings.find((l) => l.id === activeDeal.listingId) || null
    : null;

  const [depOpType, setDepOpType] = useState<DepositOperationType>('deduction_proposal');
  const [depAgreed, setDepAgreed] = useState<number>(activeDeal?.depositInr ?? 100000);
  const [depTopUp, setDepTopUp] = useState<number>(0);
  const [depDeduction, setDepDeduction] = useState<number>(0);
  const [depReason, setDepReason] = useState('');
  const [depRef, setDepRef] = useState('');

  // Property Forms state
  const availableForms = FORMS_BY_ROLE[activeRole];
  const [formKind, setFormKind] = useState<string>(availableForms[0]);
  const [formFieldA, setFormFieldA] = useState('');
  const [formFieldB, setFormFieldB] = useState('');
  const [formSummary, setFormSummary] = useState('');

  // Consent / Improvement / NOC Request form
  const [reqCategory, setReqCategory] = useState<RequestCategory>('Premises Improvement');
  const [reqTitle, setReqTitle] = useState('');
  const [reqDetails, setReqDetails] = useState('');

  // Push Notification & Alert preferences
  const [pushStatus, setPushStatus] = useState<string>(
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );
  const [alertFeedback, setAlertFeedback] = useState<string | null>(null);
  const [alertChannel, setAlertChannel] = useState<AlertChannel>('email');

  // Admin All-Users filter state
  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'tenant' | 'owner' | 'admin'>('all');

  // Developer-Only Ad Link Monetization Manager state (zsarfreelance@gmail.com only)
  const isDeveloper = isDeveloperEmail(currentUserEmail, bootstrapAdminEmail);
  const [adBrand, setAdBrand] = useState('');
  const [adHeadline, setAdHeadline] = useState('');
  const [adDesc, setAdDesc] = useState('');
  const [adTargetUrl, setAdTargetUrl] = useState('');
  const [adImageUrl, setAdImageUrl] = useState('');
  const [adCtaLabel, setAdCtaLabel] = useState('Explore Offer');
  const [adPlacement, setAdPlacement] = useState<AdPlacement>('browse_banner');
  const [adError, setAdError] = useState<string | null>(null);
  const [adSubmitting, setAdSubmitting] = useState(false);

  const filteredManagedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return managedUsers.filter((u) => {
      if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
      if (q) {
        const hay = `${u.displayName} ${u.email} ${u.phone} ${u.city} ${u.kycRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [managedUsers, userSearch, userRoleFilter]);

  const dealMessages = useMemo(
    () => (activeDeal ? messages.filter((m) => m.dealId === activeDeal.id) : []),
    [messages, activeDeal]
  );
  const dealDocuments = useMemo(
    () => (activeDeal ? documents.filter((d) => d.dealId === activeDeal.id) : []),
    [documents, activeDeal]
  );
  const dealRequests = useMemo(
    () => (activeDeal ? requests.filter((r) => r.dealId === activeDeal.id) : []),
    [requests, activeDeal]
  );
  const dealPayments = useMemo(
    () => (activeDeal ? payments.filter((p) => p.dealId === activeDeal.id) : []),
    [payments, activeDeal]
  );
  const dealDepositOps = useMemo(
    () => (activeDeal ? depositOps.filter((d) => d.dealId === activeDeal.id) : []),
    [depositOps, activeDeal]
  );
  const dealForms = useMemo(
    () => (activeDeal ? formSubmissions.filter((f) => f.dealId === activeDeal.id) : []),
    [formSubmissions, activeDeal]
  );

  const upcomingReminders = useMemo(
    () => computeUpcomingReminders(deals, '2026-12-13T00:00:00Z'),
    [deals]
  );

  const openReportsCount = reports.filter((r) => r.status === 'open').length;
  const pendingAdminCount = adminRequests.filter((r) => r.status === 'pending_approval').length;

  const tabs: { id: WorkspaceTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Property Overview', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'messages', label: 'Direct Messages', icon: <MessageSquare className="h-4 w-4" /> },
    { id: 'vault', label: 'Document Vault', icon: <FolderLock className="h-4 w-4" /> },
    { id: 'deposits', label: 'Deposit Ops', icon: <Banknote className="h-4 w-4" /> },
    { id: 'payments', label: 'Rent Ledger', icon: <ClipboardCheck className="h-4 w-4" /> },
    { id: 'forms', label: 'Property Forms', icon: <ClipboardList className="h-4 w-4" /> },
    { id: 'requests', label: 'Consents & NOCs', icon: <FileText className="h-4 w-4" /> },
    { id: 'reminders', label: 'Reminders & Alerts', icon: <Bell className="h-4 w-4" /> },
    ...(activeRole === 'admin'
      ? [{ id: 'admin' as WorkspaceTab, label: 'Admin Approvals & Queue', icon: <ShieldAlert className="h-4 w-4" /> }]
      : []),
  ];

  const handleEnablePush = async () => {
    if (typeof Notification === 'undefined') {
      setPushStatus('unsupported');
      return;
    }
    const perm = await Notification.requestPermission();
    setPushStatus(perm);
    if (perm === 'granted') {
      new Notification('NivasDirect Reminders Active', {
        body: 'You will receive browser push notifications for upcoming rent due dates and Leave & License renewals.',
      });
    }
  };

  const handleTriggerAlert = async (
    channel: AlertChannel,
    alertType: ReminderAlert['alertType'],
    title: string,
    message: string,
    dueDate: string
  ) => {
    if (!activeDeal) return;
    await onDispatchAlert({
      dealId: activeDeal.id,
      propertyTitle: activeDeal.propertyTitle,
      alertType,
      channel,
      title,
      message,
      dueDate,
    });
    if (channel === 'push' && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body: message });
    }
    setAlertFeedback(`Automated ${channel.toUpperCase()} status alert dispatched and logged.`);
  };

  const handleRoleSwitch = (nextRole: UserRole) => {
    onSwitchRole(nextRole);
    setFormKind(FORMS_BY_ROLE[nextRole][0]);
    if (nextRole === 'admin') {
      setActiveTab('admin');
    } else if (activeTab === 'admin') {
      setActiveTab('overview');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8">
        <div
          data-testid="workspace-prelogin-lock"
          className="rounded-2xl border border-slate-200 bg-white p-8 sm:p-10 text-center space-y-5 shadow-sm"
        >
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-amber-50 border border-amber-200 text-amber-800">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t(language, 'workspaceLockedTitle')}
          </h1>
          <p className="mx-auto max-w-xl text-sm leading-relaxed text-slate-600">
            {t(language, 'workspaceLockedBody')}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenRegister('register')}
              className="rounded-lg bg-blue-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Register First (Tenant / Owner / Admin)
            </button>
            <button
              type="button"
              onClick={() => onOpenRegister('signin')}
              className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
            >
              Sign In to Existing Account
            </button>
            <button
              type="button"
              onClick={onOpenBrowse}
              className="rounded-lg border border-slate-200 bg-slate-50 px-5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Return to Public Browse
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Workspace Header & Verified Role Context */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-center">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Secured {userRole.toUpperCase()} Session · {currentUserName} ({currentUserEmail})
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900">
            {activeRole === 'owner' && t(language, 'workspaceOwnerTitle')}
            {activeRole === 'tenant' && t(language, 'workspaceTenantTitle')}
            {activeRole === 'admin' &&
              (roleAccess.allowed
                ? t(language, 'workspaceAdminTitle')
                : 'Admin & Paralegal Desk (Approval Required)')}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Role Inspector strictly restricted to Verified Approved Admins */}
          {userRole === 'admin' && isAdminAllowed ? (
            <div
              role="group"
              aria-label="Admin Inspection Role"
              className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => handleRoleSwitch('admin')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeRole === 'admin'
                    ? 'bg-blue-900 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Admin Desk
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('owner')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeRole === 'owner'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Inspect Owner View
              </button>
              <button
                type="button"
                onClick={() => handleRoleSwitch('tenant')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeRole === 'tenant'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Inspect Tenant View
              </button>
            </div>
          ) : (
            <span
              data-testid="secured-role-badge"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Isolated {userRole === 'owner' ? 'Owner / NRI' : userRole === 'tenant' ? 'Tenant / PG' : 'Admin Applicant'} View
            </span>
          )}

          {(activeRole === 'owner' || (userRole === 'admin' && isAdminAllowed)) && (
            <button
              type="button"
              onClick={onOpenPostModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Post Direct Property
            </button>
          )}

          {/* DPDP Sec. 11 Export Data Controls */}
          <button
            type="button"
            data-testid="export-json-btn"
            onClick={() => onExportData('json')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-blue-900" aria-hidden="true" />
            {t(language, 'exportDataLabel')} (JSON)
          </button>
          <button
            type="button"
            data-testid="export-csv-btn"
            onClick={() => onExportData('csv')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="h-3.5 w-3.5 text-slate-600" aria-hidden="true" />
            Summary CSV
          </button>

          <PWAInstallButton />
        </div>
      </div>

      {/* Embedded Support the Developer Section in Tenant, Owner & Admin Views */}
      <SupportDeveloperCard roleContext={activeRole} onOpenTeamDesk={onOpenTeamDesk} />

      {/* Offline Persistence & Cloud Sync Bar (Actionable control for offline workspace edits) */}
      {syncStatus && (
        <div
          data-testid="workspace-sync-bar"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
            !syncStatus.isOnline || syncStatus.pendingCount > 0
              ? 'border-amber-200 bg-amber-50 text-amber-950'
              : 'border-slate-200 bg-white text-slate-700'
          }`}
        >
          <div className="flex items-center gap-2">
            {!syncStatus.isOnline ? (
              <WifiOff className="h-4 w-4 text-amber-700" aria-hidden="true" />
            ) : (
              <RefreshCw
                className={`h-4 w-4 text-blue-900 ${syncStatus.isSyncing ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            )}
            <span>
              {!syncStatus.isOnline
                ? `Offline Vault Active: Your edits remain saved locally (${syncStatus.pendingCount} pending sync).`
                : syncStatus.pendingCount > 0
                ? `${syncStatus.pendingCount} offline workspace change(s) ready to sync.`
                : `Workspace Cached Offline & Synced${
                    syncStatus.lastSyncedAt
                      ? ` · Last synced ${syncStatus.lastSyncedAt.slice(11, 19)} UTC`
                      : ''
                  }`}
            </span>
          </div>
          {onTriggerManualSync && (
            <button
              type="button"
              data-testid="workspace-manual-sync-btn"
              disabled={!syncStatus.isOnline || syncStatus.isSyncing}
              onClick={onTriggerManualSync}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {syncStatus.isSyncing ? 'Syncing...' : 'Sync Offline Data'}
            </button>
          )}
        </div>
      )}

      {/* SECURED ROLE / ADMIN GATE */}
      {!roleAccess.allowed ? (
        <div
          data-testid="workspace-role-locked"
          className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-8 text-center space-y-4"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-800">
            <Lock className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            {activeRole === 'admin'
              ? 'Admin Desk Access Locked · Existing Admin Confirmation Required'
              : 'Access Restricted to Account Role'}
          </h2>
          <p className="mx-auto max-w-xl text-sm text-slate-700">{roleAccess.reason}</p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onOpenBrowse}
              className="rounded-lg bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
            >
              Browse Properties
            </button>
            <button
              type="button"
              onClick={onOpenTeamDesk}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
            >
              Contact Principal Admin (Sarfaraz Qureshi)
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Sidebar Navigation */}
          <aside className="lg:col-span-3 space-y-6">
            <nav
              aria-label="Workspace Sections"
              className="flex flex-row gap-1 overflow-x-auto pb-2 lg:flex-col lg:pb-0"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.id;
                const adminAlertCount = openReportsCount + pendingAdminCount;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2.5">
                      {tab.icon}
                      <span>{tab.label}</span>
                    </span>
                    {tab.id === 'admin' && adminAlertCount > 0 && (
                      <span className="font-mono text-[11px] tabular-nums text-amber-300">
                        {adminAlertCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Active Property & Deal Selector */}
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <label htmlFor="workspace-deal-select" className="block text-xs font-bold text-slate-900">
                Active Property Context
              </label>
              <select
                id="workspace-deal-select"
                value={activeDeal?.id ?? ''}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedDealId(id);
                  const d = deals.find((item) => item.id === id);
                  if (d) setDepAgreed(d.depositInr);
                }}
                className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900"
              >
                {deals.map((d) => (
                  <option key={d.id} value={d.id}>
                    [{d.propertyCode}] {d.propertyTitle}
                  </option>
                ))}
              </select>
              {activeDeal && (
                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Property Code</span>
                    <span className="font-mono font-semibold text-slate-900">
                      {activeDeal.propertyCode}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Status</span>
                    <span className="font-semibold text-blue-900">
                      {DEAL_STATUS_LABELS[activeDeal.status]}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Monthly Rent</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatInr(activeDeal.monthlyRentInr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Security Deposit</span>
                    <span className="font-mono font-semibold tabular-nums text-slate-900">
                      {formatInr(activeDeal.depositInr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tenure Ends</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {activeDeal.endDate}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Main Workspace Content */}
          <div className="lg:col-span-9 space-y-6">
            {/* Property-Centric Context Header Card OR Empty State */}
            {!activeDeal && activeTab !== 'admin' && activeTab !== 'reminders' ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-3">
                <p className="font-display text-lg font-bold text-slate-900">
                  No Delegated Property Deals Yet in Your {activeRole.toUpperCase()} Account
                </p>
                <p className="mx-auto max-w-lg text-xs leading-relaxed text-slate-600">
                  {activeRole === 'owner'
                    ? 'Publish your residential, PG, or commercial property directly to Browse or delegate an existing Leave & License to Admin Desk.'
                    : 'Browse direct owner properties across India and delegate a Leave & License or Lease to unlock property chats, vault deeds, and deposit tracking.'}
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={onOpenBrowse}
                    className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Browse Direct Properties
                  </button>
                  {activeRole === 'owner' && (
                    <button
                      type="button"
                      onClick={onOpenPostModal}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
                    >
                      Post Direct Property
                    </button>
                  )}
                </div>
              </div>
            ) : (
              activeDeal && (
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                    <div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-blue-900">
                        <span className="font-mono">{activeDeal.propertyCode}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeListing?.natureCategory ?? 'Residential'}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeListing?.premisesType ?? 'Apartment'}</span>
                        {activeListing && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>
                              {activeListing.carpetAreaSqFt} sq.ft ({activeListing.bedroomsBhk})
                            </span>
                          </>
                        )}
                      </div>
                      <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                        {activeDeal.propertyTitle}
                      </h2>
                      {activeListing && (
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                          <span>
                            {activeListing.propertySchedule.surveyOrCtsNumber} ·{' '}
                            {activeListing.propertySchedule.societyOrBuildingName} · Parking:{' '}
                            {activeListing.propertySchedule.parkingSlot}
                          </span>
                        </p>
                      )}
                    </div>
                    <div className="text-left sm:text-right text-xs text-slate-600 shrink-0">
                      <div>
                        Owner: <strong className="text-slate-900">{activeDeal.ownerName}</strong>
                        {activeDeal.isNRIOwner ? ' (NRI)' : ''}
                      </div>
                      <div>
                        Tenant: <strong className="text-slate-900">{activeDeal.tenantName}</strong>
                      </div>
                    </div>
                  </div>
                </div>
              )
            )}

            {/* TAB 1: PROPERTY OVERVIEW & HISTORY */}
            {activeTab === 'overview' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Delegated Properties</p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                      {deals.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Deposit Ops Tracked</p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                      {depositOps.length}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-white p-5">
                    <p className="text-xs font-medium text-slate-500">Executed Vault Docs</p>
                    <p className="mt-1 font-mono text-2xl font-bold tabular-nums text-slate-900">
                      {documents.filter((d) => d.status === 'executed_handed_over').length}
                    </p>
                  </div>
                </div>

                {activeDeal && (
                  <div className="rounded-xl border border-slate-200 bg-white p-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-xs font-medium text-slate-500">
                          {activeDeal.delegationType} · {activeDeal.city}
                        </p>
                        <h3 className="mt-0.5 font-display text-lg font-bold text-slate-900">
                          Registration &amp; Compliance Pipeline
                        </h3>
                      </div>

                      {canAdvanceDealStatus(activeRole, activeDeal.status, 'notice_served') && (
                        <button
                          type="button"
                          onClick={() => onAdvanceDealStatus(activeDeal.id, 'notice_served')}
                          className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Serve Termination Notice to Admin
                        </button>
                      )}
                    </div>

                    <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
                      {(
                        [
                          'delegated_to_admin',
                          'tenant_verification',
                          'drafting_deed',
                          'biometric_registration',
                          'active_registered',
                          'notice_served',
                          'terminated_closed',
                        ] as DealStatus[]
                      ).map((stage, idx) => {
                        const stages: DealStatus[] = [
                          'delegated_to_admin',
                          'tenant_verification',
                          'drafting_deed',
                          'biometric_registration',
                          'active_registered',
                          'notice_served',
                          'terminated_closed',
                        ];
                        const currentIndex = stages.indexOf(activeDeal.status);
                        const isDone = idx <= currentIndex;
                        return (
                          <div
                            key={stage}
                            className={`rounded-lg border p-2.5 text-xs ${
                              idx === currentIndex
                                ? 'border-blue-900 bg-blue-50 font-semibold text-blue-950'
                                : isDone
                                ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                                : 'border-slate-200 bg-slate-50 text-slate-500'
                            }`}
                          >
                            <div className="font-mono text-[10px] opacity-75">0{idx + 1}</div>
                            <div className="mt-0.5 leading-tight">{DEAL_STATUS_LABELS[stage]}</div>
                          </div>
                        );
                      })}
                    </div>

                    {activeListing && (
                      <div className="mt-5 rounded-lg border border-slate-200 bg-[#FAFBFC] p-4 text-xs">
                        <p className="font-bold text-slate-900">
                          Demarcation Boundaries &amp; Fixtures Schedule
                        </p>
                        <p className="mt-1 text-slate-700">
                          <strong>Boundaries:</strong> {activeListing.propertySchedule.boundaries}
                        </p>
                        <p className="mt-1 text-slate-700">
                          <strong>Annexure-B Fixtures:</strong>{' '}
                          {activeListing.propertySchedule.fixturesInventory}
                        </p>
                      </div>
                    )}
                  </div>
                )}

                {/* Owner - Property - Tenant History Table */}
                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="border-b border-slate-200 px-6 py-4">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Owner – Property – Tenant History Ledger
                    </h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Property</th>
                          <th className="px-4 py-3 font-semibold">Owner</th>
                          <th className="px-4 py-3 font-semibold">Tenant / PG</th>
                          <th className="px-4 py-3 font-semibold">Period</th>
                          <th className="px-4 py-3 font-semibold">Outcome</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {historyRecords.map((rec) => (
                          <tr key={rec.id} className="hover:bg-slate-50">
                            <td className="px-4 py-3 font-medium text-slate-900">
                              {rec.propertyTitle}
                              <div className="text-[11px] text-slate-500">{rec.instrument}</div>
                            </td>
                            <td className="px-4 py-3 text-slate-700">{rec.ownerName}</td>
                            <td className="px-4 py-3 text-slate-700">{rec.tenantName}</td>
                            <td className="px-4 py-3 font-mono tabular-nums text-slate-700">
                              {rec.period}
                            </td>
                            <td className="px-4 py-3 text-slate-700">{rec.outcome}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: DIRECT MESSAGING */}
            {activeTab === 'messages' && activeDeal && (
              <div className="rounded-xl border border-slate-200 bg-white flex flex-col">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Direct Secure Messaging · {activeDeal.propertyTitle}
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Direct thread between Owner ({activeDeal.ownerName}), Tenant (
                    {activeDeal.tenantName}), and Admin Desk—zero brokers permitted.
                  </p>
                </div>

                <div className="max-h-[420px] space-y-3 overflow-y-auto p-6 bg-[#FAFBFC]">
                  {dealMessages.length === 0 ? (
                    <p className="text-center text-xs text-slate-500 py-8">
                      No messages on this property yet.
                    </p>
                  ) : (
                    dealMessages.map((msg) => (
                      <div key={msg.id} className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-slate-900">
                            {msg.senderName}{' '}
                            <span className="font-normal text-slate-500">
                              ({msg.senderRole.toUpperCase()})
                            </span>
                          </span>
                          <span className="font-mono text-[11px] tabular-nums text-slate-500">
                            {msg.createdAt.slice(0, 10)}
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-slate-700">{msg.body}</p>
                      </div>
                    ))
                  )}
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!msgText.trim()) return;
                    onSendMessage(activeDeal.id, msgText.trim());
                    setMsgText('');
                  }}
                  className="flex gap-3 border-t border-slate-200 p-4 bg-white"
                >
                  <label htmlFor="workspace-msg-input" className="sr-only">
                    Write a direct message
                  </label>
                  <input
                    id="workspace-msg-input"
                    type="text"
                    value={msgText}
                    onChange={(e) => setMsgText(e.target.value)}
                    placeholder={`Message as ${currentUserName} (${activeRole})...`}
                    className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-900 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Send
                  </button>
                </form>
              </div>
            )}

            {/* TAB 3: DOCUMENT VAULT */}
            {activeTab === 'vault' && activeDeal && (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Agreement &amp; Compliance Document Vault
                  </h2>
                  <div className="mt-4 divide-y divide-slate-200 border-t border-slate-200">
                    {dealDocuments.map((docItem) => (
                      <div
                        key={docItem.id}
                        className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-xs font-medium text-slate-500">
                            {docItem.docType} · Issued by {docItem.issuerRole.toUpperCase()} · Ref{' '}
                            <span className="font-mono text-slate-700">{docItem.referenceCode}</span>
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">{docItem.title}</p>
                        </div>

                        <div className="flex items-center gap-3">
                          <span
                            className={`text-xs font-semibold ${
                              docItem.status === 'executed_handed_over'
                                ? 'text-emerald-800'
                                : 'text-amber-800'
                            }`}
                          >
                            {docItem.status === 'executed_handed_over'
                              ? 'Executed & Handed Over'
                              : 'Draft / Under Review'}
                          </span>
                          {activeRole === 'admin' && docItem.status !== 'executed_handed_over' && (
                            <button
                              type="button"
                              onClick={() => onMarkDocumentHandedOver(docItem.id)}
                              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                            >
                              Mark Handed Over
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!docTitle.trim()) return;
                    onAddDocument({
                      dealId: activeDeal.id,
                      title: docTitle.trim(),
                      docType,
                      uploadedBy: currentUserName,
                      issuerRole: activeRole,
                      status: activeRole === 'admin' ? 'executed_handed_over' : 'under_review',
                      referenceCode:
                        docRefCode.trim() || `NVA-${Math.floor(10000 + Math.random() * 90000)}`,
                    });
                    setDocTitle('');
                    setDocRefCode('');
                  }}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    Register Document / Acknowledgement in Vault
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label htmlFor="vault-doc-title" className="block text-xs font-medium text-slate-700">
                        Document Title
                      </label>
                      <input
                        id="vault-doc-title"
                        type="text"
                        value={docTitle}
                        onChange={(e) => setDocTitle(e.target.value)}
                        placeholder="e.g. Society Move-In NOC"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="vault-doc-type" className="block text-xs font-medium text-slate-700">
                        Document Type
                      </label>
                      <select
                        id="vault-doc-type"
                        value={docType}
                        onChange={(e) => setDocType(e.target.value as DocumentType)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      >
                        <option value="Leave & License Deed">Leave &amp; License Deed</option>
                        <option value="Police Verification Ack">Police Verification Ack</option>
                        <option value="Stamp Duty Receipt">Stamp Duty Receipt</option>
                        <option value="Society NOC">Society NOC</option>
                        <option value="Consent Letter">Consent Letter</option>
                        <option value="Termination Deed">Termination Deed</option>
                        <option value="NRI TDS Form 197">NRI TDS Form 197</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="vault-doc-ref" className="block text-xs font-medium text-slate-700">
                        Filing / Stamp Ref Code
                      </label>
                      <input
                        id="vault-doc-ref"
                        type="text"
                        value={docRefCode}
                        onChange={(e) => setDocRefCode(e.target.value)}
                        placeholder="e.g. SRO-2026-8812"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Save to Document Vault
                  </button>
                </form>
              </div>
            )}

            {/* TAB 4: DEPOSIT OPERATIONS (NON-ESCROW) */}
            {activeTab === 'deposits' && activeDeal && (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                  <strong className="text-slate-900">{t(language, 'depositHeading')}:</strong>{' '}
                  Security deposits stay directly with the Property Owner (zero platform escrow).
                  Use this ledger to confirm initial deposit receipt, track top-ups, propose
                  damage/painting deductions from Annexure-B inspection, and record final refund
                  settlements verified by Admin.
                </div>

                <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
                  <div className="px-6 py-4">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Security Deposit Lifecycle · {activeDeal.propertyCode}
                    </h2>
                  </div>

                  {dealDepositOps.length === 0 ? (
                    <p className="p-6 text-xs text-slate-500">
                      No deposit operation records yet for this property.
                    </p>
                  ) : (
                    dealDepositOps.map((op) => (
                      <div key={op.id} className="p-5 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold uppercase tracking-wide text-blue-900">
                            {op.opType.replace(/_/g, ' ')} · Ref{' '}
                            <span className="font-mono text-slate-700">{op.settlementRef}</span>
                          </span>
                          <span className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold capitalize text-slate-800">
                            {op.status.replace(/_/g, ' ')}
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                          <div>
                            <p className="text-slate-500">Agreed Deposit</p>
                            <p className="font-mono font-bold text-slate-900">
                              {formatInr(op.agreedDepositInr)}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Top-Up Added</p>
                            <p className="font-mono font-semibold text-slate-900">
                              +{formatInr(op.topUpInr)}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Proposed Deduction</p>
                            <p className="font-mono font-semibold text-red-700">
                              -{formatInr(op.proposedDeductionInr)}
                            </p>
                          </div>
                          <div>
                            <p className="text-slate-500">Net Refundable</p>
                            <p className="font-mono font-bold text-emerald-800">
                              {formatInr(op.netRefundableInr)}
                            </p>
                          </div>
                        </div>

                        <p className="text-xs text-slate-600">{op.deductionReason}</p>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                          <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
                            <span>
                              Tenant:{' '}
                              <strong className={op.tenantConfirmed ? 'text-emerald-800' : 'text-amber-700'}>
                                {op.tenantConfirmed ? 'Confirmed' : 'Pending'}
                              </strong>
                            </span>
                            <span>
                              Owner:{' '}
                              <strong className={op.ownerConfirmed ? 'text-emerald-800' : 'text-amber-700'}>
                                {op.ownerConfirmed ? 'Confirmed' : 'Pending'}
                              </strong>
                            </span>
                            <span>
                              Admin:{' '}
                              <strong className={op.adminVerified ? 'text-emerald-800' : 'text-amber-700'}>
                                {op.adminVerified ? 'Verified' : 'Unverified'}
                              </strong>
                            </span>
                          </div>

                          <div className="flex flex-wrap gap-2">
                            {activeRole === 'tenant' && !op.tenantConfirmed && (
                              <button
                                type="button"
                                onClick={() => onUpdateDepositOpAction(op.id, 'tenant_confirm')}
                                className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                              >
                                Confirm Deposit / Settlement
                              </button>
                            )}
                            {activeRole === 'owner' && !op.ownerConfirmed && (
                              <button
                                type="button"
                                onClick={() => onUpdateDepositOpAction(op.id, 'owner_confirm')}
                                className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                              >
                                Owner Confirm Held / Refunded
                              </button>
                            )}
                            {activeRole === 'admin' && !op.adminVerified && (
                              <button
                                type="button"
                                onClick={() => onUpdateDepositOpAction(op.id, 'admin_verify')}
                                className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                              >
                                Admin Verify Settlement
                              </button>
                            )}
                            {activeRole === 'admin' && op.status !== 'settled_closed' && (
                              <button
                                type="button"
                                onClick={() => onUpdateDepositOpAction(op.id, 'settle_close')}
                                className="rounded-lg border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 cursor-pointer"
                              >
                                Close &amp; Issue Refund Receipt
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* New Deposit Operation Form */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    onAddDepositOp({
                      dealId: activeDeal.id,
                      listingId: activeDeal.listingId,
                      propertyTitle: activeDeal.propertyTitle,
                      opType: depOpType,
                      agreedDepositInr: depAgreed,
                      topUpInr: depTopUp,
                      proposedDeductionInr: depDeduction,
                      deductionReason:
                        depReason.trim() || 'Recorded direct security deposit operation.',
                      tenantConfirmed: activeRole === 'tenant',
                      ownerConfirmed: activeRole === 'owner',
                      adminVerified: activeRole === 'admin',
                      settlementRef:
                        depRef.trim() || `DEP-${Math.floor(10000 + Math.random() * 90000)}`,
                      status:
                        depOpType === 'deduction_proposal'
                          ? 'deduction_proposed'
                          : depOpType === 'refund_settlement'
                          ? 'refund_initiated'
                          : 'pending',
                    });
                    setDepReason('');
                    setDepRef('');
                  }}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      Record Deposit Top-Up, Deduction Proposal, or Refund Settlement
                    </h3>
                    <span className="font-mono text-xs font-bold text-emerald-800">
                      Net Refundable Preview:{' '}
                      {formatInr(computeNetRefundableDeposit(depAgreed, depTopUp, depDeduction))}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div>
                      <label htmlFor="dep-op-type" className="block text-xs font-medium text-slate-700">
                        Operation Type
                      </label>
                      <select
                        id="dep-op-type"
                        value={depOpType}
                        onChange={(e) => setDepOpType(e.target.value as DepositOperationType)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900"
                      >
                        <option value="initial_deposit_tracking">Initial Deposit Tracking</option>
                        <option value="topup_request">Deposit Top-Up</option>
                        <option value="deduction_proposal">Move-Out Deduction Proposal</option>
                        <option value="refund_settlement">Direct Refund Settlement</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="dep-agreed" className="block text-xs font-medium text-slate-700">
                        Agreed Deposit (₹)
                      </label>
                      <input
                        id="dep-agreed"
                        type="number"
                        value={depAgreed}
                        onChange={(e) => setDepAgreed(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="dep-topup" className="block text-xs font-medium text-slate-700">
                        Top-Up (₹)
                      </label>
                      <input
                        id="dep-topup"
                        type="number"
                        value={depTopUp}
                        onChange={(e) => setDepTopUp(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="dep-deduct" className="block text-xs font-medium text-slate-700">
                        Deduction (₹)
                      </label>
                      <input
                        id="dep-deduct"
                        type="number"
                        value={depDeduction}
                        onChange={(e) => setDepDeduction(Number(e.target.value))}
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div className="sm:col-span-2">
                      <label htmlFor="dep-reason" className="block text-xs font-medium text-slate-700">
                        Itemized Reason / Inspection Notes
                      </label>
                      <input
                        id="dep-reason"
                        type="text"
                        value={depReason}
                        onChange={(e) => setDepReason(e.target.value)}
                        placeholder="e.g. Wall touch-up & deep cleaning per Annexure-B move-out check"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="dep-ref" className="block text-xs font-medium text-slate-700">
                        NEFT / UPI Settlement Ref
                      </label>
                      <input
                        id="dep-ref"
                        type="text"
                        value={depRef}
                        onChange={(e) => setDepRef(e.target.value)}
                        placeholder="e.g. RTGS-998120"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Log Deposit Operation
                  </button>
                </form>
              </div>
            )}

            {/* TAB 5: RENT CHECKLIST (NON-ESCROW) */}
            {activeTab === 'payments' && activeDeal && (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                  <strong className="text-slate-900">
                    Optional Payment Tracking Only (Zero Escrow):
                  </strong>{' '}
                  NivasDirect does not process, hold, or guarantee rent. Tenants mark direct
                  NEFT/UPI/NRO transfers as Paid, and Owners confirm Receipt for shared records.
                </div>

                <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                  <div className="border-b border-slate-200 px-6 py-4">
                    <h2 className="font-display text-lg font-bold text-slate-900">
                      Rent Settlement Checklist
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-200">
                    {dealPayments.map((entry) => (
                      <div
                        key={entry.id}
                        className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">{entry.label}</p>
                          <p className="mt-0.5 text-xs text-slate-600">
                            Due <span className="font-mono tabular-nums">{entry.dueDate}</span> · Amount{' '}
                            <span className="font-mono font-semibold tabular-nums text-slate-900">
                              {formatInr(entry.amountInr)}
                            </span>
                          </p>
                          <p className="mt-1 font-mono text-[11px] text-slate-500">
                            {entry.referenceNote}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {activeRole === 'tenant' && (
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                aria-label={`UTR or payment reference for ${entry.label}`}
                                value={payRefByEntry[entry.id] ?? ''}
                                onChange={(e) =>
                                  setPayRefByEntry((prev) => ({
                                    ...prev,
                                    [entry.id]: e.target.value,
                                  }))
                                }
                                placeholder="UTR / Ref note"
                                className="w-36 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onToggleTenantPaid(
                                    entry.id,
                                    payRefByEntry[entry.id] || entry.referenceNote
                                  )
                                }
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                                  entry.tenantMarkedPaid
                                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                                    : 'bg-blue-900 text-white hover:bg-blue-800'
                                }`}
                              >
                                {entry.tenantMarkedPaid ? 'Marked Paid' : 'Mark Paid'}
                              </button>
                            </div>
                          )}

                          {activeRole === 'owner' && (
                            <button
                              type="button"
                              onClick={() => onToggleOwnerConfirmed(entry.id)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                                entry.ownerConfirmedReceived
                                  ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                                  : 'bg-slate-900 text-white hover:bg-slate-800'
                              }`}
                            >
                              {entry.ownerConfirmedReceived
                                ? 'Receipt Confirmed'
                                : 'Confirm Receipt'}
                            </button>
                          )}

                          {activeRole === 'admin' && (
                            <span className="text-xs font-medium text-slate-600">
                              Tenant: {entry.tenantMarkedPaid ? 'Paid' : 'Pending'} · Owner:{' '}
                              {entry.ownerConfirmedReceived ? 'Confirmed' : 'Pending'}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {(activeRole === 'owner' || activeRole === 'admin') && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!payLabel.trim() || payAmount <= 0) return;
                      onAddPaymentEntry(activeDeal.id, payLabel.trim(), payDueDate, payAmount);
                      setPayLabel('');
                    }}
                    className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                  >
                    <h3 className="text-sm font-bold text-slate-900">
                      Add Optional Tracking Milestone
                    </h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label htmlFor="pay-label" className="block text-xs font-medium text-slate-700">
                          Label
                        </label>
                        <input
                          id="pay-label"
                          type="text"
                          value={payLabel}
                          onChange={(e) => setPayLabel(e.target.value)}
                          placeholder="e.g. January 2027 Rent"
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                        />
                      </div>
                      <div>
                        <label htmlFor="pay-due" className="block text-xs font-medium text-slate-700">
                          Due Date
                        </label>
                        <input
                          id="pay-due"
                          type="date"
                          value={payDueDate}
                          onChange={(e) => setPayDueDate(e.target.value)}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                        />
                      </div>
                      <div>
                        <label htmlFor="pay-amt" className="block text-xs font-medium text-slate-700">
                          Amount (₹)
                        </label>
                        <input
                          id="pay-amt"
                          type="number"
                          value={payAmount}
                          onChange={(e) => setPayAmount(Number(e.target.value))}
                          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm tabular-nums text-slate-900"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      Add Checklist Item
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* TAB 6: NECESSARY PROPERTY FORMS FOR ALL VIEWS */}
            {activeTab === 'forms' && activeDeal && (
              <div className="space-y-6">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!formSummary.trim()) return;
                    onSubmitPropertyForm({
                      dealId: activeDeal.id,
                      listingId: activeDeal.listingId,
                      propertyTitle: activeDeal.propertyTitle,
                      submitterId: currentUserId,
                      submitterName: currentUserName,
                      submitterRole: activeRole,
                      formKind,
                      referenceCode: `FRM-${Math.floor(1000 + Math.random() * 9000)}`,
                      summary: formSummary.trim(),
                      fields: {
                        primaryDetail: formFieldA.trim() || 'Recorded',
                        supportingRef: formFieldB.trim() || 'Attached',
                      },
                    });
                    setFormFieldA('');
                    setFormFieldB('');
                    setFormSummary('');
                  }}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <div>
                    <p className="text-xs font-semibold text-blue-900">
                      Role-Specific Statutory &amp; Operational Forms ({activeRole.toUpperCase()} VIEW)
                    </p>
                    <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                      {t(language, 'formsHeading')} · {activeDeal.propertyCode}
                    </h2>
                  </div>

                  <div>
                    <label htmlFor="prop-form-kind" className="block text-xs font-medium text-slate-700">
                      Select {activeRole.toUpperCase()} Form Template
                    </label>
                    <select
                      id="prop-form-kind"
                      value={formKind}
                      onChange={(e) => setFormKind(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                    >
                      {availableForms.map((f) => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="prop-form-a" className="block text-xs font-medium text-slate-700">
                        {activeRole === 'tenant'
                          ? 'Employer / Guardian / Meter Detail'
                          : activeRole === 'owner'
                          ? 'Index-II / Share Cert / NRO IFSC'
                          : 'GRAS Challan / SRO Token Number'}
                      </label>
                      <input
                        id="prop-form-a"
                        type="text"
                        value={formFieldA}
                        onChange={(e) => setFormFieldA(e.target.value)}
                        placeholder="Enter primary filing detail..."
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="prop-form-b" className="block text-xs font-medium text-slate-700">
                        Supporting Reference / ID / Date
                      </label>
                      <input
                        id="prop-form-b"
                        type="text"
                        value={formFieldB}
                        onChange={(e) => setFormFieldB(e.target.value)}
                        placeholder="e.g. Sec. 197 Cert / Aadhaar Mask / Move-Out Date"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="prop-form-sum" className="block text-xs font-medium text-slate-700">
                      Declaration &amp; Schedule Particulars
                    </label>
                    <textarea
                      id="prop-form-sum"
                      rows={3}
                      value={formSummary}
                      onChange={(e) => setFormSummary(e.target.value)}
                      placeholder="Enter formal particulars for the property file..."
                      className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
                    />
                  </div>

                  <button
                    type="submit"
                    className="rounded-lg bg-blue-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Submit Property Form
                  </button>
                </form>

                {/* Archive of Submitted Forms on this Property */}
                <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
                  <div className="px-6 py-4">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      Filed Property Forms Archive ({dealForms.length})
                    </h3>
                  </div>
                  {dealForms.map((frm) => (
                    <div key={frm.id} className="p-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <p className="text-xs font-semibold text-blue-900">
                          {frm.formKind} · By {frm.submitterName} ({frm.submitterRole.toUpperCase()})
                        </p>
                        <p className="mt-1 text-xs text-slate-700">{frm.summary}</p>
                        <p className="mt-1 font-mono text-[11px] text-slate-500">
                          Ref: {frm.referenceCode} · Status: {frm.status.replace(/_/g, ' ')}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2 shrink-0">
                        {activeRole === 'owner' && frm.status === 'submitted' && (
                          <button
                            type="button"
                            onClick={() => onUpdateFormStatus(frm.id, 'reviewed_by_owner')}
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                          >
                            Acknowledge Form
                          </button>
                        )}
                        {activeRole === 'admin' && frm.status !== 'processed_by_admin' && (
                          <button
                            type="button"
                            onClick={() => onUpdateFormStatus(frm.id, 'processed_by_admin')}
                            className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                          >
                            Mark Processed by Admin
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 7: CONSENTS, IMPROVEMENTS & NOCs */}
            {activeTab === 'requests' && activeDeal && (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Premises Improvements, Consents, NOCs &amp; Document Obtainment
                  </h2>
                  <div className="mt-5 divide-y divide-slate-200 border-t border-slate-200">
                    {dealRequests.map((reqItem) => (
                      <div key={reqItem.id} className="py-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-blue-900">
                            {reqItem.category} · Requested by {reqItem.requesterRole.toUpperCase()}
                          </span>
                          <span className="text-xs font-semibold capitalize text-slate-800">
                            {reqItem.status.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">{reqItem.title}</h3>
                        <p className="text-xs leading-relaxed text-slate-600">{reqItem.details}</p>

                        <div className="flex flex-wrap gap-2 pt-1">
                          {activeRole === 'owner' && reqItem.status === 'requested' && (
                            <>
                              <button
                                type="button"
                                onClick={() => onUpdateRequestStatus(reqItem.id, 'owner_approved')}
                                className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                              >
                                Approve Request
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateRequestStatus(reqItem.id, 'delegated_to_admin')}
                                className="rounded-lg bg-blue-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                              >
                                Approve &amp; Delegate NOC to Admin
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateRequestStatus(reqItem.id, 'declined')}
                                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                Decline
                              </button>
                            </>
                          )}
                          {activeRole === 'admin' && reqItem.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => onUpdateRequestStatus(reqItem.id, 'completed')}
                              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                            >
                              Mark Physically Executed &amp; Handed Over
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (reqTitle.trim().length < 3 || reqDetails.trim().length < 3) return;
                    onCreateRequest({
                      dealId: activeDeal.id,
                      category: reqCategory,
                      title: reqTitle.trim(),
                      details: reqDetails.trim(),
                    });
                    setReqTitle('');
                    setReqDetails('');
                  }}
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <h3 className="text-sm font-bold text-slate-900">
                    Submit New Consent / Improvement / Document Request
                  </h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="req-category" className="block text-xs font-medium text-slate-700">
                        Request Category
                      </label>
                      <select
                        id="req-category"
                        value={reqCategory}
                        onChange={(e) => setReqCategory(e.target.value as RequestCategory)}
                        className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                      >
                        <option value="Premises Improvement">Premises Improvement</option>
                        <option value="Document Obtainment">Document Obtainment</option>
                        <option value="Society / Utility NOC">Society / Utility NOC</option>
                        <option value="Sub-License / Guest Consent">Sub-License / Guest Consent</option>
                        <option value="Termination Notice">Termination Notice</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="req-title" className="block text-xs font-medium text-slate-700">
                        Request Title
                      </label>
                      <input
                        id="req-title"
                        type="text"
                        value={reqTitle}
                        onChange={(e) => setReqTitle(e.target.value)}
                        placeholder="e.g. Broadband Conduit Consent or Electricity NOC"
                        className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                      />
                    </div>
                  </div>
                  <div>
                    <label htmlFor="req-details" className="block text-xs font-medium text-slate-700">
                      Details
                    </label>
                    <textarea
                      id="req-details"
                      rows={3}
                      value={reqDetails}
                      onChange={(e) => setReqDetails(e.target.value)}
                      placeholder="Specify what consent or physical document is needed from owner or Admin..."
                      className="mt-1 w-full rounded-lg border border-slate-300 p-3 text-sm text-slate-900"
                    />
                  </div>
                  <button
                    type="submit"
                    className="rounded-lg bg-blue-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    Submit Request
                  </button>
                </form>
              </div>
            )}

            {/* TAB 8: AUTOMATED REMINDERS & ALERTS */}
            {activeTab === 'reminders' && (
              <div className="space-y-6">
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        Upcoming Rent Due &amp; Lease Renewal Reminders
                      </h2>
                      <p className="mt-1 text-xs text-slate-600">
                        Automated browser push notifications, email alerts, and SMS status updates.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleEnablePush}
                      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {pushStatus === 'granted'
                        ? 'Push Notifications Enabled'
                        : 'Enable Push Notifications'}
                    </button>
                  </div>

                  {alertFeedback && (
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
                      <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                      {alertFeedback}
                    </div>
                  )}

                  <div className="mt-5 space-y-3">
                    {upcomingReminders.map((rem, idx) => (
                      <div
                        key={`${rem.dealId}-${rem.kind}-${idx}`}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-xs font-semibold text-blue-900">
                            {rem.kind} · Due <span className="font-mono tabular-nums">{rem.dueDate}</span>{' '}
                            (in {rem.daysUntil} days)
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">
                            {rem.propertyTitle}
                          </p>
                          <p className="mt-1 text-xs text-slate-600">{rem.summary}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            aria-label={`Select alert channel for ${rem.kind}`}
                            value={alertChannel}
                            onChange={(e) => setAlertChannel(e.target.value as AlertChannel)}
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                          >
                            <option value="email">Email</option>
                            <option value="sms">SMS</option>
                            <option value="push">Push</option>
                          </select>
                          <button
                            type="button"
                            onClick={() =>
                              handleTriggerAlert(
                                alertChannel,
                                rem.kind,
                                `${rem.kind}: ${rem.propertyTitle}`,
                                rem.summary,
                                rem.dueDate
                              )
                            }
                            className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                          >
                            Send Alert
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h3 className="font-display text-base font-bold text-slate-900">
                    Automated Email, SMS &amp; Push Dispatch Log
                  </h3>
                  <div className="mt-4 divide-y divide-slate-200">
                    {reminders.map((item) => (
                      <div
                        key={item.id}
                        className="py-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {item.title}{' '}
                            <span className="font-mono text-[11px] font-normal text-slate-500">
                              [{item.channel.toUpperCase()} · {item.referenceId || 'LOGGED'}]
                            </span>
                          </p>
                          <p className="text-xs text-slate-600">{item.message}</p>
                        </div>
                        <span className="font-mono text-[11px] tabular-nums text-emerald-800 font-semibold shrink-0">
                          Dispatched · {item.dueDate}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 9: PLATFORM ADMINISTRATOR DESK */}
            {activeTab === 'admin' && activeRole === 'admin' && roleAccess.allowed && (
              <div className="space-y-6">
                {/* Queue 1: Admin-Side Staff Approval Queue */}
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Admin-Side Staff Registration Approval Queue ({pendingAdminCount} Pending)
                  </h2>
                  <p className="mt-1 text-xs text-slate-600">
                    New Admin-side users (Paralegals, Field Registrars, Compliance &amp; Verification
                    Officers) require explicit confirmation by an existing Admin before gaining
                    Admin View permissions.
                  </p>

                  <div className="mt-4 divide-y divide-slate-200">
                    {adminRequests.map((req) => (
                      <div
                        key={req.id}
                        className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-xs font-semibold text-blue-900">
                            {req.requestedSubRole} · {req.jurisdictionCity} ·{' '}
                            <span className="font-mono text-slate-700">{req.credentialRef}</span>
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-slate-900">
                            {req.applicantName}{' '}
                            <span className="font-mono text-xs font-normal text-slate-500">
                              ({req.applicantEmail})
                            </span>
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">{req.notes}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {req.status === 'pending_approval' ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onReviewAdminRequest(req.id, 'approved')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Approve Admin Access
                              </button>
                              <button
                                type="button"
                                onClick={() => onReviewAdminRequest(req.id, 'rejected')}
                                className="inline-flex items-center gap-1 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                Reject
                              </button>
                            </>
                          ) : (
                            <span
                              className={`text-xs font-semibold capitalize ${
                                req.status === 'approved' ? 'text-emerald-800' : 'text-red-700'
                              }`}
                            >
                              {req.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Queue 2: Delegated Deal Registration & Physical Handover */}
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Admin Delegation &amp; Physical Registration Queue
                  </h2>
                  <div className="mt-4 space-y-4">
                    {deals.map((d) => (
                      <div key={d.id} className="rounded-xl border border-slate-200 p-4 space-y-3">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-xs font-semibold text-blue-900">
                              <span className="font-mono">{d.propertyCode}</span> · {d.delegationType} · {d.city}
                            </p>
                            <h3 className="text-sm font-bold text-slate-900">{d.propertyTitle}</h3>
                            <p className="text-xs text-slate-600">
                              Owner: {d.ownerName} · Tenant: {d.tenantName} ·{' '}
                              <span className="font-mono tabular-nums">
                                {formatInr(d.monthlyRentInr)}/mo
                              </span>
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              aria-label={`Deal status for ${d.propertyTitle}`}
                              value={d.status}
                              onChange={(e) =>
                                onAdvanceDealStatus(d.id, e.target.value as DealStatus)
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                            >
                              {Object.entries(DEAL_STATUS_LABELS).map(([k, label]) => (
                                <option key={k} value={k}>
                                  {label}
                                </option>
                              ))}
                            </select>

                            <select
                              aria-label={`Police verification status for ${d.propertyTitle}`}
                              value={d.policeVerificationStatus}
                              onChange={(e) =>
                                onAdvanceDealStatus(
                                  d.id,
                                  d.status,
                                  e.target.value as PoliceVerificationStatus
                                )
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                            >
                              <option value="pending">Police KYC: Pending</option>
                              <option value="submitted">Police KYC: Submitted</option>
                              <option value="acknowledged">Police KYC: Acknowledged</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Queue 3: Anti-Broker & Fraud Moderation */}
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Anti-Broker &amp; Fraud Moderation Queue
                  </h2>
                  {reports.length === 0 ? (
                    <p className="mt-4 text-xs text-slate-500">No reports in moderation queue.</p>
                  ) : (
                    <div className="mt-4 divide-y divide-slate-200">
                      {reports.map((rep) => (
                        <div
                          key={rep.id}
                          className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <p className="text-xs font-semibold text-red-700">
                              {rep.reason} · Status: {rep.status.replace(/_/g, ' ')}
                            </p>
                            <p className="mt-0.5 text-sm font-bold text-slate-900">
                              {rep.listingTitle}
                            </p>
                            <p className="mt-1 text-xs text-slate-600">
                              Reported by {rep.reporterName}: &ldquo;{rep.notes}&rdquo;
                            </p>
                          </div>

                          {rep.status === 'open' && (
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => onModerateReport(rep.id, 'remove_listing')}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-red-700 px-3 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Remove Broker Listing
                              </button>
                              <button
                                type="button"
                                onClick={() => onModerateReport(rep.id, 'dismiss')}
                                className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                Dismiss
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Queue 4: Owner Verification, Listing Inventory & App Data Control */}
                <div className="rounded-xl border border-slate-200 bg-white p-6">
                  <h2 className="font-display text-lg font-bold text-slate-900">
                    Owner Identity, Listing Status &amp; Property Schedule Registry
                  </h2>
                  <div className="mt-4 divide-y divide-slate-200">
                    {listings.map((lst) => (
                      <div
                        key={lst.id}
                        className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <p className="text-sm font-bold text-slate-900">
                            <span className="font-mono text-xs text-blue-900">{lst.propertyCode}</span>{' '}
                            · {lst.title}
                          </p>
                          <p className="text-xs text-slate-600">
                            {lst.ownerName} · {lst.city} · {lst.propertySchedule.surveyOrCtsNumber} ·
                            Status: <strong className="uppercase">{lst.status}</strong>
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {onAdminSetListingStatus && (
                            <select
                              aria-label={`Set status for ${lst.title}`}
                              value={lst.status}
                              onChange={(e) =>
                                onAdminSetListingStatus(
                                  lst.id,
                                  e.target.value as Listing['status']
                                )
                              }
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
                            >
                              <option value="active">Active</option>
                              <option value="under_review">Under Review</option>
                              <option value="removed_broker">Removed (Broker/Fraud)</option>
                            </select>
                          )}
                          <button
                            type="button"
                            onClick={() => onToggleVerifyListingOwner(lst.id)}
                            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                              lst.ownerVerified
                                ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                                : 'bg-blue-900 text-white hover:bg-blue-800'
                            }`}
                          >
                            {lst.ownerVerified ? (
                              <>
                                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                Verified Owner
                              </>
                            ) : (
                              <>
                                <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                Approve KYC
                              </>
                            )}
                          </button>
                          {onAdminDeleteListing && (
                            <button
                              type="button"
                              onClick={() => onAdminDeleteListing(lst.id)}
                              aria-label={`Delete listing ${lst.title}`}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Queue 5: All-Users Management Console */}
                <div
                  data-testid="admin-user-management"
                  className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
                >
                  <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                    <div>
                      <div className="flex items-center gap-2">
                        <Users className="h-4 w-4 text-blue-900" aria-hidden="true" />
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          All-Users &amp; Account Governance ({managedUsers.length})
                        </h2>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Manage registered Tenants, PG Guests, Owners, NRI Landlords, and verification
                        states across the platform.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <input
                        type="search"
                        aria-label="Search registered users"
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search name, email, KYC..."
                        className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                      />
                      <select
                        aria-label="Filter users by role"
                        value={userRoleFilter}
                        onChange={(e) =>
                          setUserRoleFilter(e.target.value as typeof userRoleFilter)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      >
                        <option value="all">All Roles</option>
                        <option value="tenant">Tenants / PG</option>
                        <option value="owner">Owners / NRI</option>
                        <option value="admin">Admins</option>
                      </select>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {filteredManagedUsers.length === 0 ? (
                      <p className="py-4 text-xs text-slate-500">
                        No registered user profiles match your filter.
                      </p>
                    ) : (
                      filteredManagedUsers.map((usr) => {
                        const isSelfOrBootstrap =
                          usr.email.toLowerCase() === bootstrapAdminEmail.toLowerCase() ||
                          usr.email.toLowerCase() === currentUserEmail.toLowerCase();
                        const userKey = usr.authUid || usr.id || usr.email;
                        const isSuspended = usr.accountStatus === 'suspended';
                        const isVerified = usr.verificationStatus === 'verified';

                        return (
                          <div
                            key={userKey}
                            className="flex flex-col justify-between gap-3 py-3.5 lg:flex-row lg:items-center"
                          >
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {usr.displayName}{' '}
                                <span className="font-mono text-xs font-normal text-slate-500">
                                  ({usr.email})
                                </span>
                              </p>
                              <p className="mt-0.5 text-xs text-slate-600">
                                Role: <strong className="uppercase">{usr.role}</strong>
                                {usr.isNRI ? ' · NRI' : ''} · {usr.city}, {usr.country} · Phone:{' '}
                                <span className="font-mono">{usr.phone}</span> · Ref:{' '}
                                <span className="font-mono">{usr.kycRef}</span> · Status:{' '}
                                <strong
                                  className={isSuspended ? 'text-red-700' : 'text-emerald-800'}
                                >
                                  {isSuspended ? 'SUSPENDED' : 'ACTIVE'}
                                </strong>{' '}
                                · KYC: <strong>{usr.verificationStatus || 'pending'}</strong>
                              </p>
                            </div>

                            {onManageUser && !isSelfOrBootstrap && (
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() =>
                                    onManageUser(userKey, {
                                      verificationStatus: isVerified ? 'pending' : 'verified',
                                    })
                                  }
                                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                                    isVerified
                                      ? 'border border-emerald-300 bg-emerald-50 text-emerald-900'
                                      : 'bg-blue-900 text-white hover:bg-blue-800'
                                  }`}
                                >
                                  {isVerified ? 'KYC Verified' : 'Verify KYC'}
                                </button>

                                {usr.role !== 'admin' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onManageUser(userKey, {
                                        role: usr.role === 'owner' ? 'tenant' : 'owner',
                                      })
                                    }
                                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                                  >
                                    Set {usr.role === 'owner' ? 'Tenant' : 'Owner'}
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() =>
                                    onManageUser(userKey, { isNRI: !usr.isNRI })
                                  }
                                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                                >
                                  {usr.isNRI ? 'Unmark NRI' : 'Mark NRI'}
                                </button>

                                <button
                                  type="button"
                                  onClick={() =>
                                    onManageUser(userKey, {
                                      accountStatus: isSuspended ? 'active' : 'suspended',
                                    })
                                  }
                                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                                    isSuspended
                                      ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                      : 'border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                                  }`}
                                >
                                  {isSuspended ? 'Reactivate' : 'Suspend'}
                                </button>

                                {onDeleteUser && usr.role !== 'admin' && (
                                  <button
                                    type="button"
                                    onClick={() => onDeleteUser(userKey)}
                                    className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Queue 6: Business, Sponsorship & Reviews App Data Management */}
                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
                    <div className="flex items-center gap-2">
                      <Briefcase className="h-4 w-4 text-blue-900" aria-hidden="true" />
                      <h2 className="font-display text-base font-bold text-slate-900">
                        Business &amp; Advertiser Inquiries ({businessInquiries.length})
                      </h2>
                    </div>
                    {businessInquiries.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No business or sponsorship inquiries submitted yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-200">
                        {businessInquiries.map((inq) => (
                          <div key={inq.id} className="py-3 space-y-1.5 text-xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-slate-900">
                                {inq.companyName} · {inq.category}
                              </span>
                              {onUpdateBusinessInquiryStatus && (
                                <select
                                  aria-label={`Status for business inquiry from ${inq.companyName}`}
                                  value={inq.status}
                                  onChange={(e) =>
                                    onUpdateBusinessInquiryStatus(
                                      inq.id,
                                      e.target.value as BusinessInquiry['status']
                                    )
                                  }
                                  className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold"
                                >
                                  <option value="new">New</option>
                                  <option value="reviewed">Reviewed</option>
                                  <option value="responded">Responded</option>
                                </select>
                              )}
                            </div>
                            <p className="text-slate-600">
                              {inq.contactName} ({inq.email} · {inq.phone}) · Scope:{' '}
                              <strong>{inq.targetSection}</strong>
                            </p>
                            <p className="text-slate-700">{inq.message}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-6 space-y-3">
                    <h2 className="font-display text-base font-bold text-slate-900">
                      Published Client Reviews Moderation ({reviews.length})
                    </h2>
                    <div className="divide-y divide-slate-200 max-h-72 overflow-y-auto">
                      {reviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="py-3 flex items-start justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-bold text-slate-900">
                              {rev.headline} ({rev.rating}★)
                            </p>
                            <p className="text-slate-600">
                              {rev.authorName} · {rev.city} · {rev.propertyType}
                            </p>
                          </div>
                          {onAdminDeleteReview && (
                            <button
                              type="button"
                              onClick={() => onAdminDeleteReview(rev.id)}
                              className="rounded-md border border-red-200 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 shrink-0 cursor-pointer"
                            >
                              Remove
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Queue 7: DEVELOPER-ONLY AD LINK MONETIZATION MANAGER (zsarfreelance@gmail.com strictly) */}
                {isDeveloper && (
                  <div
                    data-testid="developer-ad-manager"
                    className="rounded-2xl border border-blue-200 bg-blue-50/40 p-6 space-y-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-blue-200 pb-4">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-blue-900">
                          <Megaphone className="h-4 w-4" aria-hidden="true" />
                          Developer-Only Revenue &amp; Advertiser Link Console
                        </p>
                        <h2 className="mt-1 font-display text-lg font-bold text-slate-900">
                          Paste Advertiser Links &amp; Manage Sponsored Placements
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-600">
                          Strictly visible only to Principal Developer{' '}
                          <strong className="font-mono">{bootstrapAdminEmail}</strong>. Active ads
                          render cleanly across selected sections without disrupting property search.
                        </p>
                      </div>
                      <span className="font-mono text-xs font-semibold text-blue-900">
                        {ads.filter((a) => a.active).length} Active / {ads.length} Total
                      </span>
                    </div>

                    {onCreateAd && (
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const check = validateAdvertiserAdInput({
                            advertiserName: adBrand,
                            headline: adHeadline,
                            description: adDesc,
                            targetUrl: adTargetUrl,
                            ctaLabel: adCtaLabel,
                            placement: adPlacement,
                            imageUrl: adImageUrl,
                          });
                          if (!check.valid) {
                            setAdError(check.error || 'Verify all advertiser fields.');
                            return;
                          }
                          setAdError(null);
                          setAdSubmitting(true);
                          try {
                            const res = await onCreateAd({
                              advertiserName: adBrand.trim(),
                              headline: adHeadline.trim(),
                              description: adDesc.trim(),
                              targetUrl: adTargetUrl.trim(),
                              ctaLabel: adCtaLabel.trim() || 'Explore Offer',
                              placement: adPlacement,
                              imageUrl: adImageUrl.trim() || undefined,
                              active: true,
                            });
                            if (res && !res.ok) {
                              setAdError(res.error || 'Could not publish advertiser link.');
                              return;
                            }
                            setAdBrand('');
                            setAdHeadline('');
                            setAdDesc('');
                            setAdTargetUrl('');
                            setAdImageUrl('');
                          } finally {
                            setAdSubmitting(false);
                          }
                        }}
                        className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
                      >
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label htmlFor="ad-brand" className="block text-xs font-medium text-slate-700">
                              Sponsor / Advertiser Name
                            </label>
                            <input
                              id="ad-brand"
                              type="text"
                              value={adBrand}
                              onChange={(e) => setAdBrand(e.target.value)}
                              placeholder="e.g. UrbanShift Packers & Movers"
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                            />
                          </div>
                          <div>
                            <label htmlFor="ad-placement" className="block text-xs font-medium text-slate-700">
                              App Section Placement
                            </label>
                            <select
                              id="ad-placement"
                              value={adPlacement}
                              onChange={(e) => setAdPlacement(e.target.value as AdPlacement)}
                              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                            >
                              <option value="browse_banner">Browse Properties Banner</option>
                              <option value="legal_calculator">Legal &amp; Stamp Duty Calculator</option>
                              <option value="faq_reviews">FAQ &amp; Reviews Section</option>
                              <option value="support_page">Support Developer Mission</option>
                              <option value="workspace_footer">Authenticated Workspace Footer</option>
                            </select>
                          </div>
                          <div>
                            <label htmlFor="ad-cta" className="block text-xs font-medium text-slate-700">
                              CTA Button Label
                            </label>
                            <input
                              id="ad-cta"
                              type="text"
                              value={adCtaLabel}
                              onChange={(e) => setAdCtaLabel(e.target.value)}
                              placeholder="Visit Partner"
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="ad-target-url" className="block text-xs font-medium text-slate-700">
                              Advertiser Target Link (Paste https:// URL)
                            </label>
                            <input
                              id="ad-target-url"
                              type="url"
                              value={adTargetUrl}
                              onChange={(e) => setAdTargetUrl(e.target.value)}
                              placeholder="https://partner.example.in/offer"
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                            />
                          </div>
                          <div>
                            <label htmlFor="ad-image-url" className="block text-xs font-medium text-slate-700">
                              Banner Thumbnail URL (Optional https://)
                            </label>
                            <input
                              id="ad-image-url"
                              type="url"
                              value={adImageUrl}
                              onChange={(e) => setAdImageUrl(e.target.value)}
                              placeholder="https://partner.example.in/banner.jpg"
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label htmlFor="ad-headline" className="block text-xs font-medium text-slate-700">
                              Sponsored Headline
                            </label>
                            <input
                              id="ad-headline"
                              type="text"
                              value={adHeadline}
                              onChange={(e) => setAdHeadline(e.target.value)}
                              placeholder="Zero-Damage Home Relocation Across Metro Cities"
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                            />
                          </div>
                          <div>
                            <label htmlFor="ad-desc" className="block text-xs font-medium text-slate-700">
                              Short Offer Description
                            </label>
                            <input
                              id="ad-desc"
                              type="text"
                              value={adDesc}
                              onChange={(e) => setAdDesc(e.target.value)}
                              placeholder="Flat 15% off for verified NivasDirect tenants & owners."
                              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                            />
                          </div>
                        </div>

                        {adError && (
                          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
                            {adError}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={adSubmitting}
                          data-testid="publish-ad-link-btn"
                          className="rounded-lg bg-blue-900 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                        >
                          {adSubmitting ? 'Publishing Ad Slot...' : 'Publish Advertiser Link'}
                        </button>
                      </form>
                    )}

                    {/* Existing Developer Ad Inventory */}
                    <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-200">
                      {ads.length === 0 ? (
                        <p className="p-4 text-xs text-slate-500">
                          No sponsored ad links published yet. Paste a partner link above to start.
                        </p>
                      ) : (
                        ads.map((ad) => (
                          <div
                            key={ad.id}
                            className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-blue-900">
                                {ad.advertiserName} · Placement:{' '}
                                <span className="font-mono">{ad.placement}</span> ·{' '}
                                <span
                                  className={
                                    ad.active ? 'text-emerald-700' : 'text-slate-500'
                                  }
                                >
                                  {ad.active ? 'LIVE' : 'PAUSED'}
                                </span>
                              </p>
                              <p className="mt-0.5 text-sm font-bold text-slate-900 truncate">
                                {ad.headline}
                              </p>
                              <a
                                href={ad.targetUrl}
                                target="_blank"
                                rel="noopener noreferrer sponsored"
                                className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 hover:text-blue-900 truncate max-w-md"
                              >
                                {ad.targetUrl}
                                <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                              </a>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {onToggleAd && (
                                <button
                                  type="button"
                                  onClick={() => onToggleAd(ad.id, !ad.active)}
                                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                                >
                                  {ad.active ? 'Pause Ad' : 'Activate Ad'}
                                </button>
                              )}
                              {onDeleteAd && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteAd(ad.id)}
                                  className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                                >
                                  Delete
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <SponsoredAdSlot
              ads={ads}
              placement="workspace_footer"
              onOpenBusinessContact={onOpenBusinessContact}
            />
          </div>
        </div>
      )}
    </div>
  );
};
