import { CURRENCY_RATES, type CurrencyCode } from './commerce';

export const SATS_PER_BTC = 100_000_000;
export const BTC_INVOICE_TTL_MS = 15 * 60 * 1000;
// Explicitly marked testnet/sandbox address — never send real mainnet funds here.
export const SANDBOX_BTC_TESTNET_ADDRESS = 'tb1qorigentolimasandbox000000000000000000000';

export type BtcNetworkMode = 'lightning' | 'onchain';

export interface BtcQuote {
  amountBtc: number;
  amountSats: number;
  usdEquivalent: number;
  btcUsdRate: number;
}

export interface BtcInvoice {
  reference: string;
  mode: 'live' | 'sandbox';
  status: 'pending' | 'settled' | 'expired';
  btcUsdRate: number;
  rateSource: 'live' | 'fallback';
  amountBtc: number;
  amountSats: number;
  usdEquivalent: number;
  address: string;
  lightningInvoice: string;
  bip21Uri: string;
  checkoutUrl: string;
  createdAt: string;
  expiresAt: string;
}

export interface BtcPayGreenfieldPayload {
  amount: string;
  currency: 'USD' | 'EUR' | 'COP';
  metadata: {
    orderId: string;
    buyerEmail: string;
    itemDesc: string;
  };
  checkout: {
    speedPolicy: 'HighSpeed' | 'MediumSpeed' | 'LowSpeed';
    expirationMinutes: number;
    redirectURL: string;
    paymentMethods: string[];
  };
}

export function fiatToBtcQuote(
  amount: number,
  currency: CurrencyCode,
  btcUsdRate: number
): BtcQuote {
  const safeRate = Number.isFinite(btcUsdRate) && btcUsdRate > 0 ? btcUsdRate : 95000;
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;

  if (currency === 'BTC') {
    const amountSats = Math.round(safeAmount * SATS_PER_BTC);
    const amountBtc = Number((amountSats / SATS_PER_BTC).toFixed(8));
    return {
      amountBtc,
      amountSats,
      usdEquivalent: Number((amountBtc * safeRate).toFixed(2)),
      btcUsdRate: safeRate
    };
  }

  let usdEquivalent = safeAmount;
  if (currency === 'COP') {
    usdEquivalent = safeAmount / CURRENCY_RATES.COP_PER_USD;
  } else if (currency === 'EUR') {
    usdEquivalent = safeAmount / CURRENCY_RATES.USD_TO_EUR;
  }

  const rawBtc = usdEquivalent / safeRate;
  const amountSats = Math.max(safeAmount > 0 ? 1 : 0, Math.round(rawBtc * SATS_PER_BTC));
  const amountBtc = Number((amountSats / SATS_PER_BTC).toFixed(8));

  return {
    amountBtc,
    amountSats,
    usdEquivalent: Number(usdEquivalent.toFixed(2)),
    btcUsdRate: safeRate
  };
}

export function formatSats(sats: number): string {
  if (!Number.isFinite(sats) || sats <= 0) return '0 sats';
  return `${Math.round(sats).toLocaleString('en-US')} sats`;
}

export function buildBip21Uri(params: {
  address: string;
  amountBtc: number;
  label?: string;
  message?: string;
  lightning?: string;
}): string {
  const search = new URLSearchParams();
  if (Number.isFinite(params.amountBtc) && params.amountBtc > 0) {
    search.set('amount', params.amountBtc.toFixed(8));
  }
  if (params.label) search.set('label', params.label);
  if (params.message) search.set('message', params.message);
  if (params.lightning) search.set('lightning', params.lightning);
  const query = search.toString();
  return query ? `bitcoin:${params.address}?${query}` : `bitcoin:${params.address}`;
}

