const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegistration(input) {
  if (!input || typeof input !== 'object') throw new Error('Invalid request body');
  const name = String(input.name ?? '').trim();
  const email = String(input.email ?? '').trim().toLowerCase();
  const password = String(input.password ?? '');
  if (name.length < 2 || name.length > 100) throw new Error('Name must be 2-100 characters');
  if (!EMAIL.test(email) || email.length > 254) throw new Error('Invalid email address');
  return { name, email, password };
}
