# YT Business Studio

Landing page for a YouTube business strategy service, with an incremental membership platform foundation.

## Local preview

The existing landing remains a static HTML page:

```powershell
start index.html
```

The membership backend is being implemented as Netlify Functions with TypeScript-compatible modern JavaScript modules. Install dependencies and run tests:

```powershell
npm install
npm test
```

## Membership platform

The approved plan is documented in `odd/tasks/member-platform.md`. It covers email/password authentication with one active session per user, Stripe monthly/annual subscriptions, Turso projections, authorized external Zoom meetings, protected resource links, member dashboard, and admin management.

Configure server-only secrets through Netlify environment variables; never place them in `index.html`.

### Local and hosted configuration

Set `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `SESSION_SECRET`, `APP_URL`, Stripe test-mode secrets, and Zoom Server-to-Server OAuth credentials in Netlify. Seed `membership_plans` with the Stripe Product and Price IDs for USD 65.99 monthly and USD 659.90 annual plans. Run `npm run migrate` against a local file database or Turso before bootstrapping.

Member pages are available at `/members/dashboard`, `/members/sessions`, `/members/resources`, `/members/billing`, and `/members/account`. The remaining admin views and live Stripe/Zoom integration tests are tracked in the feature document.

### Production-readiness checklist

1. In Turso, create the production database and token, then run `npm run migrate` with `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
2. In Stripe **test mode**, create the approved products/prices and configure a webhook for `https://<domain>/api/billing/webhook`. Subscribe it to the events listed in `odd/tasks/member-platform.md`; set `STRIPE_WEBHOOK_SECRET` from that endpoint.
3. In Zoom, create a Server-to-Server OAuth application with meeting read/write scopes, activate it at account level, and assign `ZOOM_HOST_EMAIL` to a licensed host. Store its account ID, client ID, and client secret only in Netlify environment variables.
4. Set all required environment variables in Netlify, deploy the site, and run `npm run verify:services -- --live` from a secure environment. It verifies remote credentials without creating a payment or meeting.
5. Exercise Stripe's delivery path with `stripe listen --forward-to https://<domain>/api/billing/webhook`, then complete a Stripe test Checkout. Confirm the webhook is recorded as `processed` in the admin panel before granting production access.
