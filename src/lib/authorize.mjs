import { errorResponse } from './http.mjs';

export async function requireUserRoute(context, request) {
  const user = await context.auth.requireUser(context.sessions.readCookie(request.headers.get('cookie')));
  return user ? { user } : { error: errorResponse('Authentication required', 401) };
}

export async function requireAdminRoute(context, request) {
  const result = await requireUserRoute(context, request);
  if (result.error) return result;
  if (result.user.role !== 'admin') return { error: errorResponse('Forbidden', 403) };
  return result;
}
