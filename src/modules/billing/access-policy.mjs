const ALLOWED_STATUS = new Set(['active', 'trialing', 'past_due']);

export function subscriptionGrantsAccess(subscription, nowIso) {
  if (!subscription || !ALLOWED_STATUS.has(subscription.status)) return false;
  if (subscription.current_period_end && Date.parse(subscription.current_period_end) <= Date.parse(nowIso)) return false;
  return true;
}
