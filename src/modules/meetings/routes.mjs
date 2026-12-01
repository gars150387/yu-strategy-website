import { errorResponse, jsonResponse } from '../../lib/http.mjs';
import { requireAdminRoute, requireUserRoute } from '../../lib/authorize.mjs';
import { requireSameOrigin } from '../../lib/env.mjs';

export async function createMeetingRoute(context, request) {
  const admin = await requireAdminRoute(context, request);
  if (admin.error) return admin.error;
  try {
    return jsonResponse({ ok: true, meeting: await context.meetings.createMeeting(admin.user.id, await request.json()) });
  } catch (error) {
    return errorResponse(error.message, 400);
  }
}

export async function joinMeetingRoute(context, request) {
  const auth = await requireUserRoute(context, request);
  if (auth.error) return auth.error;
  try {
    requireSameOrigin(request, context.appUrl);
    const meetingId = String(new URL(request.url).pathname.split('/').pop());
    return jsonResponse({ ok: true, ...(await context.meetings.joinMeeting(meetingId, auth.user, (userId) => context.billing.hasAccess(userId))) });
  } catch (error) {
    return errorResponse(error.message, error.message.includes('denied') ? 403 : 400);
  }
}

export async function listAuthorizedMeetingsRoute(context, request) {
  const auth = await requireUserRoute(context, request);
  if (auth.error) return auth.error;
  const rows = await context.db.execute({ sql: `SELECT m.* FROM zoom_meetings m WHERE m.meeting_status = 'scheduled' AND (EXISTS (SELECT 1 FROM meeting_access a WHERE a.meeting_id = m.id AND a.user_id = ?) OR EXISTS (SELECT 1 FROM meeting_access a JOIN subscriptions s ON s.plan_id = a.plan_id WHERE a.meeting_id = m.id AND s.user_id = ? AND s.status IN ('active','trialing','past_due'))) ORDER BY m.start_time`, args: [auth.user.id, auth.user.id] });
  return jsonResponse({ ok: true, meetings: rows.rows ?? [] });
}
