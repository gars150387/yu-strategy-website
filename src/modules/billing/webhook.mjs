import { newId } from '../../lib/id.mjs';
import { isoNow } from '../../lib/time.mjs';

const HANDLED = new Set([
  'checkout.session.completed',
  'customer.subscription.created',
  'customer.subscription.updated',
  'customer.subscription.deleted',
  'invoice.paid',
  'invoice.payment_failed'
]);

export async function processStripeEvent({ db, event, billing }) {
  if (!event?.id || !event?.type) throw new Error('Invalid Stripe event');
  if (!HANDLED.has(event.type)) return { ignored: true };
  const existing = await db.execute({ sql: 'SELECT id FROM stripe_webhook_events WHERE stripe_event_id = ?', args: [event.id] });
  if (existing.rows?.length) return { duplicate: true };
  const timestamp = isoNow();
  await db.execute({ sql: 'INSERT INTO stripe_webhook_events (id,stripe_event_id,event_type,processing_status,created_at) VALUES (?,?,?,?,?)', args: [newId(), event.id, event.type, 'received', timestamp] });
  try {
    const object = event.data?.object;
    if (object?.object === 'subscription') await billing.syncSubscription(object);
    if (object?.object === 'checkout.session' && event.type === 'checkout.session.completed') {
      const subscriptionId = object.subscription;
      if (subscriptionId && billing.stripe?.subscriptions) {
        const subscription = await billing.stripe.subscriptions.retrieve(subscriptionId);
        await billing.syncSubscription(subscription);
      }
    }
    if (object?.object === 'invoice' && (event.type === 'invoice.paid' || event.type === 'invoice.payment_failed')) {
      const subscriptionId = object.subscription;
      if (subscriptionId && billing.stripe?.subscriptions) {
        const subscription = await billing.stripe.subscriptions.retrieve(subscriptionId);
        await billing.syncSubscription(subscription);
      }
    }
    await db.execute({ sql: 'UPDATE stripe_webhook_events SET processing_status = ?, processed_at = ? WHERE stripe_event_id = ?', args: ['processed', isoNow(), event.id] });
    return { processed: true };
  } catch (error) {
    await db.execute({ sql: 'UPDATE stripe_webhook_events SET processing_status = ? WHERE stripe_event_id = ?', args: ['failed', event.id] });
    throw error;
  }
}
