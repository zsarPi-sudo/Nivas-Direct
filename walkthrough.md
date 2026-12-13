# Security Summary

**Reviewed Files**: 12 (`server.ts`, `src/App.tsx`, `src/utils/platformLogic.ts`, `src/components/RegistrationModal.tsx`, `src/components/WorkspaceView.tsx`, `src/components/TopNav.tsx`, `src/components/AssistantChatWidget.tsx`, `src/components/FaqReviewsView.tsx`, `src/components/DelegationContactView.tsx`, `firestore.rules`, `firebase-blueprint.json`, `.env.example`)
**Issues Resolved**: 3

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Deal & Export Isolation | `src/App.tsx` & `src/utils/platformLogic.ts` | 436, 580 | Workspace deals, history, and DPDP data exports fell back to matching by user display name in addition to unique account ID, which could let a newly registered user with a colliding name view another member's property records. | High | Fixed | Removed display-name matching so non-admin users only see and export deals, listings, and history tied to their unique verified user ID. |
| Browser Storage PII Hygiene | `src/App.tsx` | 268 | The browser state saver serialized registered account identity details (emails, phones, and KYC references) into local storage alongside workspace preferences. | Medium | Fixed | Stripped account PII (`registeredAccounts`) from browser local storage persistence while keeping duplicate identity checks enforced in memory and on the server. |
| Server Input Validation & Brute-Force Protection | `server.ts` & `src/components/RegistrationModal.tsx` | 235, 401, 577 | The Admin staff application route did not require phone digits, credential references, or policy acceptance server-side; the feedback route lacked upper length limits; and auth/AI routes had no rate limits. | Medium | Fixed | Enforced server-side phone/credential/policy validation on Admin applications, bounded feedback input lengths, added iframe-safe security headers, and added per-IP rate limits on auth, feedback, and AI routes. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Passwords & Sessions | `server.ts` | Passwords and Admin passcodes are hashed with random 16-byte salts (`crypto.scryptSync`) and verified with constant-time comparison; session tokens use 32-byte random secrets kept only in server memory and React state (never `localStorage`). |
| Role & Admin Approval Isolation | `src/components/WorkspaceView.tsx` & `server.ts` | Workspace navigation is hidden and locked prior to sign-in. Tenant, Owner, and Admin views are strictly separated, and Admin staff registrations remain locked until approved by an existing authorized Admin. |
| Duplicate Account Prevention | `server.ts` & `src/utils/platformLogic.ts` | Both client validation and server registration routes normalize phone digits, emails, and KYC references to reject duplicate accounts sharing the same identity credentials. |
| CSV & HTML Output Safety | `src/App.tsx` & React UI | DPDP CSV exports neutralize leading spreadsheet formula characters (`=`, `+`, `-`, `@`, tab, carriage return), and all user-submitted text renders through safe React bindings with no raw HTML injection. |
| Server-Side AI Key Handling | `server.ts` & `.env.example` | The `@google/genai` client runs exclusively on the Express backend reading `GEMINI_API_KEY` from environment variables; no API keys are exposed in browser bundles or local storage. |
| Database Access Rules | `firestore.rules` | Firestore rules enforce ownership checks, admin claim checks, anti-broker flags, and bounded status transitions, validated with `@firebase/eslint-plugin-security-rules` and deployed. |
| Production Secrets Configuration | `.env.example` | **Needs Follow-Up**: Set `GEMINI_API_KEY` (and optionally `ADMIN_PASSCODE`) in production environment Secrets before publishing so the AI Search & Workspace Assistant runs live for end users. |

## PoC Verification

### 1. Display-Name Collision Isolation in Workspace & DPDP Export

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-User Data Access via Display Name Matching |
| Impact | High |
| Affected File | `src/App.tsx:436` and `src/utils/platformLogic.ts:580` |
| Test Scenario | A newly registered user (`uid-impostor`) registers with `userName: "Tenant B"` (colliding with another tenant's display name) and triggers Workspace load and DPDP JSON/CSV export. |

#### How It Was Fixed
Removed all display-name string comparisons (`ownerName` / `tenantName`) from `scopedDeals`, `scopedHistory`, and `buildUserExportPayload`, enforcing strict unique user ID (`ownerId === userId` / `tenantId === userId`) checks.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Signed-in user `uid-impostor` opens Workspace or triggers `handleExportData` | Request passes `userId: "uid-impostor"` and `userName: "Tenant B"` into `scopedDeals` (`src/App.tsx:444`) and `buildUserExportPayload` (`src/utils/platformLogic.ts:584`) |
| 2 | Filter checks strictly `d.tenantId === currentUserId` (`src/App.tsx:445`) and `d.tenantId === params.userId` (`src/utils/platformLogic.ts:586`) | `uid-tenant-b !== uid-impostor`; no name fallback exists |
| 3 | Result returned to UI and export download | **Handled Safely** — 0 deals, 0 messages, 0 vault documents, and 0 history rows returned (verified by automated test in `src/utils/platformLogic.test.ts` and headless browser inspection). |

#### Conclusion
**Fix Verified** - Display-name collisions can no longer expose another member's rental deals, messages, deposit operations, or exported DPDP records.

### 2. Incomplete Admin Staff Registration & Unbounded Auth/Feedback Inputs

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Server Input Validation & Unbounded Request Rate |
| Impact | Medium |
| Affected File | `server.ts:401` and `server.ts:577` |
| Test Scenario | Direct `POST /api/auth/admin-register` without `phone`, `credentialRef`, or `termsPrivacyRetentionAccepted`, or repeated rapid requests to `/api/auth/login` and `/api/feedback/send`. |

#### How It Was Fixed
Added explicit server-side validation requiring an 8+ digit phone number, 4+ character credential reference, and policy acceptance on `/api/auth/admin-register`, bounded field lengths on `/api/feedback/send`, and added `checkRateLimit` per-IP throttling across authentication, feedback, and AI endpoints.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Direct HTTP `POST` hits `/api/auth/admin-register` or `/api/feedback/send` | Rate limiter evaluates IP bucket (`server.ts:402` / `server.ts:578`) |
| 2 | Validation checks `normalizePhoneDigits(phone).length < 8`, `credentialRef.length < 4`, `!termsAccepted`, or length bounds (`headline > 140`, `comment > 2000`) | Malformed or missing-consent payload is rejected immediately |
| 3 | Server response | **Handled Safely** — returns HTTP `400 Bad Request` (or `429 Too Many Requests` when throttled) before creating any account or `mailto` payload. |

#### Conclusion
**Fix Verified** - Direct API callers cannot bypass client-side form checks or flood authentication and feedback endpoints.
