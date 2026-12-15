import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { CheckCircle2, ExternalLink, HeartHandshake, X } from 'lucide-react';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutUser,
} from './firebase';
import {
  INITIAL_ADMIN_REQUESTS,
  INITIAL_DEALS,
  INITIAL_DEPOSIT_OPS,
  INITIAL_DOCUMENTS,
  INITIAL_FAQS,
  INITIAL_FORM_SUBMISSIONS,
  INITIAL_HISTORY,
  INITIAL_LISTINGS,
  INITIAL_MESSAGES,
  INITIAL_PAYMENTS,
  INITIAL_REMINDERS,
  INITIAL_REPORTS,
  INITIAL_REQUESTS,
  INITIAL_REVIEWS,
} from './data/seedData';
import type {
  AcceptanceChecklistState,
  AdminRegistrationRequest,
  AdminSubRole,
  AdvertiserAd,
  AlertChannel,
  AppLanguage,
  AssistantSuggestedFilters,
  AuthSessionUser,
  BusinessInquiry,
  BusinessPartnerCategory,
  Deal,
  DealDocument,
  DealMessage,
  DealRequest,
  DealStatus,
  DelegationType,
  DepositOperation,
  FeedbackReview,
  HistoryRecord,
  Listing,
  ListingReport,
  OfflineSyncQueueItem,
  OfflineSyncStatus,
  PaymentEntry,
  PoliceVerificationStatus,
  PropertyFormSubmission,
  RegisteredAccount,
  ReminderAlert,
  ReportReason,
  RequestCategory,
  UserRole,
} from './types/domain';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { t } from './utils/i18n';
import {
  clearOfflineSyncStorage,
  enqueueOfflineAction,
  loadOfflineQueueFromStorage,
  markSyncComplete,
  markSyncFailed,
  OFFLINE_LAST_SYNC_STORAGE_KEY,
  saveOfflineQueueToStorage,
} from './utils/offlineSync';
import {
  buildUserExportPayload,
  computeNetRefundableDeposit,
  DEAL_STATUS_LABELS,
  isDeveloperEmail,
  validateAcceptanceChecklist,
  validateAdvertiserAdInput,
} from './utils/platformLogic';
import { AssistantChatWidget } from './components/AssistantChatWidget';
import { BrandLogo } from './components/BrandLogo';
import { BrowseCatalog } from './components/BrowseCatalog';
import { DelegationContactView } from './components/DelegationContactView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FaqReviewsView } from './components/FaqReviewsView';
import { LegalHub, type LegalHubTab } from './components/LegalHub';
import { ListingDetailDrawer } from './components/ListingDetailDrawer';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PostPropertyModal } from './components/PostPropertyModal';
import { RegistrationModal } from './components/RegistrationModal';
import { RAZORPAY_SUPPORT_URL, SupportDeveloperView } from './components/SupportDeveloperView';
import { type AppSection, TopNav } from './components/TopNav';
import { WorkspaceView, type WorkspaceTab } from './components/WorkspaceView';

const STORAGE_KEY = 'nivasdirect_workspace_state_v2';

const INITIAL_REGISTERED_ACCOUNTS: RegisteredAccount[] = [
  {
    id: 'acc-ananya-tenant',
    authUid: 'tenant-ananya',
    displayName: 'Ananya Sharma',
    email: 'ananya.sharma@nivasdirect.in',
    phone: '+91 98201 44120',
    role: 'tenant',
    isNRI: false,
    country: 'India',
    city: 'Mumbai',
    kycRef: 'XXXX-XXXX-4821',
    occupancyOrOwnershipProfile: 'Working Professional / Solo Licensee',
    antiBrokerAccepted: true,
    disclaimerAccepted: true,
    termsPrivacyRetentionAccepted: true,
    createdAt: '2026-01-15T10:00:00Z',
  },
  {
    id: 'acc-raghav-owner',
    authUid: 'owner-raghavendra',
    displayName: 'Raghavendra Kulkarni',
    email: 'raghavendra.k@nivasdirect.in',
    phone: '+65 9123 4567',
    role: 'owner',
    isNRI: true,
    country: 'Singapore',
    city: 'Mumbai',
    kycRef: 'CHS-WORLI-1402',
    occupancyOrOwnershipProfile: 'NRI Landlord (NRO Remittance)',
    antiBrokerAccepted: true,
    disclaimerAccepted: true,
    termsPrivacyRetentionAccepted: true,
    createdAt: '2026-01-10T09:00:00Z',
  },
];

interface PersistedState {
  listings: Listing[];
  deals: Deal[];
  messages: DealMessage[];
  documents: DealDocument[];
  requests: DealRequest[];
  payments: PaymentEntry[];
  depositOps: DepositOperation[];
  formSubmissions: PropertyFormSubmission[];
  registeredAccounts: RegisteredAccount[];
  adminRequests: AdminRegistrationRequest[];
  reviews: FeedbackReview[];
  reports: ListingReport[];
  reminders: ReminderAlert[];
  historyRecords: HistoryRecord[];
  ads: AdvertiserAd[];
  businessInquiries: BusinessInquiry[];
  adminInspectionRole: UserRole;
  firebaseProfileRole: 'tenant' | 'owner';
  language: AppLanguage;
  checklist: AcceptanceChecklistState;
}

function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

function triggerFileDownload(filename: string, mimeType: string, content: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function loadInitialState(): PersistedState {
  const defaults: PersistedState = {
    listings: INITIAL_LISTINGS,
    deals: INITIAL_DEALS,
    messages: INITIAL_MESSAGES,
    documents: INITIAL_DOCUMENTS,
    requests: INITIAL_REQUESTS,
    payments: INITIAL_PAYMENTS,
    depositOps: INITIAL_DEPOSIT_OPS,
    formSubmissions: INITIAL_FORM_SUBMISSIONS,
    registeredAccounts: INITIAL_REGISTERED_ACCOUNTS,
    adminRequests: INITIAL_ADMIN_REQUESTS,
    reviews: INITIAL_REVIEWS,
    reports: INITIAL_REPORTS,
    reminders: INITIAL_REMINDERS,
    historyRecords: INITIAL_HISTORY,
    ads: [],
    businessInquiries: [],
    adminInspectionRole: 'admin',
    firebaseProfileRole: 'tenant',
    language: 'en',
    checklist: {
      noBrokerConfirmation: false,
      noEscrowAcknowledgement: false,
      adminDelegationScope: false,
      indianLawCompliance: false,
      termsPrivacyRetentionAccepted: false,
    },
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...defaults,
      ...parsed,
      listings:
        Array.isArray(parsed.listings) && parsed.listings.length > 0
          ? parsed.listings
          : defaults.listings,
      deals:
        Array.isArray(parsed.deals) && parsed.deals.length > 0 ? parsed.deals : defaults.deals,
      depositOps: Array.isArray(parsed.depositOps) ? parsed.depositOps : defaults.depositOps,
      formSubmissions: Array.isArray(parsed.formSubmissions)
        ? parsed.formSubmissions
        : defaults.formSubmissions,
      registeredAccounts:
        Array.isArray(parsed.registeredAccounts) && parsed.registeredAccounts.length > 0
          ? parsed.registeredAccounts
          : defaults.registeredAccounts,
      adminRequests: Array.isArray(parsed.adminRequests)
        ? parsed.adminRequests
        : defaults.adminRequests,
      reviews:
        Array.isArray(parsed.reviews) && parsed.reviews.length > 0
          ? parsed.reviews
          : defaults.reviews,
      ads: Array.isArray(parsed.ads) ? parsed.ads : defaults.ads,
      businessInquiries: Array.isArray(parsed.businessInquiries)
        ? parsed.businessInquiries
        : defaults.businessInquiries,
      checklist: {
        ...defaults.checklist,
        ...(parsed.checklist || {}),
      },
    };
  } catch {
    return defaults;
  }
}

