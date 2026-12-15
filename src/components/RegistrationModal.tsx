import React, { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Lock, LogIn, ShieldAlert, UserCheck, UserPlus, X } from 'lucide-react';
import type {
  AdminRegistrationRequest,
  AdminSubRole,
  AuthSessionUser,
  RegisteredAccount,
} from '../types/domain';
import {
  canProceedWithChecklist,
  validateAdminRegistration,
  validateUniqueRegistration,
} from '../utils/platformLogic';

export type AuthModalTab = 'signin' | 'tenant' | 'owner' | 'admin';

interface RegistrationModalProps {
  initialMode?: 'register' | 'signin';
  onClose: () => void;
  registeredAccounts: RegisteredAccount[];
  adminRequests: AdminRegistrationRequest[];
  onAuthenticatedSession: (
    token: string,
    user: AuthSessionUser,
    extra?: { occupancyOrOwnershipProfile?: string; kycRef?: string }
  ) => void;
  onAdminStaffRegistered: (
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
  ) => void;
  onGoogleSignIn: () => void;
  onOpenLegalPolicy: (tab: 'terms' | 'privacy' | 'retention') => void;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({
  initialMode = 'register',
  onClose,
  registeredAccounts,
  adminRequests,
  onAuthenticatedSession,
  onAdminStaffRegistered,
  onGoogleSignIn,
  onOpenLegalPolicy,
}) => {
  const [tab, setTab] = useState<AuthModalTab>(initialMode === 'signin' ? 'signin' : 'tenant');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Server Admin Claim status
  const [adminStatus, setAdminStatus] = useState<{
    adminClaimed: boolean;
    envPasscodeConfigured: boolean;
    bootstrapAdminEmail: string;
  } | null>(null);

  useEffect(() => {
    setTab(initialMode === 'signin' ? 'signin' : 'tenant');
  }, [initialMode]);

  useEffect(() => {
    fetch('/api/auth/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setAdminStatus(data);
      })
      .catch(() => {
        // Ignore offline check
      });
  }, []);

  // Sign In state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // First-Run Admin Claim state
  const [showAdminClaim, setShowAdminClaim] = useState(false);
  const [claimEmail, setClaimEmail] = useState('zsarfreelance@gmail.com');
  const [claimPasscode, setClaimPasscode] = useState('');

  // Tenant Registration state
  const [tenantName, setTenantName] = useState('');
  const [tenantEmail, setTenantEmail] = useState('');
  const [tenantPhone, setTenantPhone] = useState('');
  const [tenantCity, setTenantCity] = useState('Mumbai');
  const [tenantKycRef, setTenantKycRef] = useState('');
  const [tenantProfile, setTenantProfile] = useState('Working Professional / Solo Licensee');
  const [tenantPassword, setTenantPassword] = useState('');
  const [tenantAntiBroker, setTenantAntiBroker] = useState(false);
  const [tenantNonEscrow, setTenantNonEscrow] = useState(false);
  const [tenantTermsAccepted, setTenantTermsAccepted] = useState(false);
  const [tenantReadAll, setTenantReadAll] = useState(false);

