import { errorResponse, jsonResponse } from '../../lib/http.mjs';
import { requireAdminRoute } from '../../lib/authorize.mjs';
import { requireSameOrigin } from '../../lib/env.mjs';

function requireMutationOrigin(context, request) {
  requireSameOrigin(request, context.appUrl);
}

export async function membersRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  return jsonResponse({ ok: true, users: await context.admin.listMembers() });
}

export async function plansRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  return jsonResponse({ ok: true, plans: await context.admin.listPlans() });
}

export async function createPlanRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  try {
    requireMutationOrigin(context, request);
    return jsonResponse({ ok: true, ...(await context.admin.createPlan(admin.user.id, await request.json())) });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

export async function revokeSessionsRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  try {
    requireMutationOrigin(context, request);
    const body = await request.json();
    await context.admin.revokeSessions(admin.user.id, String(body.userId ?? ''));
    return jsonResponse({ ok: true });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

async function adminDataRoute(context, request, action) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  return jsonResponse({ ok: true, [action]: await context.admin[`list${action[0].toUpperCase()}${action.slice(1)}`]() });
}

export const meetingsRoute = (context, request) => adminDataRoute(context, request, 'meetings');
export const resourcesRoute = (context, request) => adminDataRoute(context, request, 'resources');
export const billingEventsRoute = (context, request) => adminDataRoute(context, request, 'billingEvents');
export const auditEventsRoute = (context, request) => adminDataRoute(context, request, 'auditEvents');

export async function createMeetingRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  try {
    requireMutationOrigin(context, request);
    return jsonResponse({ ok: true, meeting: await context.admin.createMeeting(admin.user.id, await request.json()) });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

export async function grantMeetingRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  try {
    requireMutationOrigin(context, request);
    await context.admin.grantMeeting(admin.user.id, new URL(request.url).searchParams.get('meetingId'), await request.json());
    return jsonResponse({ ok: true });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

export async function createResourceRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  try {
    requireMutationOrigin(context, request);
    return jsonResponse({ ok: true, ...(await context.admin.createResource(admin.user.id, await request.json())) });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}
