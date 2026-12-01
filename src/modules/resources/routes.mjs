import { errorResponse, jsonResponse } from '../../lib/http.mjs';
import { requireUserRoute } from '../../lib/authorize.mjs';

export async function listResourcesRoute(context, request) {
  const auth = await requireUserRoute(context, request);
  if (auth.error) return auth.error;
  return jsonResponse({
    ok: true,
    resources: await context.resources.listAuthorizedResources(auth.user.id, (userId) => context.billing.hasAccess(userId))
  });
}

export async function openResourceRoute(context, request) {
  const auth = await requireUserRoute(context, request);
  if (auth.error) return auth.error;
  const resourceId = new URL(request.url).searchParams.get('id');
  if (!resourceId) return errorResponse('Resource id is required');
  const resource = await context.resources.getAuthorizedResource(auth.user.id, resourceId, (userId) => context.billing.hasAccess(userId));
  return resource ? jsonResponse({ ok: true, resource }) : errorResponse('Resource access denied', 403);
}
