import { getAppContext } from '../../src/lib/context.mjs';
import { joinMeetingRoute, listAuthorizedMeetingsRoute } from '../../src/modules/meetings/routes.mjs';
import { listResourcesRoute, openResourceRoute } from '../../src/modules/resources/routes.mjs';

export default async (request) => {
  const context = getAppContext();
  const path = new URL(request.url).pathname;
  if (path === '/api/members/meetings') return listAuthorizedMeetingsRoute(context, request);
  if (path.startsWith('/api/members/meetings/') && request.method === 'POST') return joinMeetingRoute(context, request);
  if (path === '/api/members/resources') return listResourcesRoute(context, request);
  if (path === '/api/members/resources/open') return openResourceRoute(context, request);
  return new Response('Not found', { status: 404 });
};
