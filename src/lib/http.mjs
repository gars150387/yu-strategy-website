export function jsonResponse(data, init = {}) {
  return new Response(JSON.stringify(data), { headers: { 'content-type': 'application/json', ...(init.headers ?? {}) }, ...init });
}

export function errorResponse(message, status = 400) {
  return jsonResponse({ ok: false, error: message }, { status });
}
