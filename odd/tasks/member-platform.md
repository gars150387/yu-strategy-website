# YouTube Business Studio — member platform

Objective: add a secure member membership platform with one active app session, Stripe billing, and external authorized Zoom access.
Branch: feat/member-platform
Delivery: incremental work units; push/merge remains a human decision.
Runner: `npm test` once the Node project is initialized.

## Specs

S1. Preserve the existing public landing page and replace WhatsApp-only CTA behavior only where the existing page already contains the required contact action; do not remove its public sections.
S2. Use email and password authentication with a single active application session per user. A successful second login revokes the previous session immediately; a later request using the revoked session is rejected. The session cookie is HttpOnly, Secure in production, SameSite=Lax and is never a client-side auth source.
S3. Plans are USD: monthly `$65.99` and annual `$659.90`. No trial. A mid-month monthly signup charges the remaining fraction and anchors renewal to day 1 of the following month. Annual signup charges `$659.90` in full and renews on the signup anniversary. Cancellation keeps access until the next paid billing date/period end; access is removed only after the corresponding Stripe subscription event.
S4. Stripe is the billing source of truth. Checkout must not activate membership by redirect alone. Webhooks for `checkout.session.completed`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.paid`, and `invoice.payment_failed` are signature-verified, raw-body preserved, and idempotent by event id. Stripe must be configured in test mode first.
S5. Turso stores users, hashed session identifiers, plans, subscription projections, meetings, meeting grants, attendance, resources, and webhook events. No plaintext passwords, Zoom tokens, meeting host links, or payment data are stored. Existing project tables are not duplicated.
S6. Protected membership endpoints verify the current server-side session, the subscription projection and the meeting grant on every request. The join endpoint returns a short-lived authorized Zoom participant URL only for a valid meeting grant and membership; it never returns host credentials or a host URL. External Zoom remains the MVP; no Meeting SDK dependency is introduced.
S7. The member dashboard has responsive pages for summary, upcoming/past sessions, resources, membership/billing, and account. Dates use the user's timezone, with loading, empty and error states.
S8. The admin dashboard has protected member/plan/meeting/resource/billing views and backend role authorization; hiding UI is not authorization. Admin actions are auditable.
S9. Input validation, rate limiting, consistent error handling, CSRF/origin protection for cookie-authenticated mutations, and structured error responses are required. Public static pages remain available if backend integrations are not yet configured.
S10. Test the critical flows: registration/login, second-device login, immediate prior-session invalidation, Stripe checkout, webhook idempotency, valid activation, cancellation, membership restriction, meeting create/update, unauthorized meeting access, unauthorized admin access, and Stripe/Zoom/Turso failure recovery. Use isolated test state and never real secrets.

## Tasks

T1 — Project foundation and feature document: create Node/Netlify structure, shared utilities, README, environment template, and test runner. Status: complete — base migration, local auth/session library, npm test runner, dependencies, `.env.example`, and documentation added.
T2 — Turso migrations and auth domain: users, sessions, audit support, password hashing, session revocation, and auth tests. Status: complete — migration uses SQLite/libSQL syntax; persisted auth tests cover registration and single-session revocation; rate limiting and DB-backed migration support added.
T3 — Stripe billing domain: products/prices mapping, Checkout, Customer Portal, webhook projection, access policy, and tests. Status: complete in local domain/tests — server-side Checkout, USD 65.99/$659.90 catalog, proration anchor, portal, signed-webhook event processing, idempotency, projection, cancellation, access policy, and authenticated route tests are implemented with a fake Stripe client. Real Stripe sandbox configuration and end-to-end webhook transport remain pending in T7.
T4 — Zoom and meetings: S2S OAuth, meeting scheduling, grants, protected external join flow, and tests.
T5 — Member dashboard: static/private client routes, auth/billing/meeting resources, responsive states, and tests.
T6 — Admin dashboard: protected management views/actions, role authorization, and tests.
T7 — Integration hardening: environment/deployment docs, security review, full tests, and documentation.

## Log

L1. 2026-11-16 — User request: “Implementación de plataforma de membresías — YouTube Business Studio” including the full membership, Stripe, Zoom, Turso, authentication, dashboard, admin, API, environment, UX, testing, phasing, and acceptance requirements. The user later confirmed email/password auth; monthly USD 65.99 and annual USD 659.90; no trials; mid-month monthly prorating to day 1 of the following month; annual full payment and anniversary renewal; cancellation access through the next billing date/period end; external Zoom after authorization; protected external resource links; and a hosted Zoom license must be configured before enabling Zoom operationally.
L2. 2026-11-17 — Fase 1/T1 executed: branch `feat/member-platform` created from `main`; added `odd/tasks/member-platform.md`, `netlify.toml`, `package.json`, `package-lock.json`, `.env.example`, `src/lib/env.mjs`, `src/lib/hash.mjs`, `src/lib/password.mjs`, `src/lib/id.mjs`, `src/lib/time.mjs`, `src/lib/validation.mjs`, `src/lib/session-store.mjs`, `src/lib/http.mjs`, `src/modules/auth/*`, `src/migrations/001_initial.sql`, `scripts/migrate.mjs`, `test/auth.test.mjs`, `test/helpers/fake-db.mjs`, and updated `README.md` and `.gitignore`. Focused `npm test` passed: 5/5 tests, 0 failures. Engram mem_save was unavailable (binary-not-found); persistence remains pending.
L3. 2026-11-17 — Fase 2/T2 executed: added `src/lib/db.mjs`, `src/lib/context.mjs`, `src/lib/authorize.mjs`, `src/modules/auth/rate-limiter.mjs`, and `test/auth-db.test.mjs`; corrected the libSQL transaction API and moved the libSQL client to devDependencies. Focused `npm test` passed: 7/7 tests, 0 failures. Full Stripe/Zoom/UI phases remain pending.
L4. 2026-11-17 — Fase 3/T3 local billing domain executed: added `src/modules/billing/{service,access-policy,webhook,routes}.mjs` and billing tests; Stripe Checkout, Customer Portal, subscription projection, signature-shaped webhook processing, idempotency, and cancellation access policy are covered by a fake Stripe client. Focused `npm test` passed: 13/13 tests, 0 failures. Real sandbox Stripe setup, webhook delivery, and production configuration remain pending in T7.