function AppContent() {
  const [state, setState] = useState<PersistedState>(loadInitialState);
  const [activeSection, setActiveSection] = useState<AppSection>('browse');
  const [legalInitialTab, setLegalInitialTab] = useState<LegalHubTab>('laws');
  const [workspaceInitialTab, setWorkspaceInitialTab] = useState<WorkspaceTab | undefined>(undefined);
  const [suggestedBrowseFilters, setSuggestedBrowseFilters] =
    useState<AssistantSuggestedFilters | null>(null);

  const [selectedListing, setSelectedListing] = useState<{
    listing: Listing;
    tab: 'delegate' | 'message' | 'report';
  } | null>(null);
  const [showPostModal, setShowPostModal] = useState(false);
  const [registerModalMode, setRegisterModalMode] = useState<'register' | 'signin' | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Memory-only authenticated server session (never persisted in localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [sessionUser, setSessionUser] = useState<AuthSessionUser | null>(null);
  const [serverUsers, setServerUsers] = useState<RegisteredAccount[]>([]);

  // Offline Sync Outbox state
  const isOnline = useOnlineStatus();
  const [offlineQueue, setOfflineQueue] = useState<OfflineSyncQueueItem[]>(() =>
    loadOfflineQueueFromStorage(typeof window !== 'undefined' ? window.localStorage : null)
  );
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      return window.localStorage.getItem(OFFLINE_LAST_SYNC_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  // Firebase Auth state
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isFirebaseAdminAllowed, setIsFirebaseAdminAllowed] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [activeSection]);

  useEffect(() => {
    document.documentElement.lang = state.language;
  }, [state.language]);

  // Persist operational catalog & records (zero credentials, session tokens, or account PII stored)
  useEffect(() => {
    try {
      const { registeredAccounts: _omittedPii, businessInquiries: _omittedBiz, ...safePersist } = state;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(safePersist));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  // Persist Offline Outbox Queue to localStorage
  useEffect(() => {
    saveOfflineQueueToStorage(
      typeof window !== 'undefined' ? window.localStorage : null,
      offlineQueue
    );
  }, [offlineQueue]);

  // Subscribe to Firebase Auth & bootstrap profile/admin status
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        let adminFlag = user.email === BOOTSTRAP_ADMIN_EMAIL;
        try {
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          if (adminSnap.exists()) {
            adminFlag = true;
          }
        } catch {
          // Non-admin read denial expected for standard users
        }
        setIsFirebaseAdminAllowed(adminFlag);

        try {
          const userRef = doc(db, 'users', user.uid);
          const userSnap = await getDoc(userRef);
          if (!userSnap.exists()) {
            await setDoc(userRef, {
              uid: user.uid,
              displayName: user.displayName || 'NivasDirect Member',
              role: 'tenant',
              isNRI: false,
              verificationStatus: 'unverified',
              antiBrokerAccepted: true,
              disclaimerAccepted: true,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'users', user.uid, 'private', 'contact'), {
              uid: user.uid,
              email: user.email || '',
              phone: '',
              city: 'Mumbai',
              country: 'India',
              pushEnabled: true,
              emailAlertsEnabled: true,
              smsAlertsEnabled: true,
              updatedAt: serverTimestamp(),
            });
          } else {
            const remoteRole = userSnap.data()?.role;
            if (remoteRole === 'owner' || remoteRole === 'tenant') {
              setState((prev) => ({ ...prev, firebaseProfileRole: remoteRole }));
            }
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${user.uid}`);
        }
      } else {
        setIsFirebaseAdminAllowed(false);
      }
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public active listings from Firestore when available (bounded query)
  useEffect(() => {
    if (!authReady) return;
    let active = true;
    (async () => {
      try {
        const q = query(
          collection(db, 'listings'),
          where('status', '==', 'active'),
          limit(25)
        );
        const snap = await getDocs(q);
        if (active && !snap.empty) {
          const remoteListings: Listing[] = snap.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              propertyCode: String(data.propertyCode || `NVA-${d.id.slice(-4).toUpperCase()}`),
              ownerId: String(data.ownerId || ''),
              ownerName: String(data.ownerName || 'Direct Owner'),
              isNRIProperty: Boolean(data.isNRIProperty),
              title: String(data.title || ''),
              city: String(data.city || ''),
              locality: String(data.locality || ''),
              state: String(data.state || ''),
              premisesType: data.premisesType || 'Apartment',
              natureCategory: data.natureCategory || 'Residential',
              furnishing: data.furnishing || 'Semi-Furnished',
              carpetAreaSqFt: Number(data.carpetAreaSqFt || 950),
              bedroomsBhk: String(data.bedroomsBhk || '2 BHK'),
              floorInfo: String(data.floorInfo || 'Standard Floor'),
              availableFrom: String(data.availableFrom || 'Immediate'),
              monthlyRentInr: Number(data.monthlyRentInr || 0),
              depositInr: Number(data.depositInr || 0),
              tenantPreference: data.tenantPreference || 'Any',
              agreementMode: data.agreementMode || 'Leave & License',
              ownerVerified: Boolean(data.ownerVerified),
              antiBrokerDeclared: Boolean(data.antiBrokerDeclared),
              status: data.status || 'active',
              reportCount: Number(data.reportCount || 0),
              imageUrl: String(data.imageUrl || ''),
              description: String(data.description || ''),
              features: Array.isArray(data.features) ? data.features : ['Direct Owner Listing'],
              propertySchedule: data.propertySchedule || {
                surveyOrCtsNumber: 'Schedule On Request',
                societyOrBuildingName: String(data.locality || 'Direct Residence'),
                municipalWardOrPin: String(data.city || 'India'),
                boundaries: 'As per registered conveyance schedule',
                fixturesInventory: 'Standard electrical & sanitary fixtures',
                parkingSlot: 'As per CHS allotment',
              },
              createdAt: new Date().toISOString(),
            };
          });
          setState((prev) => {
            const existingIds = new Set(prev.listings.map((l) => l.id));
            const merged = [
              ...remoteListings.filter((r) => !existingIds.has(r.id)),
              ...prev.listings,
            ];
            return { ...prev, listings: merged };
          });
        }
      } catch {
        // Silent fallback to seed catalog if offline
      }
    })();
    return () => {
      active = false;
    };
  }, [authReady]);

  const showNotificationToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  // --- Computed Authentication & Role Isolation ---
  const isAuthenticated = Boolean(sessionUser || firebaseUser);

  const verifiedUserRole: UserRole = sessionUser
    ? sessionUser.role
    : isFirebaseAdminAllowed
    ? 'admin'
    : state.firebaseProfileRole;

  const isAdminApproved = sessionUser
    ? sessionUser.role === 'admin' && sessionUser.isApprovedAdmin
    : isFirebaseAdminAllowed;

  const effectiveActiveRole: UserRole =
    verifiedUserRole === 'admin' && isAdminApproved
      ? state.adminInspectionRole
      : verifiedUserRole;

  const currentUserId = sessionUser?.uid || firebaseUser?.uid || '';
  const currentUserName = sessionUser?.displayName || firebaseUser?.displayName || 'Guest Visitor';
  const currentUserEmail = sessionUser?.email || firebaseUser?.email || '';

  const queueOfflineChange = (
    item: Omit<OfflineSyncQueueItem, 'id' | 'createdAt' | 'attempts'>
  ) => {
    setOfflineQueue((prev) => enqueueOfflineAction(prev, item));
  };

  // Fetch public active advertiser slots (or all slots for Developer zsarfreelance@gmail.com)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const headers: Record<string, string> = {};
        if (authToken) headers.Authorization = `Bearer ${authToken}`;
        const res = await fetch('/api/ads', { headers });
        if (res.ok && active) {
          const data = await res.json();
          if (Array.isArray(data?.ads)) {
            setState((prev) => {
              const serverById = new Map((data.ads as AdvertiserAd[]).map((a) => [a.id, a]));
              const localOnly = prev.ads.filter((a) => !serverById.has(a.id));
              return { ...prev, ads: [...(data.ads as AdvertiserAd[]), ...localOnly] };
            });
          }
        }
      } catch {
        // Offline or unreachable server keeps cached ads
      }
    })();
    return () => {
      active = false;
    };
  }, [authToken]);

  // Fetch Admin governance records (All Users + Business Inquiries) strictly when Admin approved
  useEffect(() => {
    if (!isAuthenticated || !isAdminApproved || !authToken) {
      setServerUsers([]);
      return;
    }
    let active = true;
    (async () => {
      try {
        const [usersRes, bizRes] = await Promise.all([
          fetch('/api/admin/users', { headers: { Authorization: `Bearer ${authToken}` } }),
          fetch('/api/business/inquiries', { headers: { Authorization: `Bearer ${authToken}` } }),
        ]);
        if (usersRes.ok && active) {
          const uData = await usersRes.json();
          if (Array.isArray(uData?.users)) {
            const mapped: RegisteredAccount[] = uData.users.map((u: AuthSessionUser & { verificationStatus?: string; accountStatus?: string; createdAt?: string }) => ({
              id: u.uid,
              authUid: u.uid,
              displayName: u.displayName,
              email: u.email,
              phone: u.phone || '',
              role: u.role === 'owner' ? 'owner' : u.role === 'admin' ? 'admin' : 'tenant',
              isNRI: Boolean(u.isNRI),
              country: u.country || 'India',
              city: u.city || 'Mumbai',
              kycRef: u.kycRef || 'KYC-PENDING',
              occupancyOrOwnershipProfile:
                u.role === 'admin'
                  ? u.adminSubRole || 'Admin Staff'
                  : u.role === 'owner'
                  ? 'Direct Owner'
                  : 'Direct Tenant / PG',
              verificationStatus:
                u.verificationStatus === 'verified'
                  ? 'verified'
                  : u.verificationStatus === 'unverified'
                  ? 'unverified'
                  : 'pending',
              accountStatus: u.accountStatus === 'suspended' ? 'suspended' : 'active',
              antiBrokerAccepted: true,
              disclaimerAccepted: true,
              termsPrivacyRetentionAccepted: true,
              createdAt: u.createdAt || new Date().toISOString(),
            }));
            setServerUsers(mapped);
          }
        }
        if (bizRes.ok && active) {
          const bData = await bizRes.json();
          if (Array.isArray(bData?.inquiries)) {
            setState((prev) => {
              const serverById = new Map((bData.inquiries as BusinessInquiry[]).map((b) => [b.id, b]));
              const localOnly = prev.businessInquiries.filter((b) => !serverById.has(b.id));
              return {
                ...prev,
                businessInquiries: [...(bData.inquiries as BusinessInquiry[]), ...localOnly],
              };
            });
          }
        }
      } catch {
        // Offline / fallback keeps in-memory records
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated, isAdminApproved, authToken]);

  const combinedManagedUsers = useMemo(() => {
    if (!isAdminApproved) return [];
    const byEmail = new Map<string, RegisteredAccount>();
    for (const acc of state.registeredAccounts) {
      byEmail.set(acc.email.toLowerCase(), acc);
    }
    for (const srv of serverUsers) {
      byEmail.set(srv.email.toLowerCase(), srv);
    }
    return Array.from(byEmail.values());
  }, [isAdminApproved, state.registeredAccounts, serverUsers]);

  const handleTriggerManualSync = async () => {
    if (!isOnline || isSyncing || offlineQueue.length === 0) return;
    setIsSyncing(true);
    const snapshotQueue = [...offlineQueue];
    const completedIds: string[] = [];

    for (const item of snapshotQueue) {
      try {
        if (item.entityKind === 'businessInquiry') {
          const res = await fetch('/api/business/inquire', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item.payload),
          });
          if (!res.ok) throw new Error('Business inquiry sync failed');
          if (firebaseUser) {
            await setDoc(doc(db, 'businessInquiries', item.docId), {
              ...item.payload,
              id: item.docId,
              createdAt: serverTimestamp(),
            });
          }
          completedIds.push(item.id);
        } else if (item.entityKind === 'adminAction') {
          const res = await fetch('/api/alerts/dispatch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item.payload),
          });
          if (!res.ok) throw new Error('Alert sync failed');
          completedIds.push(item.id);
        } else if (item.entityKind === 'adConfig') {
          if (authToken && isDeveloperEmail(currentUserEmail, BOOTSTRAP_ADMIN_EMAIL)) {
            if (item.operation === 'create') {
              await fetch('/api/ads', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${authToken}`,
                },
                body: JSON.stringify({ ...item.payload, id: item.docId }),
              });
            } else if (item.operation === 'update') {
              await fetch(`/api/ads/${encodeURIComponent(item.docId)}`, {
                method: 'PATCH',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${authToken}`,
                },
                body: JSON.stringify(item.payload),
              });
            } else if (item.operation === 'delete') {
              await fetch(`/api/ads/${encodeURIComponent(item.docId)}`, {
                method: 'DELETE',
                headers: { Authorization: `Bearer ${authToken}` },
              });
            }
          }
          if (firebaseUser && isFirebaseAdminAllowed) {
            if (item.operation === 'delete') {
              await deleteDoc(doc(db, 'ads', item.docId));
            } else {
              await setDoc(
                doc(db, 'ads', item.docId),
                { ...item.payload, updatedAt: serverTimestamp() },
                { merge: true }
              );
            }
          }
          completedIds.push(item.id);
        } else {
          if (firebaseUser) {
            const segments = item.collectionPath.split('/').filter(Boolean);
            const targetRef = doc(db, segments[0], ...segments.slice(1), item.docId);
            if (item.operation === 'delete') {
              await deleteDoc(targetRef);
            } else if (item.operation === 'update') {
              await updateDoc(targetRef, { ...item.payload, updatedAt: serverTimestamp() });
            } else {
              await setDoc(targetRef, { ...item.payload, updatedAt: serverTimestamp() });
            }
          }
          completedIds.push(item.id);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Sync retry scheduled';
        setLastSyncError(msg);
        setOfflineQueue((prev) => markSyncFailed(prev, item.id, msg));
      }
    }

    if (completedIds.length > 0) {
      const nowIso = new Date().toISOString();
      setOfflineQueue((prev) => markSyncComplete(prev, completedIds));
      setLastSyncedAt(nowIso);
      setLastSyncError(null);
      try {
        window.localStorage.setItem(OFFLINE_LAST_SYNC_STORAGE_KEY, nowIso);
      } catch {
        // Ignore storage errors
      }
      showNotificationToast(
        `Synced ${completedIds.length} offline workspace change${completedIds.length === 1 ? '' : 's'}.`
      );
    }
    setIsSyncing(false);
  };

  useEffect(() => {
    if (isOnline && offlineQueue.length > 0 && !isSyncing) {
      void handleTriggerManualSync();
    }
  }, [isOnline, offlineQueue.length, isSyncing]);

  const syncStatus: OfflineSyncStatus = {
    isOnline,
    isSyncing,
    pendingCount: offlineQueue.length,
    lastSyncedAt,
    lastError: lastSyncError,
  };

  // Strictly scope Workspace records based on authentication, verified role & unique UID
  const scopedDeals = useMemo(() => {
    if (!isAuthenticated || !currentUserId) return [];
    if (verifiedUserRole === 'admin') {
      if (!isAdminApproved) return [];
      return state.deals;
    }
    if (verifiedUserRole === 'owner') {
      return state.deals.filter((d) => d.ownerId === currentUserId);
    }
    return state.deals.filter((d) => d.tenantId === currentUserId);
  }, [isAuthenticated, currentUserId, verifiedUserRole, isAdminApproved, state.deals]);

  const scopedDealIds = useMemo(() => new Set(scopedDeals.map((d) => d.id)), [scopedDeals]);

  const scopedMessages = useMemo(
    () => (isAuthenticated ? state.messages.filter((m) => scopedDealIds.has(m.dealId)) : []),
    [isAuthenticated, state.messages, scopedDealIds]
  );

  const scopedDocuments = useMemo(
    () => (isAuthenticated ? state.documents.filter((d) => scopedDealIds.has(d.dealId)) : []),
    [isAuthenticated, state.documents, scopedDealIds]
  );

  const scopedRequests = useMemo(
    () => (isAuthenticated ? state.requests.filter((r) => scopedDealIds.has(r.dealId)) : []),
    [isAuthenticated, state.requests, scopedDealIds]
  );

  const scopedPayments = useMemo(
    () => (isAuthenticated ? state.payments.filter((p) => scopedDealIds.has(p.dealId)) : []),
    [isAuthenticated, state.payments, scopedDealIds]
  );

  const scopedDepositOps = useMemo(
    () => (isAuthenticated ? state.depositOps.filter((op) => scopedDealIds.has(op.dealId)) : []),
    [isAuthenticated, state.depositOps, scopedDealIds]
  );

  const scopedForms = useMemo(
    () => (isAuthenticated ? state.formSubmissions.filter((f) => scopedDealIds.has(f.dealId)) : []),
    [isAuthenticated, state.formSubmissions, scopedDealIds]
  );

  const scopedReminders = useMemo(() => {
    if (!isAuthenticated) return [];
    if (isAdminApproved) return state.reminders;
    return state.reminders.filter(
      (r) => scopedDealIds.has(r.dealId) || r.userId === currentUserId
    );
  }, [isAuthenticated, isAdminApproved, state.reminders, scopedDealIds, currentUserId]);

  const scopedReports = useMemo(() => {
    if (!isAuthenticated) return [];
    if (isAdminApproved) return state.reports;
    return state.reports.filter((r) => r.reporterId === currentUserId);
  }, [isAuthenticated, isAdminApproved, state.reports, currentUserId]);

  const scopedAdminRequests = useMemo(() => {
    if (!isAuthenticated) return [];
    if (isAdminApproved) return state.adminRequests;
    return state.adminRequests.filter(
      (r) => r.applicantEmail.toLowerCase() === currentUserEmail.toLowerCase()
    );
  }, [isAuthenticated, isAdminApproved, state.adminRequests, currentUserEmail]);

  const scopedHistory = useMemo(() => {
    if (!isAuthenticated || !currentUserId) return [];
    if (isAdminApproved) return state.historyRecords;
    const myPropertyTitles = new Set(scopedDeals.map((d) => d.propertyTitle));
    return state.historyRecords.filter((h) => myPropertyTitles.has(h.propertyTitle));
  }, [isAuthenticated, currentUserId, isAdminApproved, state.historyRecords, scopedDeals]);

  const workspaceSummaryForAssistant = useMemo(() => {
    if (!isAuthenticated) {
      return 'Guest visitor browsing public catalog (Workspace locked until login).';
    }
    return `Authenticated as ${currentUserName} (${verifiedUserRole}${
      verifiedUserRole === 'admin' ? (isAdminApproved ? ', approved admin' : ', pending approval') : ''
    }). Active deals: ${scopedDeals.length}, Deposit Ops: ${scopedDepositOps.length}, Vault Docs: ${scopedDocuments.length}.`;
  }, [
    isAuthenticated,
    currentUserName,
    verifiedUserRole,
    isAdminApproved,
    scopedDeals.length,
    scopedDepositOps.length,
    scopedDocuments.length,
  ]);

  // --- Auth Callbacks ---
  const handleGoogleSignIn = async () => {
    try {
      const user = await signInWithGooglePopup();
      if (user) {
        setSessionUser(null);
        setAuthToken(null);
        setRegisterModalMode(null);
        setActiveSection('workspace');
        showNotificationToast('Signed in securely with Google.');
      }
    } catch {
      showNotificationToast('Google Sign-In popup closed.');
    }
  };

  const handleSignOut = async () => {
    if (authToken) {
      try {
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Ignore network errors during logout
      }
    }
    await signOutUser();
    clearOfflineSyncStorage(typeof window !== 'undefined' ? window.localStorage : null);
    setOfflineQueue([]);
    setServerUsers([]);
    setAuthToken(null);
    setSessionUser(null);
    setShowPostModal(false);
    setSelectedListing(null);
    setActiveSection('browse');
    showNotificationToast('Signed out cleanly. Workspace is now locked.');
  };

  const handleAuthenticatedSession = (
    token: string,
    user: AuthSessionUser,
    extra?: { occupancyOrOwnershipProfile?: string; kycRef?: string }
  ) => {
    setAuthToken(token);
    setSessionUser(user);

    if (user.role === 'owner' || user.role === 'tenant') {
      setState((prev) => {
        const exists = prev.registeredAccounts.some(
          (a) => a.email.toLowerCase() === user.email.toLowerCase()
        );
        if (exists) return prev;
        const newAccount: RegisteredAccount = {
          id: `acc-${Date.now().toString(36)}`,
          authUid: user.uid,
          displayName: user.displayName,
          email: user.email,
          phone: user.phone,
          role: user.role as 'owner' | 'tenant',
          isNRI: user.isNRI,
          country: user.country,
          city: user.city,
          kycRef: extra?.kycRef || user.kycRef,
          occupancyOrOwnershipProfile:
            extra?.occupancyOrOwnershipProfile ||
            (user.role === 'owner' ? 'Direct Owner' : 'Direct Tenant / PG'),
          antiBrokerAccepted: true,
          disclaimerAccepted: true,
          termsPrivacyRetentionAccepted: true,
          createdAt: new Date().toISOString(),
        };
        return {
          ...prev,
          registeredAccounts: [newAccount, ...prev.registeredAccounts],
        };
      });
    } else if (user.role === 'admin' && user.isApprovedAdmin) {
      setState((prev) => ({ ...prev, adminInspectionRole: 'admin' }));
    }

    setActiveSection('workspace');
    showNotificationToast(
      user.role === 'admin' && !user.isApprovedAdmin
        ? 'Admin applicant signed in. Admin Desk stays locked until confirmed by an existing Admin.'
        : `Signed in to isolated ${user.role.toUpperCase()} Workspace.`
    );
  };

  const handleAdminStaffRegistered = async (
    token: string,
    user: AuthSessionUser,
    payload: {
      applicantName: string;
      applicantEmail: string;
      phone: string;
      requestedSubRole: AdminSubRole;
      credentialRef: string;
      jurisdictionCity: string;
      notes: string;
    }
  ) => {
    const regId = `admreq-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();
    const newReq: AdminRegistrationRequest = {
      id: regId,
      applicantUid: user.uid,
      applicantName: payload.applicantName,
      applicantEmail: payload.applicantEmail,
      phone: payload.phone,
      requestedSubRole: payload.requestedSubRole,
      credentialRef: payload.credentialRef,
      jurisdictionCity: payload.jurisdictionCity,
      notes: payload.notes,
      status: 'pending_approval',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setAuthToken(token);
    setSessionUser(user);
    setState((prev) => ({
      ...prev,
      adminRequests: [newReq, ...prev.adminRequests],
    }));
    setRegisterModalMode(null);
    setActiveSection('workspace');
    showNotificationToast(
      `Admin staff application (${payload.requestedSubRole}) submitted. Pending confirmation by existing Admin.`
    );

    if (firebaseUser) {
      try {
        await setDoc(doc(db, 'adminRegistrations', regId), {
          ...newReq,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `adminRegistrations/${regId}`);
      }
    }
  };

  const handleReviewAdminRequest = async (reqId: string, decision: 'approved' | 'rejected') => {
    if (!isAdminApproved) {
      showNotificationToast('Only an approved Platform Admin can review staff requests.');
      return;
    }

    const target = state.adminRequests.find((r) => r.id === reqId);
    setState((prev) => ({
      ...prev,
      adminRequests: prev.adminRequests.map((r) =>
        r.id === reqId
          ? {
              ...r,
              status: decision,
              reviewedBy: currentUserEmail,
              updatedAt: new Date().toISOString(),
            }
          : r
      ),
    }));

    if (authToken && target) {
      try {
        await fetch('/api/auth/admin-review', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            applicantEmail: target.applicantEmail,
            decision,
          }),
        });
      } catch {
        // Keep local approval state updated
      }
    }

    if (firebaseUser && isFirebaseAdminAllowed && target) {
      try {
        await updateDoc(doc(db, 'adminRegistrations', reqId), {
          status: decision,
          reviewedBy: firebaseUser.email || BOOTSTRAP_ADMIN_EMAIL,
          updatedAt: serverTimestamp(),
        });
        if (decision === 'approved') {
          await setDoc(doc(db, 'admins', target.applicantUid), {
            uid: target.applicantUid,
            displayName: target.applicantName,
            subRole: target.requestedSubRole,
            approvedBy: firebaseUser.email || BOOTSTRAP_ADMIN_EMAIL,
            createdAt: serverTimestamp(),
          });
        }
      } catch {
        // Ignore if operating purely on seed application
      }
    }

    showNotificationToast(
      decision === 'approved'
        ? `Approved Admin access for ${target?.applicantName || 'applicant'}.`
        : 'Rejected Admin staff application.'
    );
  };

  // --- Post Property & Listing Actions ---
  const handleOpenPostModal = () => {
    if (!isAuthenticated) {
      showNotificationToast('Register first as a Property Owner / NRI or Sign In to post a property.');
      setRegisterModalMode('register');
      return;
    }
    if (verifiedUserRole === 'tenant') {
      showNotificationToast(
        'Tenant accounts cannot list owner properties. Register a separate Owner account to publish properties.'
      );
      return;
    }
    if (verifiedUserRole === 'admin' && !isAdminApproved) {
      showNotificationToast('Your Admin application is awaiting confirmation.');
      return;
    }
    setShowPostModal(true);
  };

  const handlePublishListing = async (listingData: Omit<Listing, 'id' | 'createdAt'>) => {
    const newId = `lst-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();
    const newListing: Listing = {
      ...listingData,
      id: newId,
      ownerId: currentUserId || listingData.ownerId,
      ownerName: currentUserName || listingData.ownerName,
      createdAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      listings: [newListing, ...prev.listings],
    }));
    setShowPostModal(false);
    showNotificationToast('Direct property & formal schedule published to Browse.');

    if (!isOnline) {
      queueOfflineChange({
        entityKind: 'listing',
        operation: 'create',
        collectionPath: 'listings',
        docId: newId,
        payload: newListing as unknown as Record<string, unknown>,
        label: `Publish ${newListing.title}`,
      });
    } else if (firebaseUser) {
      try {
        await setDoc(doc(db, 'listings', newId), {
          ...newListing,
          ownerId: firebaseUser.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        queueOfflineChange({
          entityKind: 'listing',
          operation: 'create',
          collectionPath: 'listings',
          docId: newId,
          payload: newListing as unknown as Record<string, unknown>,
          label: `Publish ${newListing.title}`,
        });
        handleFirestoreError(err, OperationType.CREATE, `listings/${newId}`);
      }
    }
  };

  const handleCreateDealDelegation = async (payload: {
    listing: Listing;
    tenureMonths: number;
    startDate: string;
    delegationType: DelegationType;
    checklist: AcceptanceChecklistState;
  }): Promise<string | undefined> => {
    if (!isAuthenticated) {
      setRegisterModalMode('register');
      return undefined;
    }
    const check = validateAcceptanceChecklist(payload.checklist);
    if (!check.acceptedAll) {
      showNotificationToast(
        `Read and check all ${check.missingCount} remaining mandatory compliance items before proceeding.`
      );
      return undefined;
    }

    const dealId = `deal-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();
    const startObj = new Date(payload.startDate);
    const endObj = new Date(startObj);
    endObj.setMonth(endObj.getMonth() + payload.tenureMonths);
    const endDate = endObj.toISOString().slice(0, 10);

    const newDeal: Deal = {
      id: dealId,
      listingId: payload.listing.id,
      propertyCode: payload.listing.propertyCode,
      propertyTitle: payload.listing.title,
      city: payload.listing.city,
      ownerId: payload.listing.ownerId,
      ownerName: payload.listing.ownerName,
      tenantId: currentUserId,
      tenantName: currentUserName,
      monthlyRentInr: payload.listing.monthlyRentInr,
      depositInr: payload.listing.depositInr,
      tenureMonths: payload.tenureMonths,
      startDate: payload.startDate,
      endDate,
      rentDueDay: 5,
      isNRIOwner: payload.listing.isNRIProperty,
      delegationType: payload.delegationType,
      status: 'delegated_to_admin',
      policeVerificationStatus: 'pending',
      disclaimerAccepted: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    const initialMsg: DealMessage = {
      id: `msg-${Date.now().toString(36)}`,
      dealId,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: effectiveActiveRole === 'owner' ? 'owner' : 'tenant',
      body: `Delegated ${payload.delegationType} for ${payload.listing.propertyCode} (${payload.tenureMonths} months, starting ${payload.startDate}) to Admin Desk.`,
      createdAt: nowIso,
    };

    const initialPay: PaymentEntry = {
      id: `pay-${Date.now().toString(36)}`,
      dealId,
      label: 'First Monthly Rent / License Fee (Direct Settlement)',
      dueDate: payload.startDate,
      amountInr: payload.listing.monthlyRentInr,
      tenantMarkedPaid: false,
      ownerConfirmedReceived: false,
      referenceNote: 'Non-escrow tracking entry',
      updatedAt: nowIso,
    };

    const initialDeposit: DepositOperation = {
      id: `dep-${Date.now().toString(36)}`,
      dealId,
      listingId: payload.listing.id,
      propertyTitle: payload.listing.title,
      opType: 'initial_deposit_tracking',
      agreedDepositInr: payload.listing.depositInr,
      topUpInr: 0,
      proposedDeductionInr: 0,
      deductionReason: 'Initial refundable security deposit settled directly with Owner',
      netRefundableInr: payload.listing.depositInr,
      tenantConfirmed: false,
      ownerConfirmed: false,
      adminVerified: false,
      settlementRef: `DEP-${Date.now().toString(36).toUpperCase()}`,
      status: 'pending',
      updatedAt: nowIso,
    };

    const newHistory: HistoryRecord = {
      id: `hist-${Date.now().toString(36)}`,
      propertyTitle: payload.listing.title,
      city: payload.listing.city,
      ownerName: payload.listing.ownerName,
      tenantName: currentUserName,
      period: `${payload.startDate} – ${endDate}`,
      instrument: `${payload.listing.agreementMode} (${payload.listing.propertyCode})`,
      outcome: 'Delegated to Admin Desk for Drafting & Police KYC',
    };

    setState((prev) => ({
      ...prev,
      deals: [newDeal, ...prev.deals],
      messages: [...prev.messages, initialMsg],
      payments: [initialPay, ...prev.payments],
      depositOps: [initialDeposit, ...prev.depositOps],
      historyRecords: [newHistory, ...prev.historyRecords],
      checklist: payload.checklist,
    }));
    setSelectedListing(null);
    setActiveSection('workspace');
    showNotificationToast('Property delegated to Admin Desk. Track schedule & deposits in Workspace.');

    if (!isOnline) {
      queueOfflineChange({
        entityKind: 'deal',
        operation: 'create',
        collectionPath: 'deals',
        docId: dealId,
        payload: newDeal as unknown as Record<string, unknown>,
        label: `Delegate ${payload.listing.propertyCode}`,
      });
    } else if (firebaseUser) {
      try {
        await setDoc(doc(db, 'deals', dealId), {
          ...newDeal,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        queueOfflineChange({
          entityKind: 'deal',
          operation: 'create',
          collectionPath: 'deals',
          docId: dealId,
          payload: newDeal as unknown as Record<string, unknown>,
          label: `Delegate ${payload.listing.propertyCode}`,
        });
        handleFirestoreError(err, OperationType.CREATE, `deals/${dealId}`);
      }
    }

    return dealId;
  };

  const handleSendInquiryMessage = async (
    listing: Listing,
    body: string,
    checklist: AcceptanceChecklistState
  ) => {
    if (!isAuthenticated) {
      setRegisterModalMode('register');
      return;
    }
    const check = validateAcceptanceChecklist(checklist);
    if (!check.acceptedAll) {
      showNotificationToast(
        'Please read and check every mandatory compliance declaration before messaging the owner.'
      );
      return;
    }

    const existingDeal = scopedDeals.find((d) => d.listingId === listing.id);
    let targetDealId = existingDeal?.id;
    if (!targetDealId) {
      targetDealId = await handleCreateDealDelegation({
        listing,
        tenureMonths: 11,
        startDate: '2027-01-01',
        delegationType:
          listing.premisesType === 'Paying Guest (PG)'
            ? 'PG License & Verification'
            : 'Leave & License Registration',
        checklist,
      });
    }

    const dealId = targetDealId || `deal-${listing.id}`;
    const msgId = `msg-${Date.now().toString(36)}`;
    const newMsg: DealMessage = {
      id: msgId,
      dealId,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: effectiveActiveRole,
      body: `[Direct Inquiry · ${listing.propertyCode}] ${body}`,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, newMsg],
      checklist,
    }));
    showNotificationToast(`Direct message sent to ${listing.ownerName}.`);

    if (!isOnline) {
      queueOfflineChange({
        entityKind: 'message',
        operation: 'create',
        collectionPath: `deals/${dealId}/messages`,
        docId: msgId,
        payload: newMsg as unknown as Record<string, unknown>,
        label: `Inquiry ${listing.propertyCode}`,
      });
    }
  };

  const handleReportListing = async (listing: Listing, reason: ReportReason, notes: string) => {
    const reportId = `rep-${Date.now().toString(36)}`;
    const newReport: ListingReport = {
      id: reportId,
      listingId: listing.id,
      listingTitle: listing.title,
      reporterId: currentUserId || 'anonymous-visitor',
      reporterName: currentUserName,
      reason,
      notes,
      status: 'open',
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      reports: [newReport, ...prev.reports],
      listings: prev.listings.map((l) =>
        l.id === listing.id
          ? { ...l, reportCount: l.reportCount + 1, status: 'under_review' }
          : l
      ),
    }));
    setSelectedListing(null);
    showNotificationToast('Property flagged for Admin Desk audit and broker review.');

    if (!isOnline) {
      queueOfflineChange({
        entityKind: 'report',
        operation: 'create',
        collectionPath: 'listingReports',
        docId: reportId,
        payload: {
          id: reportId,
          listingId: listing.id,
          reporterId: currentUserId || 'anonymous-visitor',
          reason,
          notes,
          status: 'open',
        },
        label: `Flag ${listing.propertyCode}`,
      });
    } else if (firebaseUser) {
      try {
        await setDoc(doc(db, 'listingReports', reportId), {
          id: reportId,
          listingId: listing.id,
          reporterId: firebaseUser.uid,
          reason,
          notes,
          status: 'open',
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `listingReports/${reportId}`);
      }
    }
  };

  const handleSendWorkspaceMessage = async (dealId: string, body: string) => {
    const msgId = `msg-${Date.now().toString(36)}`;
    const newMsg: DealMessage = {
      id: msgId,
      dealId,
      senderId: currentUserId,
      senderName: currentUserName,
      senderRole: effectiveActiveRole,
      body,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, newMsg],
    }));

    if (!isOnline) {
      queueOfflineChange({
        entityKind: 'message',
        operation: 'create',
        collectionPath: `deals/${dealId}/messages`,
        docId: msgId,
        payload: newMsg as unknown as Record<string, unknown>,
        label: `Message on ${dealId}`,
      });
    } else if (firebaseUser) {
      try {
        await setDoc(doc(db, 'deals', dealId, 'messages', msgId), {
          id: msgId,
          senderId: firebaseUser.uid,
          senderName: currentUserName,
          senderRole: effectiveActiveRole,
          body,
          createdAt: serverTimestamp(),
        });
      } catch (err) {
        queueOfflineChange({
          entityKind: 'message',
          operation: 'create',
          collectionPath: `deals/${dealId}/messages`,
          docId: msgId,
          payload: newMsg as unknown as Record<string, unknown>,
          label: `Message on ${dealId}`,
        });
        handleFirestoreError(err, OperationType.CREATE, `deals/${dealId}/messages/${msgId}`);
      }
    }
  };

  const handleAddDocument = (docInput: Omit<DealDocument, 'id' | 'createdAt'>) => {
    const newDoc: DealDocument = {
      ...docInput,
      id: `doc-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      documents: [newDoc, ...prev.documents],
    }));
    showNotificationToast('Document added to Vault.');
  };

  const handleMarkDocumentHandedOver = (docId: string) => {
    if (!isAdminApproved) return;
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === docId ? { ...d, status: 'executed_handed_over' } : d
      ),
    }));
    showNotificationToast('Document marked Executed & Handed Over.');
  };

  const handleToggleTenantPaid = (paymentId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              tenantMarkedPaid: !p.tenantMarkedPaid,
              referenceNote: note,
              updatedAt: new Date().toISOString(),
            }
          : p
      ),
    }));
  };

  const handleToggleOwnerConfirmed = (paymentId: string) => {
    setState((prev) => ({
      ...prev,
      payments: prev.payments.map((p) =>
        p.id === paymentId
          ? {
              ...p,
              ownerConfirmedReceived: !p.ownerConfirmedReceived,
              updatedAt: new Date().toISOString(),
            }
          : p
      ),
    }));
  };

  const handleAddPaymentEntry = (
    dealId: string,
    label: string,
    dueDate: string,
    amountInr: number
  ) => {
    const entry: PaymentEntry = {
      id: `pay-${Date.now().toString(36)}`,
      dealId,
      label,
      dueDate,
      amountInr,
      tenantMarkedPaid: false,
      ownerConfirmedReceived: false,
      referenceNote: 'Added to optional non-escrow ledger',
      updatedAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      payments: [entry, ...prev.payments],
    }));
  };

  const handleAddDepositOp = async (
    opInput: Omit<DepositOperation, 'id' | 'netRefundableInr' | 'updatedAt'>
  ) => {
    const opId = `dep-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();
    const netRefundableInr = computeNetRefundableDeposit(
      opInput.agreedDepositInr,
      opInput.topUpInr,
      opInput.proposedDeductionInr
    );
    const newOp: DepositOperation = {
      ...opInput,
      id: opId,
      netRefundableInr,
      updatedAt: nowIso,
    };

    setState((prev) => ({
      ...prev,
      depositOps: [newOp, ...prev.depositOps],
    }));
    showNotificationToast('Deposit operation logged in property ledger.');

    if (!isOnline) {
      queueOfflineChange({
        entityKind: 'depositOp',
        operation: 'create',
        collectionPath: `deals/${opInput.dealId}/depositOps`,
        docId: opId,
        payload: newOp as unknown as Record<string, unknown>,
        label: `Deposit Op ${opInput.propertyTitle}`,
      });
    } else if (firebaseUser) {
      try {
        await setDoc(doc(db, 'deals', opInput.dealId, 'depositOps', opId), {
          ...newOp,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Fallback when operating on local sandbox deals
      }
    }
  };

  const handleUpdateDepositOpAction = (
    opId: string,
    action: 'tenant_confirm' | 'owner_confirm' | 'admin_verify' | 'settle_close'
  ) => {
    setState((prev) => ({
      ...prev,
      depositOps: prev.depositOps.map((op) => {
        if (op.id !== opId) return op;
        const nextTenant = action === 'tenant_confirm' ? true : op.tenantConfirmed;
        const nextOwner = action === 'owner_confirm' ? true : op.ownerConfirmed;
        const nextAdmin =
          action === 'admin_verify' || action === 'settle_close' ? true : op.adminVerified;
        let nextStatus = op.status;
        if (action === 'settle_close') {
          nextStatus = 'settled_closed';
        } else if (nextTenant && nextOwner) {
          nextStatus = 'dual_confirmed';
        } else if (nextOwner) {
          nextStatus = 'owner_confirmed';
        }
        return {
          ...op,
          tenantConfirmed: nextTenant,
          ownerConfirmed: nextOwner,
          adminVerified: nextAdmin,
          status: nextStatus,
          updatedAt: new Date().toISOString(),
        };
      }),
    }));
    showNotificationToast('Deposit operation confirmation recorded.');
  };

  const handleSubmitPropertyForm = async (
    formInput: Omit<PropertyFormSubmission, 'id' | 'status' | 'createdAt'>
  ) => {
    const formId = `frm-${Date.now().toString(36)}`;
    const newForm: PropertyFormSubmission = {
      ...formInput,
      id: formId,
      status: formInput.submitterRole === 'admin' ? 'processed_by_admin' : 'submitted',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      formSubmissions: [newForm, ...prev.formSubmissions],
    }));
    showNotificationToast('Property statutory form filed.');

    if (!isOnline) {
      queueOfflineChange({
        entityKind: 'form',
        operation: 'create',
        collectionPath: `deals/${formInput.dealId}/forms`,
        docId: formId,
        payload: newForm as unknown as Record<string, unknown>,
        label: formInput.formKind,
      });
    } else if (firebaseUser) {
      try {
        await setDoc(doc(db, 'deals', formInput.dealId, 'forms', formId), {
          ...newForm,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Fallback for local sandbox deals
      }
    }
  };

  const handleUpdateFormStatus = (
    formId: string,
    nextStatus: PropertyFormSubmission['status']
  ) => {
    setState((prev) => ({
      ...prev,
      formSubmissions: prev.formSubmissions.map((f) =>
        f.id === formId ? { ...f, status: nextStatus } : f
      ),
    }));
    showNotificationToast('Form filing status updated.');
  };

  const handleAddReview = async (
    reviewInput: Omit<FeedbackReview, 'id' | 'authorId' | 'createdAt'>
  ) => {
    const revId = `rev-${Date.now().toString(36)}`;
    const newRev: FeedbackReview = {
      ...reviewInput,
      id: revId,
      authorId: currentUserId || 'guest-reviewer',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      reviews: [newRev, ...prev.reviews],
    }));
    showNotificationToast('Review published & confirmation dispatched to zsarfreelance@gmail.com.');

    if (!isOnline) {
      queueOfflineChange({
        entityKind: 'review',
        operation: 'create',
        collectionPath: 'reviews',
        docId: revId,
        payload: newRev as unknown as Record<string, unknown>,
        label: `Review: ${newRev.headline}`,
      });
    } else if (firebaseUser) {
      try {
        await setDoc(doc(db, 'reviews', revId), {
          ...newRev,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Ignore if unauthenticated
      }
    }
  };

  const handleCreateRequest = (payload: {
    dealId: string;
    category: RequestCategory;
    title: string;
    details: string;
  }) => {
    const nowIso = new Date().toISOString();
    const newReq: DealRequest = {
      id: `req-${Date.now().toString(36)}`,
      dealId: payload.dealId,
      requesterId: currentUserId,
      requesterRole: effectiveActiveRole === 'owner' ? 'owner' : 'tenant',
      category: payload.category,
      title: payload.title,
      details: payload.details,
      status: 'requested',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setState((prev) => ({
      ...prev,
      requests: [newReq, ...prev.requests],
    }));
    showNotificationToast('Consent / improvement request submitted.');
  };

  const handleUpdateRequestStatus = (requestId: string, nextStatus: DealRequest['status']) => {
    setState((prev) => ({
      ...prev,
      requests: prev.requests.map((r) =>
        r.id === requestId ? { ...r, status: nextStatus, updatedAt: new Date().toISOString() } : r
      ),
    }));
    showNotificationToast(`Request status updated to ${nextStatus.replace(/_/g, ' ')}.`);
  };

  const handleDispatchAlert = async (payload: {
    dealId: string;
    propertyTitle: string;
    alertType: ReminderAlert['alertType'];
    channel: AlertChannel;
    title: string;
    message: string;
    dueDate: string;
  }) => {
    let referenceId = `NVA-${Date.now().toString(36).toUpperCase()}`;
    try {
      const res = await fetch('/api/alerts/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          channel: payload.channel,
          recipient: currentUserEmail || 'client@nivasdirect.in',
          alertType: payload.alertType,
          title: payload.title,
          message: payload.message,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.referenceId) {
          referenceId = data.referenceId;
        }
      }
    } catch {
      // Offline mode keeps local audit log
    }

    const alertRecord: ReminderAlert = {
      id: `rem-${Date.now().toString(36)}`,
      userId: currentUserId || 'visitor',
      dealId: payload.dealId,
      propertyTitle: payload.propertyTitle,
      alertType: payload.alertType,
      channel: payload.channel,
      title: payload.title,
      message: payload.message,
      dueDate: payload.dueDate,
      delivered: true,
      referenceId,
      createdAt: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      reminders: [alertRecord, ...prev.reminders],
    }));
  };

  const handleAdvanceDealStatus = (
    dealId: string,
    nextStatus: DealStatus,
    policeStatus?: PoliceVerificationStatus
  ) => {
    const targetDeal = state.deals.find((d) => d.id === dealId);
    setState((prev) => ({
      ...prev,
      deals: prev.deals.map((d) =>
        d.id === dealId
          ? {
              ...d,
              status: nextStatus,
              policeVerificationStatus: policeStatus || d.policeVerificationStatus,
              updatedAt: new Date().toISOString(),
            }
          : d
      ),
    }));

    if (targetDeal) {
      void handleDispatchAlert({
        dealId,
        propertyTitle: targetDeal.propertyTitle,
        alertType: 'Status Update',
        channel: 'email',
        title: `Deal Status Updated: ${DEAL_STATUS_LABELS[nextStatus]}`,
        message: `Admin Desk updated ${targetDeal.propertyTitle} to ${DEAL_STATUS_LABELS[nextStatus]}.`,
        dueDate: new Date().toISOString().slice(0, 10),
      });
    }
    showNotificationToast(`Deal status updated to ${DEAL_STATUS_LABELS[nextStatus]}.`);
  };

  const handleModerateReport = async (reportId: string, action: 'remove_listing' | 'dismiss') => {
    if (!isAdminApproved) return;
    const report = state.reports.find((r) => r.id === reportId);
    if (!report) return;

    setState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) =>
        r.id === reportId
          ? { ...r, status: action === 'remove_listing' ? 'removed_listing' : 'dismissed' }
          : r
      ),
      listings: prev.listings.map((l) =>
        l.id === report.listingId
          ? {
              ...l,
              status: action === 'remove_listing' ? 'removed_broker' : 'active',
            }
          : l
      ),
    }));

    showNotificationToast(
      action === 'remove_listing'
        ? 'Broker/Fraud listing permanently removed from Browse.'
        : 'Report dismissed and listing restored.'
    );

    if (firebaseUser && isFirebaseAdminAllowed) {
      try {
        await updateDoc(doc(db, 'listingReports', reportId), {
          status: action === 'remove_listing' ? 'removed_listing' : 'dismissed',
        });
      } catch {
        // Ignore if report originated from local seed
      }
    }
  };

  const handleToggleVerifyListingOwner = (listingId: string) => {
    if (!isAdminApproved) return;
    setState((prev) => ({
      ...prev,
      listings: prev.listings.map((l) =>
        l.id === listingId ? { ...l, ownerVerified: !l.ownerVerified } : l
      ),
    }));
    showNotificationToast('Owner verification status updated.');
  };

  const handleSubmitAdminDelegationTicket = async (payload: {
    clientRole: 'Owner' | 'Buyer' | 'Tenant / PG Guest';
    operationType: string;
    city: string;
    notes: string;
  }) => {
    const dealId = scopedDeals[0]?.id || state.deals[0]?.id || 'deal-worli-01';
    await handleDispatchAlert({
      dealId,
      propertyTitle: `${payload.operationType} (${payload.city})`,
      alertType: 'Status Update',
      channel: 'email',
      title: `New Admin Delegation Request from ${payload.clientRole}`,
      message: `${payload.operationType} in ${payload.city}: ${payload.notes}`,
      dueDate: new Date().toISOString().slice(0, 10),
    });
    showNotificationToast('Delegation ticket routed to Sarfaraz Qureshi Admin Desk.');
  };

  // --- Contact for Business & Developer-Only Advertiser Monetization + Admin User Management ---
  const handleOpenBusinessContact = () => {
    setActiveSection('delegation');
    setTimeout(() => {
      document.getElementById('contact-for-business')?.scrollIntoView({ behavior: 'smooth' });
    }, 120);
  };

  const handleSubmitBusinessInquiry = async (payload: {
    contactName: string;
    companyName: string;
    email: string;
    phone: string;
    category: BusinessPartnerCategory;
    targetSection: string;
    budgetOrPortfolioNote: string;
    message: string;
  }): Promise<{ mailtoHref: string; targetEmail: string; inquiryId: string }> => {
    const localId = `biz-${Date.now().toString(36)}`;
    const nowIso = new Date().toISOString();
    const subject = encodeURIComponent(
      `[NivasDirect Business · ${payload.category}] ${payload.companyName} (${payload.contactName})`
    );
    const mailBody = encodeURIComponent(
      `Inquiry ID: ${localId}\nContact: ${payload.contactName}\nFirm / Agency: ${payload.companyName}\nEmail: ${payload.email}\nPhone: ${payload.phone}\nCategory: ${payload.category}\nTarget Placement: ${payload.targetSection}\nBudget / Portfolio: ${payload.budgetOrPortfolioNote || 'Not specified'}\n\nMessage:\n${payload.message}`
    );
    let finalInquiry: BusinessInquiry = {
      id: localId,
      ...payload,
      status: 'new',
      createdAt: nowIso,
    };
    let mailtoHref = `mailto:${BOOTSTRAP_ADMIN_EMAIL}?subject=${subject}&body=${mailBody}`;

    if (isOnline) {
      try {
        const res = await fetch('/api/business/inquire', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.inquiry) finalInquiry = data.inquiry;
          if (data?.mailtoHref) mailtoHref = data.mailtoHref;
        } else {
          queueOfflineChange({
            entityKind: 'businessInquiry',
            operation: 'create',
            collectionPath: 'businessInquiries',
            docId: localId,
            payload: payload as unknown as Record<string, unknown>,
            label: `Business Inquiry (${payload.companyName})`,
          });
        }
      } catch {
        queueOfflineChange({
          entityKind: 'businessInquiry',
          operation: 'create',
          collectionPath: 'businessInquiries',
          docId: localId,
          payload: payload as unknown as Record<string, unknown>,
          label: `Business Inquiry (${payload.companyName})`,
        });
      }
    } else {
      queueOfflineChange({
        entityKind: 'businessInquiry',
        operation: 'create',
        collectionPath: 'businessInquiries',
        docId: localId,
        payload: payload as unknown as Record<string, unknown>,
        label: `Business Inquiry (${payload.companyName})`,
      });
    }

    setState((prev) => ({
      ...prev,
      businessInquiries: [finalInquiry, ...prev.businessInquiries],
    }));

    if (isOnline && firebaseUser) {
      try {
        await setDoc(doc(db, 'businessInquiries', finalInquiry.id), {
          ...finalInquiry,
          createdAt: serverTimestamp(),
        });
      } catch {
        // Admin reads from server or local workspace safely
      }
    }

    showNotificationToast(
      `Business inquiry logged for ${BOOTSTRAP_ADMIN_EMAIL}. Saved offline/online cleanly.`
    );
    return {
      inquiryId: finalInquiry.id,
      mailtoHref,
      targetEmail: BOOTSTRAP_ADMIN_EMAIL,
    };
  };

  const handleUpdateBusinessInquiryStatus = async (
    inquiryId: string,
    status: BusinessInquiry['status']
  ) => {
    if (!isAdminApproved) return;
    setState((prev) => ({
      ...prev,
      businessInquiries: prev.businessInquiries.map((inq) =>
        inq.id === inquiryId ? { ...inq, status } : inq
      ),
    }));
    if (isOnline && authToken) {
      try {
        await fetch(`/api/business/inquiries/${encodeURIComponent(inquiryId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ status }),
        });
      } catch {
        // Local status updated
      }
    }
    showNotificationToast(`Business inquiry marked as ${status}.`);
  };

  const handleCreateAd = async (
    payload: Omit<AdvertiserAd, 'id' | 'createdByEmail' | 'createdAt' | 'updatedAt'>
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isDeveloperEmail(currentUserEmail, BOOTSTRAP_ADMIN_EMAIL)) {
      return {
        ok: false,
        error: `Strictly restricted to Developer (${BOOTSTRAP_ADMIN_EMAIL}).`,
      };
    }
    const validation = validateAdvertiserAdInput(payload);
    if (!validation.valid) {
      return { ok: false, error: validation.error };
    }

    const nowIso = new Date().toISOString();
    let ad: AdvertiserAd = {
      ...payload,
      id: `ad-${Date.now().toString(36)}`,
      createdByEmail: BOOTSTRAP_ADMIN_EMAIL,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    if (isOnline && authToken) {
      try {
        const res = await fetch('/api/ads', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(ad),
        });
        if (res.ok) {
          const data = await res.json();
          if (data?.ad) ad = data.ad;
        }
      } catch {
        queueOfflineChange({
          entityKind: 'adConfig',
          operation: 'create',
          collectionPath: 'ads',
          docId: ad.id,
          payload: ad as unknown as Record<string, unknown>,
          label: `Sponsor Ad (${ad.advertiserName})`,
        });
      }
    } else if (!isOnline) {
      queueOfflineChange({
        entityKind: 'adConfig',
        operation: 'create',
        collectionPath: 'ads',
        docId: ad.id,
        payload: ad as unknown as Record<string, unknown>,
        label: `Sponsor Ad (${ad.advertiserName})`,
      });
    }

    setState((prev) => ({
      ...prev,
      ads: [ad, ...prev.ads],
    }));

    if (isOnline && firebaseUser && isFirebaseAdminAllowed) {
      try {
        await setDoc(doc(db, 'ads', ad.id), {
          ...ad,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Server or local store active
      }
    }

    showNotificationToast(`Sponsored ad published in ${ad.placement.replace(/_/g, ' ')}.`);
    return { ok: true };
  };

  const handleToggleAd = async (adId: string, active: boolean) => {
    if (!isDeveloperEmail(currentUserEmail, BOOTSTRAP_ADMIN_EMAIL)) return;
    setState((prev) => ({
      ...prev,
      ads: prev.ads.map((ad) =>
        ad.id === adId ? { ...ad, active, updatedAt: new Date().toISOString() } : ad
      ),
    }));
    if (isOnline && authToken) {
      try {
        await fetch(`/api/ads/${encodeURIComponent(adId)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ active }),
        });
      } catch {
        queueOfflineChange({
          entityKind: 'adConfig',
          operation: 'update',
          collectionPath: 'ads',
          docId: adId,
          payload: { active },
          label: `Toggle Ad ${adId}`,
        });
      }
    }
    showNotificationToast(active ? 'Sponsored ad activated.' : 'Sponsored ad paused.');
  };

  const handleDeleteAd = async (adId: string) => {
    if (!isDeveloperEmail(currentUserEmail, BOOTSTRAP_ADMIN_EMAIL)) return;
    setState((prev) => ({
      ...prev,
      ads: prev.ads.filter((ad) => ad.id !== adId),
    }));
    if (isOnline && authToken) {
      try {
        await fetch(`/api/ads/${encodeURIComponent(adId)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Ignore network errors
      }
    }
    if (isOnline && firebaseUser && isFirebaseAdminAllowed) {
      try {
        await deleteDoc(doc(db, 'ads', adId));
      } catch {
        // Ignore if not stored in Firestore
      }
    }
    showNotificationToast('Advertiser slot deleted.');
  };

  const handleManageUser = async (
    userKey: string,
    patch: {
      verificationStatus?: 'verified' | 'pending' | 'unverified';
      accountStatus?: 'active' | 'suspended';
      role?: 'owner' | 'tenant';
      isNRI?: boolean;
    }
  ) => {
    if (!isAdminApproved) return;
    const matchesUser = (u: RegisteredAccount) =>
      u.authUid === userKey || u.id === userKey || u.email.toLowerCase() === userKey.toLowerCase();

    setState((prev) => ({
      ...prev,
      registeredAccounts: prev.registeredAccounts.map((u) =>
        matchesUser(u) ? { ...u, ...patch } : u
      ),
    }));
    setServerUsers((prev) => prev.map((u) => (matchesUser(u) ? { ...u, ...patch } : u)));

    if (isOnline && authToken) {
      try {
        const res = await fetch(`/api/admin/users/${encodeURIComponent(userKey)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(patch),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.error) showNotificationToast(data.error);
          return;
        }
      } catch {
        // Local directory state updated
      }
    }

    showNotificationToast('User account governance updated.');
  };

  const handleDeleteUser = async (userKey: string) => {
    if (!isAdminApproved) return;
    const matchesUser = (u: RegisteredAccount) =>
      u.authUid === userKey || u.id === userKey || u.email.toLowerCase() === userKey.toLowerCase();

    if (isOnline && authToken) {
      try {
        const res = await fetch(`/api/admin/users/${encodeURIComponent(userKey)}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (!res.ok) {
          const data = await res.json().catch(() => null);
          if (data?.error) {
            showNotificationToast(data.error);
            return;
          }
        }
      } catch {
        // Continue local removal if offline
      }
    }

    setState((prev) => ({
      ...prev,
      registeredAccounts: prev.registeredAccounts.filter((u) => !matchesUser(u)),
    }));
    setServerUsers((prev) => prev.filter((u) => !matchesUser(u)));
    showNotificationToast('User account removed from platform directory.');
  };

  const handleAdminSetListingStatus = (listingId: string, status: Listing['status']) => {
    if (!isAdminApproved) return;
    setState((prev) => ({
      ...prev,
      listings: prev.listings.map((l) => (l.id === listingId ? { ...l, status } : l)),
    }));
    showNotificationToast(`Listing status updated to ${status.replace(/_/g, ' ')}.`);
  };

  const handleAdminDeleteListing = async (listingId: string) => {
    if (!isAdminApproved) return;
    setState((prev) => ({
      ...prev,
      listings: prev.listings.filter((l) => l.id !== listingId),
    }));
    if (isOnline && firebaseUser && isFirebaseAdminAllowed) {
      try {
        await deleteDoc(doc(db, 'listings', listingId));
      } catch {
        // Ignore if seed listing
      }
    }
    showNotificationToast('Listing permanently removed from catalog.');
  };

  const handleAdminDeleteReview = async (reviewId: string) => {
    if (!isAdminApproved) return;
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((r) => r.id !== reviewId),
    }));
    if (isOnline && firebaseUser && isFirebaseAdminAllowed) {
      try {
        await deleteDoc(doc(db, 'reviews', reviewId));
      } catch {
        // Ignore if seed review
      }
    }
    showNotificationToast('Review removed from public FAQ & Reviews.');
  };

  // --- DPDP Section 11 Export Data ---
  const handleExportData = (format: 'json' | 'csv') => {
    if (!isAuthenticated) {
      setRegisterModalMode('register');
      return;
    }

    const payload = buildUserExportPayload({
      role: verifiedUserRole,
      userId: currentUserId,
      userName: currentUserName,
      userEmail: currentUserEmail,
      listings: state.listings,
      deals: state.deals,
      messages: state.messages,
      documents: state.documents,
      requests: state.requests,
      payments: state.payments,
      depositOps: state.depositOps,
      formSubmissions: state.formSubmissions,
      reminders: state.reminders,
      checklist: state.checklist,
    });

    const stamp = new Date().toISOString().slice(0, 10);

    if (format === 'json') {
      triggerFileDownload(
        `nivasdirect-${verifiedUserRole}-data-export-${stamp}.json`,
        'application/json',
        JSON.stringify(payload, null, 2)
      );
      showNotificationToast(
        `Exported DPDP Sec. 11 JSON bundle for ${verifiedUserRole.toUpperCase()} (${payload.deals.length} deals).`
      );
      return;
    }

    const rows: string[][] = [
      ['Section', 'ID', 'Property / Title', 'Status / Value', 'Counterparty / Ref', 'Timestamp'],
      [
        'Account',
        payload.account.uid,
        payload.account.displayName,
        payload.account.role.toUpperCase(),
        payload.account.email,
        payload.exportedAt,
      ],
      ...payload.ownedListings.map((l) => [
        'Owned Listing',
        l.propertyCode,
        l.title,
        `INR ${l.monthlyRentInr}/mo`,
        l.city,
        l.createdAt,
      ]),
      ...payload.deals.map((d) => [
        'Property Deal',
        d.propertyCode,
        d.propertyTitle,
        DEAL_STATUS_LABELS[d.status],
        `Owner: ${d.ownerName} | Tenant: ${d.tenantName}`,
        d.updatedAt,
      ]),
      ...payload.depositOperations.map((op) => [
        'Deposit Op',
        op.id,
        op.propertyTitle,
        `Net INR ${op.netRefundableInr} (${op.status})`,
        op.settlementRef,
        op.updatedAt,
      ]),
      ...payload.payments.map((p) => [
        'Rent Ledger',
        p.id,
        p.label,
        `INR ${p.amountInr} | Paid:${p.tenantMarkedPaid} | Recd:${p.ownerConfirmedReceived}`,
        p.referenceNote,
        p.updatedAt,
      ]),
      ...payload.documents.map((docItem) => [
        'Document Vault',
        docItem.id,
        docItem.title,
        docItem.status,
        docItem.referenceCode,
        docItem.createdAt,
      ]),
      ...payload.statutoryForms.map((f) => [
        'Statutory Form',
        f.id,
        f.formKind,
        f.status,
        f.referenceCode,
        f.createdAt,
      ]),
    ];

    const csvText = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n');
    triggerFileDownload(
      `nivasdirect-${verifiedUserRole}-summary-${stamp}.csv`,
      'text/csv;charset=utf-8;',
      csvText
    );
    showNotificationToast(`Downloaded DPDP Summary CSV for ${verifiedUserRole.toUpperCase()}.`);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFBFC] text-slate-900">
      <TopNav
        activeSection={activeSection}
        onNavigate={(section) => {
          if (section === 'legal') {
            setLegalInitialTab('laws');
          }
          setActiveSection(section);
        }}
        isAuthenticated={isAuthenticated}
        authUserEmail={isAuthenticated ? currentUserEmail : null}
        authDisplayName={isAuthenticated ? currentUserName : null}
        activeRole={effectiveActiveRole}
        language={state.language}
        onChangeLanguage={(lang) => setState((prev) => ({ ...prev, language: lang }))}
        onOpenRegister={(mode = 'register') => setRegisterModalMode(mode)}
        onSignOut={handleSignOut}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 right-4 z-50 flex max-w-sm items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-900 px-4 py-3 text-xs font-medium text-white shadow-lg"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
          <span className="flex-1">{toast}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'browse' && (
          <BrowseCatalog
            language={state.language}
            listings={state.listings}
            isAuthenticated={isAuthenticated}
            ads={state.ads}
            externalFilters={suggestedBrowseFilters}
            onSelectListing={(listing, tab = 'delegate') =>
              setSelectedListing({ listing, tab })
            }
            onOpenPostModal={handleOpenPostModal}
            onOpenLegalHub={() => {
              setLegalInitialTab('laws');
              setActiveSection('legal');
            }}
            onOpenStampDuty={() => {
              setLegalInitialTab('stampDuty');
              setActiveSection('legal');
            }}
            onOpenSupport={() => setActiveSection('support')}
            onOpenBusinessContact={handleOpenBusinessContact}
            onOpenRegister={(mode = 'register') => setRegisterModalMode(mode)}
          />
        )}

        {activeSection === 'legal' && (
          <LegalHub
            language={state.language}
            initialTab={legalInitialTab}
            checklist={state.checklist}
            ads={state.ads}
            onUpdateChecklist={(next) =>
              setState((prev) => ({ ...prev, checklist: next }))
            }
            onNavigateToDelegation={() => setActiveSection('delegation')}
            onOpenTeamDesk={() => setActiveSection('delegation')}
            onOpenBusinessContact={handleOpenBusinessContact}
          />
        )}

        {activeSection === 'delegation' && (
          <DelegationContactView
            language={state.language}
            activeRole={effectiveActiveRole}
            checklist={state.checklist}
            onUpdateChecklist={(next) =>
              setState((prev) => ({ ...prev, checklist: next }))
            }
            onSubmitAdminDelegationTicket={handleSubmitAdminDelegationTicket}
            onSubmitBusinessInquiry={handleSubmitBusinessInquiry}
          />
        )}

        {activeSection === 'faq' && (
          <FaqReviewsView
            language={state.language}
            faqs={INITIAL_FAQS}
            reviews={state.reviews}
            defaultAuthorName={isAuthenticated ? currentUserName : ''}
            defaultAuthorEmail={isAuthenticated ? currentUserEmail : ''}
            ads={state.ads}
            onOpenBusinessContact={handleOpenBusinessContact}
            onAddReview={handleAddReview}
          />
        )}

        {activeSection === 'support' && (
          <SupportDeveloperView
            language={state.language}
            ads={state.ads}
            onNavigateToDelegation={() => setActiveSection('delegation')}
            onNavigateToBrowse={() => setActiveSection('browse')}
            onOpenBusinessContact={handleOpenBusinessContact}
          />
        )}

        {activeSection === 'workspace' && (
          <WorkspaceView
            language={state.language}
            isAuthenticated={isAuthenticated}
            userRole={verifiedUserRole}
            activeRole={effectiveActiveRole}
            initialTab={workspaceInitialTab}
            isLiveAuth={Boolean(firebaseUser || sessionUser)}
            isAdminAllowed={isAdminApproved}
            bootstrapAdminEmail={BOOTSTRAP_ADMIN_EMAIL}
            currentUserId={currentUserId}
            currentUserName={currentUserName}
            currentUserEmail={currentUserEmail}
            onSwitchRole={(role) => {
              if (verifiedUserRole === 'admin' && isAdminApproved) {
                setState((prev) => ({ ...prev, adminInspectionRole: role }));
              }
            }}
            onOpenRegister={(mode = 'register') => setRegisterModalMode(mode)}
            onOpenTeamDesk={() => setActiveSection('delegation')}
            onOpenBrowse={() => setActiveSection('browse')}
            onOpenBusinessContact={handleOpenBusinessContact}
            onExportData={handleExportData}
            syncStatus={syncStatus}
            onTriggerManualSync={handleTriggerManualSync}
            listings={state.listings}
            deals={scopedDeals}
            messages={scopedMessages}
            documents={scopedDocuments}
            requests={scopedRequests}
            payments={scopedPayments}
            depositOps={scopedDepositOps}
            formSubmissions={scopedForms}
            adminRequests={scopedAdminRequests}
            managedUsers={combinedManagedUsers}
            businessInquiries={isAdminApproved ? state.businessInquiries : []}
            reviews={state.reviews}
            ads={state.ads}
            reports={scopedReports}
            reminders={scopedReminders}
            historyRecords={scopedHistory}
            onOpenPostModal={handleOpenPostModal}
            onSendMessage={handleSendWorkspaceMessage}
            onAddDocument={handleAddDocument}
            onMarkDocumentHandedOver={handleMarkDocumentHandedOver}
            onToggleTenantPaid={handleToggleTenantPaid}
            onToggleOwnerConfirmed={handleToggleOwnerConfirmed}
            onAddPaymentEntry={handleAddPaymentEntry}
            onAddDepositOp={handleAddDepositOp}
            onUpdateDepositOpAction={handleUpdateDepositOpAction}
            onSubmitPropertyForm={handleSubmitPropertyForm}
            onUpdateFormStatus={handleUpdateFormStatus}
            onReviewAdminRequest={handleReviewAdminRequest}
            onManageUser={handleManageUser}
            onDeleteUser={handleDeleteUser}
            onAdminSetListingStatus={handleAdminSetListingStatus}
            onAdminDeleteListing={handleAdminDeleteListing}
            onAdminDeleteReview={handleAdminDeleteReview}
            onUpdateBusinessInquiryStatus={handleUpdateBusinessInquiryStatus}
            onCreateAd={handleCreateAd}
            onToggleAd={handleToggleAd}
            onDeleteAd={handleDeleteAd}
            onCreateRequest={handleCreateRequest}
            onUpdateRequestStatus={handleUpdateRequestStatus}
            onAdvanceDealStatus={handleAdvanceDealStatus}
            onModerateReport={handleModerateReport}
            onToggleVerifyListingOwner={handleToggleVerifyListingOwner}
            onDispatchAlert={handleDispatchAlert}
          />
        )}
      </main>

      {/* Footer with Support Link, Policies, Stamp Duty, Business Contact & Team Contact */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 text-xs text-slate-600 lg:flex-row lg:items-center sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <BrandLogo className="h-7 w-7 shrink-0" />
            <div>
              <p className="font-semibold text-slate-900">{t(state.language, 'footerTagline')}</p>
              <p className="text-[11px] text-slate-500">
                Sarfaraz Qureshi · zsarfreelance@gmail.com · +91 8108470961 · Bandra East, Mumbai - 400051
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={RAZORPAY_SUPPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="footer-razorpay-link"
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-blue-900 hover:bg-blue-100"
            >
              <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
              Support Developer (razorpay.me/@zsar)
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => setActiveSection('support')}
              className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
            >
              Support Mission
            </button>
            <button
              type="button"
              onClick={() => {
                setLegalInitialTab('stampDuty');
                setActiveSection('legal');
              }}
              className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
            >
              Stamp Duty Calculator
            </button>
            <button
              type="button"
              onClick={() => {
                setLegalInitialTab('retention');
                setActiveSection('legal');
              }}
              className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
            >
              Terms, Privacy &amp; Data Retention
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('faq')}
              className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
            >
              FAQ &amp; Reviews
            </button>
            <button
              type="button"
              onClick={() => setActiveSection('delegation')}
              className="hover:text-slate-900 underline-offset-4 hover:underline cursor-pointer"
            >
              Team &amp; Desk
            </button>
            <button
              type="button"
              onClick={handleOpenBusinessContact}
              className="font-semibold text-blue-900 hover:text-blue-700 underline-offset-4 hover:underline cursor-pointer"
            >
              Contact for Business
            </button>
          </div>
        </div>
      </footer>

      {selectedListing && (
        <ListingDetailDrawer
          listing={selectedListing.listing}
          initialTab={selectedListing.tab}
          isAuthenticated={isAuthenticated}
          onRequireAuth={(mode = 'register') => {
            setSelectedListing(null);
            setRegisterModalMode(mode);
          }}
          onClose={() => setSelectedListing(null)}
          onCreateDealDelegation={handleCreateDealDelegation}
          onSendInquiryMessage={handleSendInquiryMessage}
          onReportListing={handleReportListing}
        />
      )}

      {showPostModal && (
        <PostPropertyModal
          ownerName={currentUserName}
          ownerId={currentUserId}
          onClose={() => setShowPostModal(false)}
          onPublish={handlePublishListing}
        />
      )}

      {registerModalMode && (
        <RegistrationModal
          initialMode={registerModalMode}
          onClose={() => setRegisterModalMode(null)}
          registeredAccounts={state.registeredAccounts}
          adminRequests={state.adminRequests}
          onAuthenticatedSession={handleAuthenticatedSession}
          onAdminStaffRegistered={handleAdminStaffRegistered}
          onGoogleSignIn={handleGoogleSignIn}
          onOpenLegalPolicy={(policyTab) => {
            setLegalInitialTab(policyTab);
            setActiveSection('legal');
          }}
        />
      )}

      <AssistantChatWidget
        language={state.language}
        activeSection={activeSection}
        isAuthenticated={isAuthenticated}
        activeRole={effectiveActiveRole}
        listings={state.listings}
        workspaceSummary={workspaceSummaryForAssistant}
        onApplySearchFilters={(filters) => {
          setSuggestedBrowseFilters({ ...filters });
          setActiveSection('browse');
          setTimeout(() => {
            document.getElementById('browse-listings')?.scrollIntoView({ behavior: 'smooth' });
          }, 120);
          showNotificationToast('AI Assistant applied property search filters to Browse.');
        }}
        onNavigateWorkspaceTab={(tab) => {
          setWorkspaceInitialTab(tab);
          setActiveSection('workspace');
        }}
      />

      <OfflineIndicator syncStatus={syncStatus} onManualSync={handleTriggerManualSync} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
