import { describe, expect, it } from 'vitest';
import {
  buildWompiIntegritySignature,
  createPaymentIntent,
  resolvePaymentGateway,
  verifyWompiWebhookSignature
} from '../src/lib/payments';

describe('payments adapter', () => {
  it('routes Colombia to Wompi and international to Stripe or PayPal', () => {
    expect(resolvePaymentGateway('CO', 'stripe')).toBe('wompi');
    expect(resolvePaymentGateway('INTL')).toBe('stripe');
    expect(resolvePaymentGateway('INTL', 'paypal')).toBe('paypal');
  });

  it('creates sandbox payment intent when keys are omitted and live Wompi URL when configured', async () => {
    const sandboxIntent = await createPaymentIntent({
      reference: 'OT-20261221-1234',
      amount: 140000,
      region: 'CO',
      customerEmail: 'cliente@ejemplo.co'
    });
    expect(sandboxIntent.mode).toBe('sandbox');
    expect(sandboxIntent.gateway).toBe('wompi');
    expect(sandboxIntent.amountInCents).toBe(14000000);
    expect(sandboxIntent.checkoutUrl).toContain('status=sandbox');

    const liveIntent = await createPaymentIntent(
      {
        reference: 'OT-20261221-1234',
        amount: 140000,
        region: 'CO',
        customerEmail: 'cliente@ejemplo.co'
      },
      {
        wompiPublicKey: 'pub_prod_123',
        wompiIntegritySecret: 'prod_integrity_secret'
      }
    );
    expect(liveIntent.mode).toBe('live');
    expect(liveIntent.checkoutUrl).toContain('https://checkout.wompi.co/p/');
    expect(liveIntent.integritySignature).toHaveLength(64);
  });

  it('computes and verifies Wompi SHA-256 signatures consistently', async () => {
    const sig = await buildWompiIntegritySignature('OT-1', 5000000, 'COP', 'sec_test');
    expect(sig).toMatch(/^[a-f0-9]{64}$/);

    const checksum = await buildWompiIntegritySignature('tx_123', 5000000, 'COP', 'evt_secret');
    // verifyWompiWebhookSignature concatenates propertiesValues + timestamp + eventsSecret
    expect(
      await verifyWompiWebhookSignature(['tx_123', '5000000', 'COP'], '', 'evt_secret', checksum)
    ).toBe(true);
    expect(
      await verifyWompiWebhookSignature(['tx_123', '5000000', 'COP'], '', 'evt_secret', 'bad_hash')
    ).toBe(false);
  });
});