export function buildBtcPayGreenfieldPayload(params: {
  reference: string;
  amount: number;
  currency: CurrencyCode;
  customerEmail: string;
  redirectUrl: string;
  btcUsdRate?: number;
}): BtcPayGreenfieldPayload {
  const apiCurrency: 'USD' | 'EUR' | 'COP' =
    params.currency === 'EUR' ? 'EUR' : params.currency === 'COP' ? 'COP' : 'USD';
  const resolvedAmount =
    params.currency === 'BTC'
      ? Number((params.amount * (params.btcUsdRate ?? 95000)).toFixed(2))
      : params.amount;

  return {
    amount: resolvedAmount.toFixed(2),
    currency: apiCurrency,
    metadata: {
      orderId: params.reference,
      buyerEmail: params.customerEmail,
      itemDesc: `Origen Tolima · Orden ${params.reference}`
    },
    checkout: {
      speedPolicy: 'HighSpeed',
      expirationMinutes: 15,
      redirectURL: params.redirectUrl,
      paymentMethods: ['BTC-LightningNetwork', 'BTC-CHAIN']
    }
  };
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyBtcPayWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string
): Promise<boolean> {
  if (!rawBody || !signatureHeader || !webhookSecret) return false;
  const trimmed = signatureHeader.trim();
  const provided = trimmed.toLowerCase().startsWith('sha256=')
    ? trimmed.slice(7).trim().toLowerCase()
    : trimmed.toLowerCase();

  if (!/^[a-f0-9]{64}$/.test(provided)) return false;

  const encoder = new TextEncoder();
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(rawBody));
  const expected = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  return constantTimeEqualHex(expected, provided);
}

export function createBtcInvoice(
  params: {
    reference: string;
    amount: number;
    currency: CurrencyCode;
    btcUsdRate?: number;
    rateSource?: 'live' | 'fallback';
    btcpayUrl?: string;
    btcAddress?: string;
    returnBaseUrl?: string;
  },
  now = new Date()
): BtcInvoice {
  const quote = fiatToBtcQuote(params.amount, params.currency, params.btcUsdRate ?? 95000);
  const isLive = Boolean(params.btcpayUrl);
  const address = isLive && params.btcAddress ? params.btcAddress : SANDBOX_BTC_TESTNET_ADDRESS;
  const safeRef = params.reference.toLowerCase().replace(/[^a-z0-9]/g, '');
  // Demo BOLT11-style testnet invoice string for sandbox preview (not payable on mainnet).
  const lightningInvoice = isLive
    ? `lnbc${quote.amountSats}p1sandbox${safeRef}`
    : `lntb${quote.amountSats}p1origentolimasandbox${safeRef}`;
  const bip21Uri = buildBip21Uri({
    address,
    amountBtc: quote.amountBtc,
    label: 'Origen Tolima',
    message: `Orden ${params.reference}`,
    lightning: lightningInvoice
  });
  const baseUrl = (params.returnBaseUrl || 'https://e-commerce-gabriel.vercel.app').replace(/\/$/, '');
  const checkoutUrl = isLive && params.btcpayUrl
    ? `${params.btcpayUrl}?orderId=${encodeURIComponent(params.reference)}`
    : `${baseUrl}/checkout?status=sandbox&gateway=btc&ref=${encodeURIComponent(params.reference)}`;

  return {
    reference: params.reference,
    mode: isLive ? 'live' : 'sandbox',
    status: 'pending',
    btcUsdRate: quote.btcUsdRate,
    rateSource: params.rateSource ?? 'fallback',
    amountBtc: quote.amountBtc,
    amountSats: quote.amountSats,
    usdEquivalent: quote.usdEquivalent,
    address,
    lightningInvoice,
    bip21Uri,
    checkoutUrl,
    createdAt: now.toISOString(),
    expiresAt: new Date(now.getTime() + BTC_INVOICE_TTL_MS).toISOString()
  };
}

export async function fetchLiveBtcUsdRate(
  fallbackUsd = 95000,
  timeoutMs = 4000
): Promise<{ rate: number; source: 'live' | 'fallback' }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('https://api.coinbase.com/v2/prices/BTC-USD/spot', {
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) return { rate: fallbackUsd, source: 'fallback' };
    const json = (await res.json()) as { data?: { amount?: string } };
    const parsed = Number(json?.data?.amount);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return { rate: fallbackUsd, source: 'fallback' };
    }
    return { rate: parsed, source: 'live' };
  } catch {
    return { rate: fallbackUsd, source: 'fallback' };
  } finally {
    clearTimeout(timer);
  }
}
