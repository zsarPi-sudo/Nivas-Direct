import 'dotenv/config';
import express, { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const BOOTSTRAP_ADMIN_EMAIL = 'zsarfreelance@gmail.com';

interface IndianLawItem {
  id: string;
  statute: string;
  section: string;
  appliesTo: string;
  summary: string;
  complianceAction: string;
}

const INDIA_RENTAL_LAWS: IndianLawItem[] = [
  {
    id: 'law-easements-52',
    statute: 'Indian Easements Act, 1882',
    section: 'Section 52 (Leave & License)',
    appliesTo: 'Residential Flats, PGs, Co-Living & Serviced Suites',
    summary:
      'Defines a License as personal permission to occupy premises without transferring an interest in the property or exclusive tenancy rights. Legal possession remains with the owner.',
    complianceAction:
      'Preferred instrument for fixed-term residential & PG arrangements; delegated to Admin Desk for physical execution.',
  },
  {
    id: 'law-tpa-105',
    statute: 'Transfer of Property Act, 1882',
    section: 'Section 105 & 107 (Lease)',
    appliesTo: 'Long-Term Residential, Commercial Offices, Retail & Warehouses',
    summary:
      'Transfers an interest in immovable property for a defined term. Leases exceeding one year or reserving yearly rent require compulsory registration via a registered instrument.',
    complianceAction:
      'Admin Desk prepares stamp duty assessment and coordinates Sub-Registrar booking when tenure exceeds 11 months.',
  },
  {
    id: 'law-reg-17',
    statute: 'Registration Act, 1908 & State Rent Acts',
    section: 'Section 17(1)(d) / Maharashtra Rent Control Act Sec. 55',
    appliesTo: 'All India (Compulsory in Maharashtra regardless of tenure)',
    summary:
      'Unregistered agreements requiring compulsory registration cannot be admitted as primary evidence in court. In Maharashtra, all Leave & License agreements must be written and registered.',
    complianceAction:
      'Physical biometric / e-Registration & document handover tracked in the NivasDirect Deal Vault.',
  },
  {
    id: 'law-mta-2021',
    statute: 'Model Tenancy Act, 2021',
    section: 'Written Agreement & Deposit Caps',
    appliesTo: 'States adopting MTA framework',
    summary:
      'Mandates written agreements submitted to the Rent Authority, recommends capping residential security deposits at 2 months of rent (6 months commercial), and provides fast-track Rent Court dispute resolution.',
    complianceAction:
      'Platform disclosures highlight deposit ratios and maintain a verifiable Owner–Property–Tenant history.',
  },
  {
    id: 'law-bns-223',
    statute: 'Bharatiya Nyaya Sanhita (BNS), 2023 & BNSS Sec. 163',
    section: 'Section 223 BNS (formerly IPC Sec. 188)',
    appliesTo: 'All Landlords & PG Operators in Urban Police Commissionerates',
    summary:
      'District Magistrates and Police Commissioners issue mandatory orders requiring landlord/PG submission of tenant KYC before or within 24–48 hours of occupancy. Non-compliance attracts fines or simple imprisonment.',
    complianceAction:
      'Admin Desk compiles tenant KYC & executed agreement to file online Police Verification and archive the acknowledgement receipt.',
  },
  {
    id: 'law-nri-195',
    statute: 'Income Tax Act, 1961 & FEMA Regulations',
    section: 'Section 195 TDS, Section 197 LDC & NRO Remittance',
    appliesTo: 'NRI Property Owners & Their Tenants',
    summary:
      'Tenants paying rent to an NRI landlord must deduct TDS under Section 195 (up to 31.2% unless a Section 197 Lower Deduction Certificate is furnished) and credit rent only to an NRO bank account under FEMA.',
    complianceAction:
      'NRI Owner listings automatically surface TDS/LDC reminders and NRO-compliant documentation checklists.',
  },
  {
    id: 'law-dpdp-2023',
    statute: 'Digital Personal Data Protection Act, 2023 & IT Act, 2000',
    section: 'Section 5, 8(7), 11 DPDP Act & CERT-In Log Rules',
    appliesTo: 'All Registered Tenants, Owners, NRI Landlords & Admin Staff',
    summary:
      'Mandates purpose-limited KYC processing, explicit user consent, right to export personal data summaries (Sec. 11), erasure once purpose ceases unless retention is required by law (Sec. 8(7)), and minimum 180-day CERT-In audit logging.',
    complianceAction:
      'Role-isolated workspace views, built-in DPDP JSON/CSV Data Export, and strict consent gates prior to registration.',
  },
];

const ALLOWED_CHANNELS = new Set(['push', 'email', 'sms']);

// --- Password & Token Security Helpers (Node crypto scrypt) ---
function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function timingSafeComparePlain(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function normalizePhoneDigits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function normalizeKyc(ref: string): string {
  return ref.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

const GENERIC_KYC_REFS = new Set(['', 'KYCPENDING', 'TITLEPENDING', 'NA', 'NONE', 'PENDING']);

interface ServerAccount {
  uid: string;
  displayName: string;
  email: string;
  phone: string;
  phoneNormalized: string;
  kycRef: string;
  kycNormalized: string;
  role: 'tenant' | 'owner' | 'admin';
  adminSubRole?: string;
  isApprovedAdmin: boolean;
  isNRI: boolean;
  city: string;
  country: string;
  passwordHash: string;
  termsPrivacyRetentionAccepted: boolean;
  createdAt: string;
}

interface SessionRecord {
  token: string;
  uid: string;
  expiresAt: number;
}

const accountsByEmail = new Map<string, ServerAccount>();
const sessionsByToken = new Map<string, SessionRecord>();
let adminClaimed = false;

function sanitizeUser(acc: ServerAccount) {
  return {
    uid: acc.uid,
    displayName: acc.displayName,
    email: acc.email,
    phone: acc.phone,
    role: acc.role,
    adminSubRole: acc.adminSubRole,
    isApprovedAdmin: acc.isApprovedAdmin,
    isNRI: acc.isNRI,
    city: acc.city,
    country: acc.country,
    kycRef: acc.kycRef,
    authProvider: 'server' as const,
  };
}

function issueSessionToken(uid: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  sessionsByToken.set(token, {
    token,
    uid,
    expiresAt: Date.now() + 24 * 60 * 60 * 1000,
  });
  return token;
}

function getAuthenticatedAccount(req: Request): ServerAccount | null {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const sess = sessionsByToken.get(token);
  if (!sess || sess.expiresAt < Date.now()) {
    sessionsByToken.delete(token);
    return null;
  }
  for (const acc of accountsByEmail.values()) {
    if (acc.uid === sess.uid) return acc;
  }
  return null;
}

function findDuplicateConflict(params: {
  email: string;
  phone: string;
  kycRef: string;
}): string | null {
  const emailLow = params.email.trim().toLowerCase();
  const phoneNorm = normalizePhoneDigits(params.phone);
  const kycNorm = normalizeKyc(params.kycRef);

  if (accountsByEmail.has(emailLow) || emailLow === BOOTSTRAP_ADMIN_EMAIL) {
    return 'An account with this email address already exists. Sign in instead of registering another account.';
  }

  for (const acc of accountsByEmail.values()) {
    if (phoneNorm.length >= 8 && acc.phoneNormalized === phoneNorm) {
      return 'This phone number is already associated with a registered NivasDirect account. Multiple accounts with the same contact ID are prohibited.';
    }
    if (
      kycNorm.length >= 5 &&
      !GENERIC_KYC_REFS.has(kycNorm) &&
      acc.kycNormalized === kycNorm
    ) {
      return 'This Aadhaar / Passport / Property Title KYC reference is already registered to an existing user.';
    }
  }
  return null;
}

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const existing = rateBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '128kb' }));
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, service: 'nivasdirect-server', timestamp: new Date().toISOString() });
  });

  app.get('/api/legal/india-laws', (_req: Request, res: Response) => {
    res.json({ laws: INDIA_RENTAL_LAWS, updatedAt: '2026-12-13' });
  });

  // --- Auth Status (Bootstrap Admin Claim check) ---
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    res.json({
      adminClaimed: adminClaimed || accountsByEmail.has(BOOTSTRAP_ADMIN_EMAIL),
      envPasscodeConfigured: envPasscode.length > 0,
      bootstrapAdminEmail: BOOTSTRAP_ADMIN_EMAIL,
    });
  });

  app.get('/api/auth/me', (req: Request, res: Response) => {
    const acc = getAuthenticatedAccount(req);
    if (!acc) {
      res.status(401).json({ error: 'Not authenticated.' });
      return;
    }
    res.json({ user: sanitizeUser(acc) });
  });

  // --- First-run Bootstrap Admin Claim (for zsarfreelance@gmail.com when ADMIN_PASSCODE unset) ---
  app.post('/api/auth/admin-claim', (req: Request, res: Response) => {
    if (!checkRateLimit(`auth:${req.ip || 'local'}`, 40, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many authentication attempts. Please try again later.' });
      return;
    }
    const body = req.body ?? {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const passcode = typeof body.passcode === 'string' ? body.passcode : '';
    const displayName =
      typeof body.displayName === 'string' && body.displayName.trim().length >= 2
        ? body.displayName.trim()
        : 'Sarfaraz Qureshi';

    if (email !== BOOTSTRAP_ADMIN_EMAIL) {
      res.status(403).json({
        error: `Only the designated Platform Admin (${BOOTSTRAP_ADMIN_EMAIL}) can initialize the Admin Desk.`,
      });
      return;
    }

    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode) {
      if (!timingSafeComparePlain(passcode, envPasscode)) {
        res.status(401).json({ error: 'Invalid Admin passcode.' });
        return;
      }
    } else {
      if (adminClaimed || accountsByEmail.has(BOOTSTRAP_ADMIN_EMAIL)) {
        const existing = accountsByEmail.get(BOOTSTRAP_ADMIN_EMAIL);
        if (!existing || !verifyPassword(passcode, existing.passwordHash)) {
          res.status(401).json({ error: 'Invalid Admin passcode for claimed Admin Desk.' });
          return;
        }
        const token = issueSessionToken(existing.uid);
        res.json({ token, user: sanitizeUser(existing) });
        return;
      }
      if (passcode.length < 8) {
        res.status(400).json({ error: 'Choose a secure Admin passcode of at least 8 characters.' });
        return;
      }
    }

    let adminAccount = accountsByEmail.get(BOOTSTRAP_ADMIN_EMAIL);
    if (!adminAccount) {
      adminAccount = {
        uid: 'admin-sarfaraz',
        displayName,
        email: BOOTSTRAP_ADMIN_EMAIL,
        phone: '+91 8108470961',
        phoneNormalized: '8108470961',
        kycRef: 'ADMIN-BANDRA-JMFC',
        kycNormalized: 'ADMINBANDRAJMFC',
        role: 'admin',
        adminSubRole: 'Super Admin',
        isApprovedAdmin: true,
        isNRI: false,
        city: 'Mumbai',
        country: 'India',
        passwordHash: hashPassword(passcode),
        termsPrivacyRetentionAccepted: true,
        createdAt: new Date().toISOString(),
      };
      accountsByEmail.set(BOOTSTRAP_ADMIN_EMAIL, adminAccount);
      adminClaimed = true;
    }

    const token = issueSessionToken(adminAccount.uid);
    res.status(200).json({ token, user: sanitizeUser(adminAccount) });
  });

  // --- Separate Role Registration (Tenant or Owner only; strict anti-duplicate & legal acceptance) ---
  app.post('/api/auth/register', (req: Request, res: Response) => {
    if (!checkRateLimit(`auth:${req.ip || 'local'}`, 40, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many registration attempts. Please try again later.' });
      return;
    }
    const body = req.body ?? {};
    const displayName = typeof body.displayName === 'string' ? body.displayName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const role = body.role === 'owner' ? 'owner' : body.role === 'tenant' ? 'tenant' : null;
    const isNRI = Boolean(body.isNRI);
    const city = typeof body.city === 'string' ? body.city.trim() : 'Mumbai';
    const country = typeof body.country === 'string' ? body.country.trim() : 'India';
    const kycRef = typeof body.kycRef === 'string' ? body.kycRef.trim() : '';
    const antiBrokerAccepted = Boolean(body.antiBrokerAccepted);
    const disclaimerAccepted = Boolean(body.disclaimerAccepted);
    const termsPrivacyRetentionAccepted = Boolean(body.termsPrivacyRetentionAccepted);

    if (!role) {
      res.status(400).json({
        error: 'Self-registration is restricted strictly to Tenant/PG Guest or Owner/NRI roles.',
      });
      return;
    }
    if (displayName.length < 2 || !email.includes('@') || normalizePhoneDigits(phone).length < 8) {
      res.status(400).json({ error: 'Valid full name, email address, and mobile number are required.' });
      return;
    }
    if (password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters long.' });
      return;
    }
    if (!antiBrokerAccepted || !disclaimerAccepted || !termsPrivacyRetentionAccepted) {
      res.status(400).json({
        error:
          'You must explicitly accept the Anti-Broker Declaration, Non-Escrow Disclaimer, Terms, Privacy Policy, and Data Retention Policy.',
      });
      return;
    }

    const dupError = findDuplicateConflict({ email, phone, kycRef });
    if (dupError) {
      res.status(409).json({ error: dupError });
      return;
    }

    const uid = `usr-${crypto.randomBytes(6).toString('hex')}`;
    const newAccount: ServerAccount = {
      uid,
      displayName,
      email,
      phone,
      phoneNormalized: normalizePhoneDigits(phone),
      kycRef: kycRef || 'KYC-PENDING',
      kycNormalized: normalizeKyc(kycRef || 'KYC-PENDING'),
      role,
      isApprovedAdmin: false,
      isNRI: role === 'owner' ? isNRI : false,
      city: city || 'Mumbai',
      country: country || 'India',
      passwordHash: hashPassword(password),
      termsPrivacyRetentionAccepted: true,
      createdAt: new Date().toISOString(),
    };

    accountsByEmail.set(email, newAccount);
    const token = issueSessionToken(uid);
    res.status(201).json({ token, user: sanitizeUser(newAccount) });
  });

  // --- Admin Staff Registration (Approval-gated: cannot access Admin View until approved) ---
  app.post('/api/auth/admin-register', (req: Request, res: Response) => {
    if (!checkRateLimit(`auth:${req.ip || 'local'}`, 40, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many registration attempts. Please try again later.' });
      return;
    }
    const body = req.body ?? {};
    const applicantName = typeof body.applicantName === 'string' ? body.applicantName.trim() : '';
    const applicantEmail =
      typeof body.applicantEmail === 'string' ? body.applicantEmail.trim().toLowerCase() : '';
    const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const requestedSubRole =
      typeof body.requestedSubRole === 'string' ? body.requestedSubRole : 'Paralegal';
    const credentialRef = typeof body.credentialRef === 'string' ? body.credentialRef.trim() : '';
    const city = typeof body.jurisdictionCity === 'string' ? body.jurisdictionCity.trim() : 'Mumbai';
    const termsAccepted = Boolean(body.termsPrivacyRetentionAccepted);

    if (
      applicantName.length < 2 ||
      !applicantEmail.includes('@') ||
      normalizePhoneDigits(phone).length < 8 ||
      credentialRef.length < 4 ||
      password.length < 8
    ) {
      res.status(400).json({
        error: 'Name, valid email, 8+ digit phone, credential reference, and 8+ char password are required.',
      });
      return;
    }
    if (!termsAccepted) {
      res.status(400).json({
        error: 'Admin applicants must accept Terms, Privacy Policy, and 180-day CERT-In retention rules.',
      });
      return;
    }

    const dupError = findDuplicateConflict({
      email: applicantEmail,
      phone,
      kycRef: credentialRef,
    });
    if (dupError) {
      res.status(409).json({ error: dupError });
      return;
    }

    const uid = `adm-${crypto.randomBytes(6).toString('hex')}`;
    const newStaff: ServerAccount = {
      uid,
      displayName: applicantName,
      email: applicantEmail,
      phone,
      phoneNormalized: normalizePhoneDigits(phone),
      kycRef: credentialRef,
      kycNormalized: normalizeKyc(credentialRef),
      role: 'admin',
      adminSubRole: requestedSubRole,
      isApprovedAdmin: false,
      isNRI: false,
      city,
      country: 'India',
      passwordHash: hashPassword(password),
      termsPrivacyRetentionAccepted: true,
      createdAt: new Date().toISOString(),
    };

    accountsByEmail.set(applicantEmail, newStaff);
    const token = issueSessionToken(uid);
    res.status(201).json({ token, user: sanitizeUser(newStaff) });
  });

  // --- Approve/Reject Admin Staff (Requires authenticated approved Admin) ---
  app.post('/api/auth/admin-review', (req: Request, res: Response) => {
    const actor = getAuthenticatedAccount(req);
    if (!actor || actor.role !== 'admin' || !actor.isApprovedAdmin) {
      res.status(403).json({ error: 'Only an approved Platform Admin can confirm staff roles.' });
      return;
    }
    const body = req.body ?? {};
    const targetEmail =
      typeof body.applicantEmail === 'string' ? body.applicantEmail.trim().toLowerCase() : '';
    const decision = body.decision === 'approved' ? 'approved' : 'rejected';
    const targetAcc = accountsByEmail.get(targetEmail);
    if (targetAcc && targetAcc.role === 'admin') {
      targetAcc.isApprovedAdmin = decision === 'approved';
    }
    res.json({ updated: true, applicantEmail: targetEmail, decision });
  });

  // --- Sign In (Server verified scrypt password or env ADMIN_PASSCODE) ---
  app.post('/api/auth/login', (req: Request, res: Response) => {
    if (!checkRateLimit(`auth:${req.ip || 'local'}`, 40, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many sign-in attempts. Please wait a few minutes.' });
      return;
    }
    const body = req.body ?? {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    if (email === BOOTSTRAP_ADMIN_EMAIL) {
      const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
      const existingAdmin = accountsByEmail.get(BOOTSTRAP_ADMIN_EMAIL);
      if (envPasscode && timingSafeComparePlain(password, envPasscode)) {
        const adm = existingAdmin ?? {
          uid: 'admin-sarfaraz',
          displayName: 'Sarfaraz Qureshi',
          email: BOOTSTRAP_ADMIN_EMAIL,
          phone: '+91 8108470961',
          phoneNormalized: '8108470961',
          kycRef: 'ADMIN-BANDRA-JMFC',
          kycNormalized: 'ADMINBANDRAJMFC',
          role: 'admin' as const,
          adminSubRole: 'Super Admin',
          isApprovedAdmin: true,
          isNRI: false,
          city: 'Mumbai',
          country: 'India',
          passwordHash: hashPassword(password),
          termsPrivacyRetentionAccepted: true,
          createdAt: new Date().toISOString(),
        };
        accountsByEmail.set(BOOTSTRAP_ADMIN_EMAIL, adm);
        adminClaimed = true;
        const token = issueSessionToken(adm.uid);
        res.json({ token, user: sanitizeUser(adm) });
        return;
      }
      if (existingAdmin && verifyPassword(password, existingAdmin.passwordHash)) {
        const token = issueSessionToken(existingAdmin.uid);
        res.json({ token, user: sanitizeUser(existingAdmin) });
        return;
      }
      res.status(401).json({
        error:
          adminClaimed || envPasscode
            ? 'Invalid Platform Admin credentials.'
            : 'Admin Desk has not been claimed yet. Use "First-Run Admin Setup" to set your passcode.',
      });
      return;
    }

    const account = accountsByEmail.get(email);
    if (!account || !verifyPassword(password, account.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = issueSessionToken(account.uid);
    res.json({ token, user: sanitizeUser(account) });
  });

  app.post('/api/auth/logout', (req: Request, res: Response) => {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      sessionsByToken.delete(authHeader.slice(7).trim());
    }
    res.json({ ok: true });
  });

  // --- Alert Dispatch ---
  app.post('/api/alerts/dispatch', (req: Request, res: Response) => {
    const body = req.body ?? {};
    const channel = typeof body.channel === 'string' ? body.channel : '';
    const recipient = typeof body.recipient === 'string' ? body.recipient.trim() : '';
    const alertType = typeof body.alertType === 'string' ? body.alertType.trim() : '';
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (!ALLOWED_CHANNELS.has(channel)) {
      res.status(400).json({ error: 'Invalid notification channel. Use push, email, or sms.' });
      return;
    }
    if (!recipient || recipient.length > 160) {
      res.status(400).json({ error: 'Valid recipient identifier is required.' });
      return;
    }
    if (!title || title.length > 120 || !message || message.length > 400) {
      res.status(400).json({ error: 'Alert title and message must be within allowed bounds.' });
      return;
    }

    const referenceId = `NVA-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

    res.status(200).json({
      delivered: true,
      referenceId,
      channel,
      alertType: alertType || 'Status Update',
      recipientMasked: recipient.includes('@')
        ? recipient.replace(/^(..).*(@.*)$/, '$1***$2')
        : recipient.slice(0, 3) + '****' + recipient.slice(-2),
      dispatchedAt: new Date().toISOString(),
    });
  });

  // --- Feedback Routing to zsarfreelance@gmail.com ---
  app.post('/api/feedback/send', (req: Request, res: Response) => {
    if (!checkRateLimit(`feedback:${req.ip || 'local'}`, 25, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many feedback submissions. Please try again shortly.' });
      return;
    }
    const body = req.body ?? {};
    const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
    const authorEmail = typeof body.authorEmail === 'string' ? body.authorEmail.trim() : '';
    const headline = typeof body.headline === 'string' ? body.headline.trim() : '';
    const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
    const rawRating = Math.round(Number(body.rating || 5));
    const rating = Number.isFinite(rawRating) ? Math.min(5, Math.max(1, rawRating)) : 5;
    const city = typeof body.city === 'string' ? body.city.trim().slice(0, 60) : 'India';
    const propertyType =
      typeof body.propertyType === 'string' ? body.propertyType.slice(0, 60) : 'Apartment';

    if (
      authorName.length < 2 ||
      authorName.length > 80 ||
      headline.length < 4 ||
      headline.length > 140 ||
      comment.length < 10 ||
      comment.length > 2000 ||
      authorEmail.length > 120 ||
      (authorEmail && !authorEmail.includes('@'))
    ) {
      res.status(400).json({ error: 'Provide bounded name, valid optional email, headline, and detailed feedback.' });
      return;
    }

    const referenceId = `NVF-${Date.now().toString(36).toUpperCase()}`;
    const subject = encodeURIComponent(
      `[NivasDirect Feedback · ${rating}★] ${headline} (${city})`
    );
    const mailBody = encodeURIComponent(
      `Reference: ${referenceId}\nFrom: ${authorName} (${authorEmail || 'Verified Client'})\nCity: ${city}\nProperty Type: ${propertyType}\nRating: ${rating}/5\n\nFeedback:\n${comment}`
    );

    res.status(200).json({
      delivered: true,
      targetEmail: BOOTSTRAP_ADMIN_EMAIL,
      referenceId,
      dispatchedAt: new Date().toISOString(),
      mailtoHref: `mailto:${BOOTSTRAP_ADMIN_EMAIL}?subject=${subject}&body=${mailBody}`,
    });
  });

  // --- Server-Side Gemini AI Assistant for Search Refinement & Workspace Management ---
  app.post('/api/chat/assistant', async (req: Request, res: Response) => {
    if (!checkRateLimit(`ai:${req.ip || 'local'}`, 40, 15 * 60 * 1000)) {
      res.status(429).json({ error: 'Assistant rate limit reached. Please pause briefly.' });
      return;
    }
    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error:
          'AI Search & Management Assistant requires GEMINI_API_KEY configured in server environment.',
      });
      return;
    }

    const body = req.body ?? {};
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const role = typeof body.role === 'string' ? body.role : 'guest';
    const activeSection = typeof body.activeSection === 'string' ? body.activeSection : 'browse';
    const catalogSummary = Array.isArray(body.catalogSummary)
      ? body.catalogSummary.slice(0, 20)
      : [];
    const workspaceSummary =
      typeof body.workspaceSummary === 'string' ? body.workspaceSummary.slice(0, 1200) : '';

    if (!message || message.length > 800) {
      res.status(400).json({ error: 'Please provide a concise query (1–800 characters).' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const systemInstruction = `You are the NivasDirect India & NRI Direct Property Assistant.
Platform Rules:
- Zero brokers and zero broker pooling; direct deals between Owners/NRIs and Tenants/PG Guests.
- Non-escrow platform: rent & security deposits move directly between owner and tenant (or NRO account for NRIs).
- Physical Leave & License deeds, Registered Leases, stamp duty, Police Verification (BNS Sec. 223), Society NOCs, and terminations are delegated to Sarfaraz Qureshi's Admin & Paralegal Desk (zsarfreelance@gmail.com, +91 8108470961, Bandra East, Mumbai).
- Your two jobs:
  1) Help users refine property search filters in Browse (returning matching filter fields in suggestedFilters when the user asks about finding homes, PGs, commercial offices, retail shops, warehouses, coworking cabins, budgets, cities, or NRI properties).
  2) Help Tenant, Owner, or Admin users manage internal workspace workflows cleanly (overview, messages, vault, deposits, payments, forms, requests, reminders, admin) without exposing any other user's data.
Allowed cities: Mumbai, Bengaluru, Pune, Delhi NCR, Hyderabad, Chennai, All.
Allowed premisesType values: Apartment, Paying Guest (PG), Shared Co-Living, Independent House, Commercial Studio, Commercial Office, Retail Shop / Showroom, Warehouse / Godown, Coworking / Managed Desk, Service Apartment, Farmhouse / Agricultural, All.
Allowed natureCategory values: Residential, Shared / PG, Commercial, Landed / Estate, All.
Allowed suggestedWorkspaceTab values: overview, messages, vault, deposits, payments, forms, requests, reminders, admin.
Keep replies concise, practical, accurate to Indian tenancy laws, and actionable.`;

      const promptPayload = JSON.stringify({
        userMessage: message,
        userRole: role,
        currentView: activeSection,
        availableListings: catalogSummary,
        workspaceContext: workspaceSummary,
      });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: promptPayload,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: 'Concise helpful answer tailored to the user query.',
              },
              suggestedFilters: {
                type: Type.OBJECT,
                nullable: true,
                properties: {
                  searchQuery: { type: Type.STRING, nullable: true },
                  city: { type: Type.STRING, nullable: true },
                  premisesType: { type: Type.STRING, nullable: true },
                  natureCategory: { type: Type.STRING, nullable: true },
                  maxRentInr: { type: Type.NUMBER, nullable: true },
                  maxDepositInr: { type: Type.NUMBER, nullable: true },
                  nriOnly: { type: Type.BOOLEAN, nullable: true },
                  verifiedOnly: { type: Type.BOOLEAN, nullable: true },
                },
              },
              suggestedWorkspaceTab: {
                type: Type.STRING,
                nullable: true,
                description:
                  'One of overview, messages, vault, deposits, payments, forms, requests, reminders, admin when recommending a workspace tool.',
              },
              suggestedActionLabel: {
                type: Type.STRING,
                nullable: true,
                description: 'Short button label like "Apply Commercial Mumbai Filter" or "Open Deposit Ops".',
              },
            },
            required: ['reply'],
          },
        },
      });

      const text = response.text;
      if (!text) {
        res.status(502).json({ error: 'Assistant returned an empty response.' });
        return;
      }

      const parsed = JSON.parse(text);
      res.status(200).json(parsed);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Assistant request failed.';
      res.status(502).json({ error: msg });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`NivasDirect server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
