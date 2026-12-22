import { describe, expect, it } from 'vitest';
import {
  BTC_INVOICE_TTL_MS,
  SANDBOX_BTC_TESTNET_ADDRESS,
  buildBip21Uri,
  buildBtcPayGreenfieldPayload,
  createBtcInvoice,
  fiatToBtcQuote,
  formatSats,
  verifyBtcPayWebhookSignature
} from '../src/lib/bitcoin';

async function computeHmacHex(rawBody: string, secret: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await globalThis.crypto.subtle.sign('HMAC', key, enc.encode(rawBody));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

describe('bitcoin & lightning adapter', () => {
  it('converts COP, USD, EUR, and BTC amounts into accurate satoshi quotes', () => {
    const usdQuote = fiatToBtcQuote(95, 'USD', 95000);
    expect(usdQuote.amountBtc).toBe(0.001);
    expect(usdQuote.amountSats).toBe(100000);
    expect(formatSats(usdQuote.amountSats)).toBe('100,000 sats');

    const copQuote = fiatToBtcQuote(420000, 'COP', 100000);
    expect(copQuote.usdEquivalent).toBe(100);
    expect(copQuote.amountSats).toBe(100000);

    const eurQuote = fiatToBtcQuote(92, 'EUR', 100000);
    expect(eurQuote.usdEquivalent).toBe(100);
    expect(eurQuote.amountSats).toBe(100000);

    const btcQuote = fiatToBtcQuote(0.0005, 'BTC', 90000);
    expect(btcQuote.amountSats).toBe(50000);
    expect(btcQuote.usdEquivalent).toBe(45);
  });

  it('builds a valid BIP-21 URI with lightning parameter', () => {
    const uri = buildBip21Uri({
      address: SANDBOX_BTC_TESTNET_ADDRESS,
      amountBtc: 0.00025,
      label: 'Origen Tolima',
      message: 'Orden OT-1',
      lightning: 'lntb25000p1demo'
    });
    expect(uri).toContain(`bitcoin:${SANDBOX_BTC_TESTNET_ADDRESS}?`);
    expect(uri).toContain('amount=0.00025000');
    expect(uri).toContain('lightning=lntb25000p1demo');
  });

  it('creates a 15-minute locked sandbox invoice using testnet address', () => {
    const now = new Date('2026-12-22T06:00:00.000Z');
    const invoice = createBtcInvoice(
      {
        reference: 'OT-20261222-1234',
        amount: 95,
        currency: 'USD',
        btcUsdRate: 95000,
        rateSource: 'live'
      },
      now
    );

    expect(invoice.mode).toBe('sandbox');
    expect(invoice.status).toBe('pending');
    expect(invoice.address).toBe(SANDBOX_BTC_TESTNET_ADDRESS);
    expect(invoice.lightningInvoice.startsWith('lntb')).toBe(true);
    expect(new Date(invoice.expiresAt).getTime() - now.getTime()).toBe(BTC_INVOICE_TTL_MS);
  });

  it('builds a BTCPay Server Greenfield API v1 invoice payload', () => {
    const payload = buildBtcPayGreenfieldPayload({
      reference: 'OT-20261222-7777',
      amount: 55.5,
      currency: 'USD',
      customerEmail: 'buyer@example.com',
      redirectUrl: 'https://e-commerce-gabriel.vercel.app/checkout?status=btc_return'
    });
    expect(payload.amount).toBe('55.50');
    expect(payload.currency).toBe('USD');
    expect(payload.checkout.speedPolicy).toBe('HighSpeed');
    expect(payload.checkout.expirationMinutes).toBe(15);
    expect(payload.checkout.paymentMethods).toContain('BTC-LightningNetwork');
    expect(payload.metadata.orderId).toBe('OT-20261222-7777');
  });

  it('verifies BTCPay HMAC-SHA256 webhook signatures strictly', async () => {
    const body = JSON.stringify({ type: 'InvoiceSettled', invoiceId: 'inv_123' });
    const secret = 'btcpay_webhook_secret_test';
    const hexSig = await computeHmacHex(body, secret);

    expect(await verifyBtcPayWebhookSignature(body, `sha256=${hexSig}`, secret)).toBe(true);
    expect(await verifyBtcPayWebhookSignature(body, hexSig, secret)).toBe(true);
    expect(await verifyBtcPayWebhookSignature(`${body} `, `sha256=${hexSig}`, secret)).toBe(false);
    expect(await verifyBtcPayWebhookSignature(body, `sha256=${hexSig}`, 'wrong_secret')).toBe(false);
    expect(await verifyBtcPayWebhookSignature(body, 'invalid', secret)).toBe(false);
  });
});
