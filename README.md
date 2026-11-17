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
