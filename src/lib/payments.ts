import { createBtcInvoice, verifyBtcPayWebhookSignature, type BtcInvoice } from './bitcoin';
import type { CurrencyCode, MarketRegion } from './commerce';

export { createBtcInvoice, verifyBtcPayWebhookSignature, type BtcInvoice };

export type PaymentGateway = 'wompi' | 'stripe' | 'paypal' | 'btc';

export interface PaymentGatewayConfig {
  wompiPublicKey?: string;
  wompiIntegritySecret?: string;
  stripePublicKey?: string;
  paypalClientId?: string;
  btcpayUrl?: string;
  btcAddress?: string;
  returnBaseUrl?: string;
}

export interface PaymentIntentInput {
  reference: string;
  amount: number;
  region: MarketRegion;
  currency?: CurrencyCode;
  customerEmail: string;
  preferredGateway?: PaymentGateway;
  btcUsdRate?: number;
  btcRateSource?: 'live' | 'fallback';
}

export interface PaymentIntentPayload {
  gateway: PaymentGateway;
  mode: 'live' | 'sandbox';
  reference: string;
  currency: CurrencyCode;
  amountInCents: number;
  checkoutUrl: string;
  integritySignature?: string;
  btcInvoice?: BtcInvoice;
}

export function resolvePaymentGateway(
  region: MarketRegion,
  preferred?: PaymentGateway
): PaymentGateway {
  if (preferred === 'btc') return 'btc';
  if (region === 'CO') return 'wompi';
  if (preferred === 'paypal') return 'paypal';
  return 'stripe';
}

export function toAmountInCents(amount: number): number {
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  return Math.round(amount * 100);
}

export async function sha256Hex(message: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  const bytes = new Uint8Array(digest);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function buildWompiIntegritySignature(
  reference: string,
  amountInCents: number,
  currency: 'COP',
  integritySecret: string
): Promise<string> {
  const raw = `${reference}${amountInCents}${currency}${integritySecret}`;
  return sha256Hex(raw);
}

export async function verifyWompiWebhookSignature(
  propertiesValues: string[],
  timestamp: string,
  eventsSecret: string,
  providedChecksum: string
): Promise<boolean> {
  if (!eventsSecret || !providedChecksum) return false;
  const concatenated = `${propertiesValues.join('')}${timestamp}${eventsSecret}`;
  const expected = await sha256Hex(concatenated);
  return expected.toLowerCase() === providedChecksum.trim().toLowerCase();
}

export async function createPaymentIntent(
  input: PaymentIntentInput,
  config: PaymentGatewayConfig = {}
): Promise<PaymentIntentPayload> {
  const gateway = resolvePaymentGateway(input.region, input.preferredGateway);
  const currency: CurrencyCode = input.currency ?? (input.region === 'CO' ? 'COP' : 'USD');
  const amountInCents = currency === 'BTC' ? Math.round(input.amount * 100_000_000) : toAmountInCents(input.amount);
  const baseUrl = (config.returnBaseUrl || 'https://e-commerce-gabriel.vercel.app').replace(/\/$/, '');

  if (gateway === 'btc') {
    const btcInvoice = createBtcInvoice({
      reference: input.reference,
      amount: input.amount,
      currency,
      btcUsdRate: input.btcUsdRate,
      rateSource: input.btcRateSource,
      btcpayUrl: config.btcpayUrl,
      btcAddress: config.btcAddress,
      returnBaseUrl: baseUrl
    });
    return {
      gateway: 'btc',
      mode: btcInvoice.mode,
      reference: input.reference,
      currency: 'BTC',
      amountInCents: btcInvoice.amountSats,
      checkoutUrl: btcInvoice.checkoutUrl,
      btcInvoice
    };
  }

  if (gateway === 'wompi') {
    const hasKeys = Boolean(config.wompiPublicKey && config.wompiIntegritySecret);
    const integritySignature = config.wompiIntegritySecret
      ? await buildWompiIntegritySignature(input.reference, amountInCents, 'COP', config.wompiIntegritySecret)
      : undefined;

    const params = new URLSearchParams({
      'public-key': config.wompiPublicKey || 'pub_test_sandbox',
      currency: 'COP',
      'amount-in-cents': String(amountInCents),
      reference: input.reference,
      'redirect-url': `${baseUrl}/checkout?status=wompi_return&ref=${encodeURIComponent(input.reference)}`
    });
    if (integritySignature) {
      params.set('signature:integrity', integritySignature);
    }

    return {
      gateway: 'wompi',
      mode: hasKeys ? 'live' : 'sandbox',
      reference: input.reference,
      currency: 'COP',
      amountInCents,
      checkoutUrl: hasKeys
        ? `https://checkout.wompi.co/p/?${params.toString()}`
        : `${baseUrl}/checkout?status=sandbox&gateway=wompi&ref=${encodeURIComponent(input.reference)}`,
      integritySignature
    };
  }

  if (gateway === 'paypal') {
    const hasKeys = Boolean(config.paypalClientId);
    return {
      gateway: 'paypal',
      mode: hasKeys ? 'live' : 'sandbox',
      reference: input.reference,
      currency: currency === 'EUR' ? 'EUR' : 'USD',
      amountInCents,
      checkoutUrl: `${baseUrl}/checkout?status=${hasKeys ? 'paypal_ready' : 'sandbox'}&gateway=paypal&ref=${encodeURIComponent(input.reference)}`
    };
  }

  const hasStripeKey = Boolean(config.stripePublicKey);
  return {
    gateway: 'stripe',
    mode: hasStripeKey ? 'live' : 'sandbox',
    reference: input.reference,
    currency: currency === 'EUR' ? 'EUR' : 'USD',
    amountInCents,
    checkoutUrl: `${baseUrl}/checkout?status=${hasStripeKey ? 'stripe_ready' : 'sandbox'}&gateway=stripe&ref=${encodeURIComponent(input.reference)}`
  };
}
