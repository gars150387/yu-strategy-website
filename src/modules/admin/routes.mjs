import { errorResponse, jsonResponse } from '../../lib/http.mjs';
import { requireAdminRoute } from '../../lib/authorize.mjs';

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
    return jsonResponse({ ok: true, ...(await context.admin.createPlan(admin.user.id, await request.json())) });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

export async function revokeSessionsRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  const body = await request.json();
  await context.admin.revokeSessions(String(body.userId ?? ''));
  return jsonResponse({ ok: true });
}
