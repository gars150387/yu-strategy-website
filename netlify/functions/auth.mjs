import { getAppContext } from '../../src/lib/context.mjs';
import { registerRoute, loginRoute, logoutRoute, sessionRoute } from '../../src/modules/auth/routes.mjs';

export default async (request) => {
  const context = getAppContext();
  const path = new URL(request.url).pathname;
  if (path === '/api/auth/register') return registerRoute({ request, ...context });
  if (path === '/api/auth/login') return loginRoute({ request, ...context });
  if (path === '/api/auth/logout') return logoutRoute({ request, ...context });
  if (path === '/api/auth/session') return sessionRoute({ request, ...context });
  return new Response('Not found', { status: 404 });
};
