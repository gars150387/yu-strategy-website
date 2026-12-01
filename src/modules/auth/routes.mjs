import { validateRegistration } from '../../lib/validation.mjs';
import { errorResponse, jsonResponse } from '../../lib/http.mjs';
import { requireSameOrigin } from '../../lib/env.mjs';

export async function registerRoute({ request, auth, limiter = null, appUrl }) {
  if (request.method !== 'POST') return errorResponse('Method not allowed', 405);
  try {
    requireSameOrigin(request, appUrl);
    limiter?.check(request.headers.get('x-forwarded-for') ?? 'unknown');
    const input = validateRegistration(await request.json());
    const user = await auth.register(input);
    return jsonResponse({ ok: true, user });
  } catch (error) {
    return errorResponse(error.message, error.message.includes('Too many attempts') ? 429 : 400);
  }
}

export async function loginRoute({ request, auth, sessions, limiter = null, appUrl }) {
  if (request.method !== 'POST') return errorResponse('Method not allowed', 405);
  try {
    requireSameOrigin(request, appUrl);
    limiter?.check(request.headers.get('x-forwarded-for') ?? 'unknown');
    const { user, session } = await auth.login(await request.json(), {
      ipAddress: request.headers.get('x-forwarded-for')?.split(',')[0] ?? null,
      userAgent: request.headers.get('user-agent') ?? null
    });
    const response = jsonResponse({ ok: true, user, sessionExpiresAt: session.expiresAt }, { headers: { 'set-cookie': sessions.cookie(session.token) } });
    return response;
  } catch (error) {
    return errorResponse(error.message, error.message.includes('Too many attempts') ? 429 : 400);
  }
}

export async function logoutRoute({ request, auth, sessions, appUrl }) {
  if (request.method !== 'POST') return errorResponse('Method not allowed', 405);
  try {
    requireSameOrigin(request, appUrl);
    await auth.logout(sessions.readCookie(request.headers.get('cookie')));
    return jsonResponse({ ok: true }, { headers: { 'set-cookie': sessions.clearCookie() } });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

export async function sessionRoute({ request, auth, sessions }) {
  const user = await auth.requireUser(sessions.readCookie(request.headers.get('cookie')));
  if (!user) return errorResponse('Authentication required', 401);
  return jsonResponse({ ok: true, user });
}