  // Owner Registration state
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerCity, setOwnerCity] = useState('Mumbai');
  const [ownerIsNri, setOwnerIsNri] = useState(false);
  const [ownerCountry, setOwnerCountry] = useState('India');
  const [ownerKycRef, setOwnerKycRef] = useState('');
  const [ownerProfile, setOwnerProfile] = useState('Registered Freehold Flat Owner');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [ownerAntiBroker, setOwnerAntiBroker] = useState(false);
  const [ownerNonEscrow, setOwnerNonEscrow] = useState(false);
  const [ownerTermsAccepted, setOwnerTermsAccepted] = useState(false);
  const [ownerReadAll, setOwnerReadAll] = useState(false);

  // Admin-side Staff Registration state
  const [admName, setAdmName] = useState('');
  const [admEmail, setAdmEmail] = useState('');
  const [admPhone, setAdmPhone] = useState('');
  const [admSubRole, setAdmSubRole] = useState<AdminSubRole>('Paralegal');
  const [admCredRef, setAdmCredRef] = useState('');
  const [admCity, setAdmCity] = useState('Mumbai');
  const [admNotes, setAdmNotes] = useState('');
  const [admPassword, setAdmPassword] = useState('');
  const [admGateAck, setAdmGateAck] = useState(false);
  const [admTermsAccepted, setAdmTermsAccepted] = useState(false);

  const tenantGate = canProceedWithChecklist([
    tenantAntiBroker,
    tenantNonEscrow,
    tenantTermsAccepted,
    tenantReadAll,
  ]);
  const ownerGate = canProceedWithChecklist([
    ownerAntiBroker,
    ownerNonEscrow,
    ownerTermsAccepted,
    ownerReadAll,
  ]);
  const adminGate = canProceedWithChecklist([admGateAck, admTermsAccepted]);

  const handleSignInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail.includes('@') || loginPassword.length < 1) {
      setError('Enter your registered email address and password.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Invalid credentials.');
        return;
      }
      onAuthenticatedSession(data.token, data.user);
      onClose();
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (claimPasscode.length < 8) {
      setError('Choose a secure Admin passcode of at least 8 characters.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/admin-claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: claimEmail.trim(),
          passcode: claimPasscode,
          displayName: 'Sarfaraz Qureshi',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Admin Desk claim failed.');
        return;
      }
      onAuthenticatedSession(data.token, data.user);
      onClose();
    } catch {
      setError('Unable to reach authentication server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTenantSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (tenantName.trim().length < 2 || !tenantEmail.includes('@') || tenantPhone.trim().length < 8) {
      setError('Enter valid Tenant/Guest name, email, and mobile number.');
      return;
    }
    if (tenantPassword.length < 8) {
      setError('Create a password of at least 8 characters to secure your Tenant Workspace.');
      return;
    }
    if (!tenantGate.ready) {
      setError(
        `Read and check all 4 required declarations before registering (${tenantGate.remainingCount} remaining).`
      );
      return;
    }

    const dupCheck = validateUniqueRegistration(
      { email: tenantEmail, phone: tenantPhone, kycRef: tenantKycRef },
      registeredAccounts,
      adminRequests
    );
    if (!dupCheck.valid) {
      setError(dupCheck.error || 'Duplicate account detected.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: tenantName.trim(),
          email: tenantEmail.trim(),
          phone: tenantPhone.trim(),
          password: tenantPassword,
          role: 'tenant',
          isNRI: false,
          city: tenantCity.trim() || 'Mumbai',
          country: 'India',
          kycRef: tenantKycRef.trim() || 'KYC-PENDING',
          antiBrokerAccepted: true,
          disclaimerAccepted: true,
          termsPrivacyRetentionAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Registration failed.');
        return;
      }
      onAuthenticatedSession(data.token, data.user, {
        occupancyOrOwnershipProfile: tenantProfile,
        kycRef: tenantKycRef.trim() || 'KYC-PENDING',
      });
      onClose();
    } catch {
      setError('Unable to reach registration server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOwnerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (ownerName.trim().length < 2 || !ownerEmail.includes('@') || ownerPhone.trim().length < 8) {
      setError('Enter valid Owner name, email, and contact number.');
      return;
    }
    if (ownerPassword.length < 8) {
      setError('Create a password of at least 8 characters to secure your Owner Workspace.');
      return;
    }
    if (!ownerGate.ready) {
      setError(
        `Read and check all 4 Owner compliance declarations before registering (${ownerGate.remainingCount} remaining).`
      );
      return;
    }

    const dupCheck = validateUniqueRegistration(
      { email: ownerEmail, phone: ownerPhone, kycRef: ownerKycRef },
      registeredAccounts,
      adminRequests
    );
    if (!dupCheck.valid) {
      setError(dupCheck.error || 'Duplicate account detected.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: ownerName.trim(),
          email: ownerEmail.trim(),
          phone: ownerPhone.trim(),
          password: ownerPassword,
          role: 'owner',
          isNRI: ownerIsNri,
          city: ownerCity.trim() || 'Mumbai',
          country: ownerIsNri ? ownerCountry.trim() || 'Overseas' : 'India',
          kycRef: ownerKycRef.trim() || 'TITLE-PENDING',
          antiBrokerAccepted: true,
          disclaimerAccepted: true,
          termsPrivacyRetentionAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Owner registration failed.');
        return;
      }
      onAuthenticatedSession(data.token, data.user, {
        occupancyOrOwnershipProfile: ownerProfile,
        kycRef: ownerKycRef.trim() || 'TITLE-PENDING',
      });
      onClose();
    } catch {
      setError('Unable to reach registration server.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateAdminRegistration({
      applicantName: admName,
      applicantEmail: admEmail,
      phone: admPhone,
      requestedSubRole: admSubRole,
      credentialRef: admCredRef,
      jurisdictionCity: admCity,
    });
    if (!check.valid) {
      setError(check.error || 'Verify all Admin staff credentials.');
      return;
    }
    if (admPassword.length < 8) {
      setError('Create an 8+ character password for your Admin application.');
      return;
    }
    if (!adminGate.ready) {
      setError(
        `Read and check both Admin staff gate and policy retention declarations (${adminGate.remainingCount} remaining).`
      );
      return;
    }

    const dupCheck = validateUniqueRegistration(
      { email: admEmail, phone: admPhone, kycRef: admCredRef },
      registeredAccounts,
      adminRequests
    );
    if (!dupCheck.valid) {
      setError(dupCheck.error || 'Duplicate credentials detected.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/admin-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantName: admName.trim(),
          applicantEmail: admEmail.trim(),
          phone: admPhone.trim(),
          password: admPassword,
          requestedSubRole: admSubRole,
          credentialRef: admCredRef.trim(),
          jurisdictionCity: admCity.trim(),
          notes: admNotes.trim(),
          termsPrivacyRetentionAccepted: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Admin registration failed.');
        return;
      }
      onAdminStaffRegistered(data.token, data.user, {
        applicantName: admName.trim(),
        applicantEmail: admEmail.trim(),
        phone: admPhone.trim(),
        requestedSubRole: admSubRole,
        credentialRef: admCredRef.trim(),
        jurisdictionCity: admCity.trim(),
        notes: admNotes.trim() || 'Awaiting existing Platform Admin verification.',
      });
      setSuccessMsg(
        `Admin staff application (${admSubRole}) submitted for ${admName.trim()}. Admin Desk stays locked until approved by an existing Admin.`
      );
    } catch {
      setError('Unable to reach server.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="reg-modal-title"
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 id="reg-modal-title" className="font-display text-xl font-bold text-slate-900">
              Secured Role Access &amp; Separate Registration
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Each account is strictly bound to one verified email, mobile number, and KYC reference.
              Tenants and Owners are isolated to their own workspaces; Admin Desk requires explicit
              confirmation.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication dialog"
            className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 4 Tabs: Sign In + 3 Separate Registration Types */}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <button
            type="button"
            data-testid="auth-tab-signin"
            onClick={() => {
              setTab('signin');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'signin'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            Sign In
          </button>
          <button
            type="button"
            data-testid="auth-tab-tenant"
            onClick={() => {
              setTab('tenant');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'tenant'
                ? 'border-blue-900 bg-blue-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Register Tenant
          </button>
          <button
            type="button"
            data-testid="auth-tab-owner"
            onClick={() => {
              setTab('owner');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'owner'
                ? 'border-blue-900 bg-blue-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Register Owner
          </button>
          <button
            type="button"
            data-testid="auth-tab-admin"
            onClick={() => {
              setTab('admin');
              setError(null);
              setSuccessMsg(null);
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors cursor-pointer ${
              tab === 'admin'
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Admin Staff
          </button>
        </div>

        {successMsg && (
          <div className="mt-4 flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-900">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
            <span>{successMsg}</span>
          </div>
        )}

        {error && (
          <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800">
            {error}
          </div>
        )}

        {/* TAB 0: SIGN IN */}
        {tab === 'signin' && (
          <div className="mt-5 space-y-5">
            <form onSubmit={handleSignInSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-slate-700">
                    Registered Email
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="name@example.in"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
                <div>
                  <label htmlFor="login-pass" className="block text-xs font-medium text-slate-700">
                    Password
                  </label>
                  <input
                    id="login-pass"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter password"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-lg bg-blue-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Verifying...' : 'Sign In to Secured Workspace'}
                </button>
                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 hover:bg-slate-50 cursor-pointer"
                >
                  Sign In with Google
                </button>
              </div>
            </form>

            {/* First-Run Bootstrap Admin Claim when ADMIN_PASSCODE env is not yet set */}
            {adminStatus && !adminStatus.adminClaimed && !adminStatus.envPasscodeConfigured && (
              <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <KeyRound className="h-4 w-4 text-amber-800" aria-hidden="true" />
                    First-Run Platform Admin Initialization
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAdminClaim((prev) => !prev)}
                    className="text-xs font-semibold text-blue-900 underline cursor-pointer"
                  >
                    {showAdminClaim ? 'Hide Setup' : 'Claim Super Admin Desk'}
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-700">
                  No <code>ADMIN_PASSCODE</code> secret is configured yet.{' '}
                  <strong className="font-mono">{adminStatus.bootstrapAdminEmail}</strong> can set an
                  initial Admin Desk passcode once to unlock Admin approvals.
                </p>

                {showAdminClaim && (
                  <form onSubmit={handleAdminClaimSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
                    <input
                      type="email"
                      aria-label="Platform Admin Email"
                      value={claimEmail}
                      onChange={(e) => setClaimEmail(e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900"
                    />
                    <input
                      type="password"
                      aria-label="Choose Admin Passcode"
                      value={claimPasscode}
                      onChange={(e) => setClaimPasscode(e.target.value)}
                      placeholder="Set 8+ char passcode"
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                    />
                    <button
                      type="submit"
                      disabled={submitting}
                      className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
                    >
                      Claim Admin Desk
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 1: TENANT / PG GUEST REGISTRATION */}
        {tab === 'tenant' && (
          <form onSubmit={handleTenantSubmit} className="mt-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              Creates a <strong>Tenant &amp; PG Workspace</strong> account strictly bound to your
              email, phone, and masked KYC reference (duplicate identities blocked).
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-t-name" className="block text-xs font-medium text-slate-700">
                  Full Legal Name
                </label>
                <input
                  id="reg-t-name"
                  type="text"
                  value={tenantName}
                  onChange={(e) => setTenantName(e.target.value)}
                  placeholder="e.g. Aarav Verma"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-t-email" className="block text-xs font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  id="reg-t-email"
                  type="email"
                  value={tenantEmail}
                  onChange={(e) => setTenantEmail(e.target.value)}
                  placeholder="aarav@example.in"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-t-phone" className="block text-xs font-medium text-slate-700">
                  Mobile Number (+91)
                </label>
                <input
                  id="reg-t-phone"
                  type="tel"
                  value={tenantPhone}
                  onChange={(e) => setTenantPhone(e.target.value)}
                  placeholder="+91 98200 12345"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-t-pass" className="block text-xs font-medium text-slate-700">
                  Password (min 8 chars)
                </label>
                <input
                  id="reg-t-pass"
                  type="password"
                  value={tenantPassword}
                  onChange={(e) => setTenantPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-t-city" className="block text-xs font-medium text-slate-700">
                  Preferred City
                </label>
                <input
                  id="reg-t-city"
                  type="text"
                  value={tenantCity}
                  onChange={(e) => setTenantCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-t-kyc" className="block text-xs font-medium text-slate-700">
                  Aadhaar / Passport Ref (Masked)
                </label>
                <input
                  id="reg-t-kyc"
                  type="text"
                  value={tenantKycRef}
                  onChange={(e) => setTenantKycRef(e.target.value)}
                  placeholder="XXXX-XXXX-4821"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="reg-t-prof" className="block text-xs font-medium text-slate-700">
                  Occupancy Category
                </label>
                <select
                  id="reg-t-prof"
                  value={tenantProfile}
                  onChange={(e) => setTenantProfile(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Working Professional / Solo Licensee">Working Professional</option>
                  <option value="Family Household">Family Household</option>
                  <option value="University Student / PG Guest">Student / PG Guest</option>
                  <option value="Commercial / Business Licensee">Commercial / Business Lessee</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">
                  Mandatory Tenant / Guest Compliance List (Read &amp; Check All 4)
                </p>
                <span className="font-mono text-[11px] font-semibold text-blue-900">
                  {4 - tenantGate.remainingCount}/4 checked
                </span>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tenantAntiBroker}
                  onChange={(e) => setTenantAntiBroker(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  <strong>1. Zero-Broker &amp; Unique Account:</strong> I register solely as a direct
                  prospective Tenant / PG Guest / Commercial Lessee and NOT as a broker, sub-agent,
                  or duplicate identity.
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tenantNonEscrow}
                  onChange={(e) => setTenantNonEscrow(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  <strong>2. Non-Escrow Direct Payments:</strong> I acknowledge rent and security
                  deposits are paid directly to the verified owner (zero platform escrow).
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tenantTermsAccepted}
                  onChange={(e) => setTenantTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  <strong>3. Legal Policies:</strong> I strictly accept the{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegalPolicy('terms');
                    }}
                    className="font-semibold text-blue-900 underline cursor-pointer"
                  >
                    Terms &amp; Conditions
                  </button>
                  ,{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegalPolicy('privacy');
                    }}
                    className="font-semibold text-blue-900 underline cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                  , and{' '}
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenLegalPolicy('retention');
                    }}
                    className="font-semibold text-blue-900 underline cursor-pointer"
                  >
                    Indian Data Retention Policy
                  </button>
                  .
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs font-medium text-blue-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={tenantReadAll}
                  onChange={(e) => setTenantReadAll(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-blue-400 text-blue-900"
                />
                <span>
                  <strong>4. Read Confirmation:</strong> I have read and confirmed all 3 disclosures
                  above.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || !tenantGate.ready}
              className="w-full rounded-lg bg-blue-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
            >
              {submitting
                ? 'Creating Account...'
                : tenantGate.ready
                ? 'Complete Tenant / Guest Registration'
                : `Read & Check All 4 List Items First (${tenantGate.remainingCount} left)`}
            </button>
          </form>
        )}

        {/* TAB 2: PROPERTY OWNER / NRI REGISTRATION */}
        {tab === 'owner' && (
          <form onSubmit={handleOwnerSubmit} className="mt-5 space-y-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
              Creates a role-isolated <strong>Owner / NRI Landlord Workspace</strong> for direct
              property publishing, schedules, deposit settlement confirmations, and Admin delegation.
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-o-name" className="block text-xs font-medium text-slate-700">
                  Owner / Co-Owner Name
                </label>
                <input
                  id="reg-o-name"
                  type="text"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Sunita Nair"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-o-email" className="block text-xs font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  id="reg-o-email"
                  type="email"
                  value={ownerEmail}
                  onChange={(e) => setOwnerEmail(e.target.value)}
                  placeholder="sunita.nair@example.com"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-o-phone" className="block text-xs font-medium text-slate-700">
                  Phone / WhatsApp
                </label>
                <input
                  id="reg-o-phone"
                  type="tel"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="+91 / +65 / +44 ..."
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-o-pass" className="block text-xs font-medium text-slate-700">
                  Password (min 8 chars)
                </label>
                <input
                  id="reg-o-pass"
                  type="password"
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-o-city" className="block text-xs font-medium text-slate-700">
                  Primary Property City
                </label>
                <input
                  id="reg-o-city"
                  type="text"
                  value={ownerCity}
                  onChange={(e) => setOwnerCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-o-kyc" className="block text-xs font-medium text-slate-700">
                  Index-II / Property Tax / Share Cert Ref
                </label>
                <input
                  id="reg-o-kyc"
                  type="text"
                  value={ownerKycRef}
                  onChange={(e) => setOwnerKycRef(e.target.value)}
                  placeholder="e.g. CHS-SHARE-412 / PTIN-8821"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="reg-o-prof" className="block text-xs font-medium text-slate-700">
                  Ownership Standing
                </label>
                <select
                  id="reg-o-prof"
                  value={ownerProfile}
                  onChange={(e) => setOwnerProfile(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Registered Freehold Flat Owner">Freehold Flat Owner</option>
                  <option value="NRI Landlord (POA / NRO)">NRI Landlord (NRO Remittance)</option>
                  <option value="PG Hostel / Co-Living Proprietor">PG / Co-Living Proprietor</option>
                  <option value="Commercial / Estate Owner">Commercial / Retail / Warehouse Owner</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">
                  Mandatory Owner / NRI Compliance List (Read &amp; Check All 4)
                </p>
                <span className="font-mono text-[11px] font-semibold text-blue-900">
                  {4 - ownerGate.remainingCount}/4 checked
                </span>
              </div>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ownerIsNri}
                  onChange={(e) => setOwnerIsNri(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  I reside outside India (NRI / OCI owner) and require NRO / Section 195 TDS workflows.
                </span>
              </label>

              {ownerIsNri && (
                <div>
                  <label htmlFor="reg-o-country" className="block text-xs font-medium text-slate-700">
                    Country of Residence
                  </label>
                  <input
                    id="reg-o-country"
                    type="text"
                    value={ownerCountry}
                    onChange={(e) => setOwnerCountry(e.target.value)}
                    placeholder="e.g. Singapore, UAE, UK, USA"
                    className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-900"
                  />
                </div>
              )}

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ownerAntiBroker}
                  onChange={(e) => setOwnerAntiBroker(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  <strong>1. Mandatory Anti-Broker Declaration:</strong> I am the legal title holder /
                  authorized owner and NOT a real estate broker or duplicate account.
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ownerNonEscrow}
                  onChange={(e) => setOwnerNonEscrow(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  <strong>2. Non-Escrow &amp; Admin Delegation:</strong> Security deposits and rent
                  move directly to my bank / NRO account; Admin facilitates drafting &amp; SRO filings.
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ownerTermsAccepted}
                  onChange={(e) => setOwnerTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  <strong>3. Terms &amp; Indian Data Policy:</strong> I strictly accept the Terms &amp;
                  Conditions, DPDP Privacy Policy, Non-Escrow Notice, and Indian User Data Retention
                  Policy.
                </span>
              </label>

              <label className="flex items-start gap-2.5 text-xs font-medium text-blue-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={ownerReadAll}
                  onChange={(e) => setOwnerReadAll(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-blue-400 text-blue-900"
                />
                <span>
                  <strong>4. Read Confirmation:</strong> I have read every owner requirement above
                  before registering.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || !ownerGate.ready}
              className="w-full rounded-lg bg-blue-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
            >
              {submitting
                ? 'Creating Owner Workspace...'
                : ownerGate.ready
                ? 'Complete Owner / NRI Registration'
                : `Read & Check All 4 List Items First (${ownerGate.remainingCount} left)`}
            </button>
          </form>
        )}

        {/* TAB 3: ADMIN / PARALEGAL STAFF REGISTRATION (APPROVAL GATED) */}
        {tab === 'admin' && (
          <form onSubmit={handleAdminSubmit} className="mt-5 space-y-4">
            <div className="rounded-lg border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
              <div className="flex items-center gap-1.5 font-bold">
                <ShieldAlert className="h-4 w-4 text-amber-700" aria-hidden="true" />
                Mandatory Admin Confirmation Required
              </div>
              <p className="mt-1">
                Submitting this form registers an Admin-side staff applicant (Paralegal, Field
                Registrar, Compliance Officer, or Verification Officer) in{' '}
                <strong>Pending Approval</strong> status. Access to the Admin Desk stays strictly
                locked until confirmed by an existing authorized Admin (Sarfaraz Qureshi).
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-a-name" className="block text-xs font-medium text-slate-700">
                  Full Name
                </label>
                <input
                  id="reg-a-name"
                  type="text"
                  value={admName}
                  onChange={(e) => setAdmName(e.target.value)}
                  placeholder="e.g. Adv. Neha Kulkarni"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-a-email" className="block text-xs font-medium text-slate-700">
                  Official Email
                </label>
                <input
                  id="reg-a-email"
                  type="email"
                  value={admEmail}
                  onChange={(e) => setAdmEmail(e.target.value)}
                  placeholder="neha.paralegal@nivasdirect.in"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-a-phone" className="block text-xs font-medium text-slate-700">
                  Direct Phone
                </label>
                <input
                  id="reg-a-phone"
                  type="tel"
                  value={admPhone}
                  onChange={(e) => setAdmPhone(e.target.value)}
                  placeholder="+91 98200 55441"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-a-pass" className="block text-xs font-medium text-slate-700">
                  Password (min 8 chars)
                </label>
                <input
                  id="reg-a-pass"
                  type="password"
                  value={admPassword}
                  onChange={(e) => setAdmPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="reg-a-role" className="block text-xs font-medium text-slate-700">
                  Admin-Side Staff Type
                </label>
                <select
                  id="reg-a-role"
                  value={admSubRole}
                  onChange={(e) => setAdmSubRole(e.target.value as AdminSubRole)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Paralegal">Paralegal (Drafting &amp; Notices)</option>
                  <option value="Field Registrar">Field Registrar (Biometric &amp; SRO)</option>
                  <option value="Compliance Officer">Compliance Officer (NRI TDS / BNS)</option>
                  <option value="Verification Officer">Verification Officer (Anti-Broker Audit)</option>
                </select>
              </div>
              <div>
                <label htmlFor="reg-a-cred" className="block text-xs font-medium text-slate-700">
                  Bar Council / Registrar / ID Reference
                </label>
                <input
                  id="reg-a-cred"
                  type="text"
                  value={admCredRef}
                  onChange={(e) => setAdmCredRef(e.target.value)}
                  placeholder="e.g. MAH/6102/2021"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="reg-a-city" className="block text-xs font-medium text-slate-700">
                  Jurisdiction City
                </label>
                <input
                  id="reg-a-city"
                  type="text"
                  value={admCity}
                  onChange={(e) => setAdmCity(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
            </div>

            <div>
              <label htmlFor="reg-a-notes" className="block text-xs font-medium text-slate-700">
                Operational Scope &amp; Endorsement Note
              </label>
              <textarea
                id="reg-a-notes"
                rows={2}
                value={admNotes}
                onChange={(e) => setAdmNotes(e.target.value)}
                placeholder="Specify court/sub-registrar desk assignment or Bandra JMFC paralegal coverage..."
                className="mt-1 w-full rounded-lg border border-slate-300 p-2.5 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-900">
                  Admin Staff Approval &amp; Audit Checklist ({2 - adminGate.remainingCount}/2 checked)
                </p>
              </div>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={admGateAck}
                  onChange={(e) => setAdmGateAck(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  1. I understand Admin Desk permissions stay strictly locked until an authorized
                  Platform Admin confirms my credentials.
                </span>
              </label>
              <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={admTermsAccepted}
                  onChange={(e) => setAdmTermsAccepted(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-900"
                />
                <span>
                  2. I accept the Terms, Confidentiality Obligations, DPDP Privacy Policy, and
                  180-day CERT-In Admin Audit Retention Policy.
                </span>
              </label>
            </div>

            <button
              type="submit"
              disabled={submitting || !adminGate.ready}
              className="w-full rounded-lg bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600 cursor-pointer"
            >
              {submitting
                ? 'Submitting...'
                : adminGate.ready
                ? 'Submit Admin Registration for Approval'
                : `Check Both Confirmations to Apply (${adminGate.remainingCount} left)`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
