import { getAppContext } from '../../src/lib/context.mjs';
import { auditEventsRoute, billingEventsRoute, createMeetingRoute, createPlanRoute, createResourceRoute, grantMeetingRoute, meetingsRoute, membersRoute, plansRoute, resourcesRoute, revokeSessionsRoute } from '../../src/modules/admin/routes.mjs';

export default async (request) => {
  const context = getAppContext();
  const path = new URL(request.url).pathname;
  if (path === '/api/admin/members') return membersRoute(context, request);
  if (path === '/api/admin/plans' && request.method === 'GET') return plansRoute(context, request);
  if (path === '/api/admin/plans' && request.method === 'POST') return createPlanRoute(context, request);
  if (path === '/api/admin/members/revoke' && request.method === 'POST') return revokeSessionsRoute(context, request);
  if (path === '/api/admin/meetings' && request.method === 'GET') return meetingsRoute(context, request);
  if (path === '/api/admin/meetings' && request.method === 'POST') return createMeetingRoute(context, request);
  if (path === '/api/admin/meetings/grant' && request.method === 'POST') return grantMeetingRoute(context, request);
  if (path === '/api/admin/resources' && request.method === 'GET') return resourcesRoute(context, request);
  if (path === '/api/admin/resources' && request.method === 'POST') return createResourceRoute(context, request);
  if (path === '/api/admin/billing-events') return billingEventsRoute(context, request);
  if (path === '/api/admin/audit-events') return auditEventsRoute(context, request);
  return new Response('Not found', { status: 404 });
};
