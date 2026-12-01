export function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export function requiredUrl(name) {
  const value = requiredEnv(name);
  try {
    return new URL(value);
  } catch {
    throw new Error(`Environment variable ${name} must be a valid URL`);
  }
}

export function requireSameOrigin(request, appUrl) {
  const origin = request.headers.get('origin');
  if (!origin || origin !== new URL(appUrl).origin) throw new Error('Invalid request origin');
}
