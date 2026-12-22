import QRCode from 'qrcode';
import {
  fetchLiveBtcUsdRate,
  formatSats,
  type BtcInvoice,
  type BtcNetworkMode
} from '../lib/bitcoin';
import { generateOrderReference, validateCheckoutInput, type CheckoutInput } from '../lib/checkout';
import {
  buildOrderSummaryText,
  calculateCartSummary,
  convertFromPrices,
  formatMoney,
  type CartLine,
  type CurrencyCode,
  type MarketRegion
} from '../lib/commerce';
import { buildOrderConfirmationEmail } from '../lib/email';
import { getActiveLanguage, t, translateGrind } from '../lib/i18n';
import {
  createOrderFromCheckout,
  ORDERS_STORAGE_KEY,
  transitionOrderStatus,
  type OrderRecord
} from '../lib/orders';
import { createPaymentIntent } from '../lib/payments';

const STORAGE_KEY = 'origen_tolima_cart_v1';
const MARKET_KEY = 'origen_tolima_market_v1';
const CURRENCY_KEY = 'origen_tolima_currency_v1';

function getRegion(): MarketRegion {
  const saved = localStorage.getItem(MARKET_KEY);
  return saved === 'INTL' ? 'INTL' : 'CO';
}

function getCurrency(region: MarketRegion): CurrencyCode {
  const saved = localStorage.getItem(CURRENCY_KEY) as CurrencyCode | null;
  if (saved === 'COP' || saved === 'USD' || saved === 'EUR' || saved === 'BTC') return saved;
  return region === 'CO' ? 'COP' : 'USD';
}

function getCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as CartLine[]) : [];
  } catch {
    return [];
  }
}

let lastWhatsAppMsg = '';
let activeBtcInvoice: BtcInvoice | null = null;
let activeBtcMode: BtcNetworkMode = 'lightning';
let btcCountdownTimer: ReturnType<typeof setInterval> | null = null;
let activeBtcOrderRef = '';

function stopBtcTimer(): void {
  if (btcCountdownTimer) {
    clearInterval(btcCountdownTimer);
    btcCountdownTimer = null;
  }
}

function updateBtcCountdown(): void {
  const el = document.getElementById('btc-countdown');
  if (!el || !activeBtcInvoice) return;
  const remainingMs = new Date(activeBtcInvoice.expiresAt).getTime() - Date.now();
  if (remainingMs <= 0) {
    el.textContent = '00:00';
    stopBtcTimer();
    const badge = document.getElementById('btc-status-badge');
    if (badge && activeBtcInvoice.status === 'pending') {
      activeBtcInvoice.status = 'expired';
      badge.textContent = t(getActiveLanguage(), 'btc.statusExpired');
      badge.className = 'px-2.5 py-0.5 rounded-full bg-red-500/20 border border-red-400/40 text-red-200 font-bold';
    }
    return;
  }
  const totalSec = Math.floor(remainingMs / 1000);
  const mins = String(Math.floor(totalSec / 60)).padStart(2, '0');
  const secs = String(totalSec % 60).padStart(2, '0');
  el.textContent = `${mins}:${secs}`;
}

async function renderBtcNetworkView(mode: BtcNetworkMode): Promise<void> {
  if (!activeBtcInvoice) return;
  activeBtcMode = mode;

  const tabLn = document.getElementById('btc-tab-lightning');
  const tabOnchain = document.getElementById('btc-tab-onchain');
  const activeClass =
    'py-2 px-3 rounded-lg text-xs font-extrabold bg-[var(--color-gold-roast)] text-[var(--color-ink)] transition-colors cursor-pointer';
  const inactiveClass =
    'py-2 px-3 rounded-lg text-xs font-semibold text-[#e8d8c3] hover:text-[var(--color-surface)] transition-colors cursor-pointer';
  if (tabLn) tabLn.className = mode === 'lightning' ? activeClass : inactiveClass;
  if (tabOnchain) tabOnchain.className = mode === 'onchain' ? activeClass : inactiveClass;

  const payload =
    mode === 'lightning' ? activeBtcInvoice.lightningInvoice : activeBtcInvoice.bip21Uri;
  const walletHref =
    mode === 'lightning' ? `lightning:${activeBtcInvoice.lightningInvoice}` : activeBtcInvoice.bip21Uri;

  const strEl = document.getElementById('btc-payment-string');
  const walletEl = document.getElementById('btc-wallet-link') as HTMLAnchorElement | null;
  const qrBox = document.getElementById('btc-qr-box');

  if (strEl) strEl.textContent = payload;
  if (walletEl) walletEl.href = walletHref;
  if (qrBox) {
    try {
      const svg = await QRCode.toString(payload, {
        type: 'svg',
        margin: 1,
        width: 200,
        color: { dark: '#3b281a', light: '#fcf7ef' }
      });
      qrBox.innerHTML = svg;
    } catch {
      qrBox.textContent = 'No se pudo generar el QR.';
    }
  }
}

async function showBtcPanel(invoice: BtcInvoice, orderRef: string): Promise<void> {
  activeBtcInvoice = invoice;
  activeBtcOrderRef = orderRef;

  const panel = document.getElementById('btc-payment-panel');
  const titleEl = document.getElementById('btc-panel-title');
  const amtEl = document.getElementById('btc-amount-display');
  const satsEl = document.getElementById('btc-sats-display');
  const rateEl = document.getElementById('btc-rate-note');
  const badge = document.getElementById('btc-status-badge');
  const simBtn = document.getElementById('btc-simulate-paid-btn') as HTMLButtonElement | null;

  const lang = getActiveLanguage();
  if (titleEl) titleEl.textContent = t(lang, 'co.receiptOrder', { ref: orderRef });
  if (amtEl) amtEl.textContent = `₿${invoice.amountBtc.toFixed(8)}`;
  if (satsEl) satsEl.textContent = formatSats(invoice.amountSats);
  if (rateEl) {
    const sourceLabel = invoice.rateSource === 'live' ? t(lang, 'btc.rateLive') : t(lang, 'btc.rateFallback');
    rateEl.textContent = t(lang, 'btc.rateNote', {
      source: sourceLabel,
      rate: Math.round(invoice.btcUsdRate).toLocaleString('en-US')
    });
  }
  if (badge) {
    badge.textContent = t(lang, 'btc.statusPending');
    badge.className = 'px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold';
  }
  if (simBtn) {
    simBtn.disabled = false;
    simBtn.classList.remove('hidden');
  }

  panel?.classList.remove('hidden');
  await renderBtcNetworkView('lightning');
  stopBtcTimer();
  updateBtcCountdown();
  btcCountdownTimer = setInterval(updateBtcCountdown, 1000);
}

function syncCheckoutView(): void {
  const lang = getActiveLanguage();
  const region = getRegion();
  const currency = getCurrency(region);
  const cart = getCart();
  const summary = calculateCartSummary(cart, region, currency);

  const subtitle = document.getElementById('checkout-region-subtitle');
  const fieldsCo = document.getElementById('fields-co');
  const fieldsIntl = document.getElementById('fields-intl');
  const paymentBox = document.getElementById('payment-options');
  const itemsEl = document.getElementById('co-summary-items');
  const weightEl = document.getElementById('co-weight');
  const shippingEl = document.getElementById('co-shipping');
  const totalEl = document.getElementById('co-total');

  if (subtitle) {
    subtitle.textContent =
      region === 'CO'
        ? t(lang, 'co.subtitleCO', { currency: summary.currency })
        : t(lang, 'co.subtitleINTL', { currency: summary.currency });
  }

  fieldsCo?.classList.toggle('hidden', region !== 'CO');
  fieldsIntl?.classList.toggle('hidden', region !== 'INTL');

  if (paymentBox) {
    const btcChecked = currency === 'BTC' ? 'checked' : '';
    const defaultChecked = currency === 'BTC' ? '' : 'checked';
    const intlCur = summary.currency === 'EUR' ? 'EUR' : 'USD';
    paymentBox.innerHTML =
      region === 'CO'
        ? `<label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-amber-roast)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="wompi" ${defaultChecked} />
             <span>${t(lang, 'co.payWompi')}</span>
           </label>
           <label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="btc" ${btcChecked} />
             <span>${t(lang, 'co.payBtc')}</span>
           </label>`
        : `<label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-amber-roast)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="stripe" ${defaultChecked} />
             <span>${t(lang, 'co.payStripe', { currency: intlCur })}</span>
           </label>
           <label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="paypal" />
             <span>${t(lang, 'co.payPayPal', { currency: intlCur })}</span>
           </label>
           <label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="btc" ${btcChecked} />
             <span>${t(lang, 'co.payBtc')}</span>
           </label>`;
  }

  if (itemsEl) {
    itemsEl.innerHTML =
      cart.length === 0
        ? `<p class="text-xs text-[var(--color-mocha)]">${t(lang, 'co.emptyCart')}</p>`
        : cart
            .map((line) => {
              const unit = convertFromPrices(line.unitPriceCOP, line.unitPriceUSD, summary.currency);
              return `<div class="flex justify-between gap-2">
                <span>${line.qty}x ${line.name} (${line.weightLabel}, ${translateGrind(line.grind, lang)})</span>
                <span class="font-bold tabular-nums">${formatMoney(unit * line.qty, summary.currency)}</span>
              </div>`;
            })
            .join('');
  }

  if (weightEl) weightEl.textContent = `${summary.totalKg} kg`;
  if (shippingEl) {
    shippingEl.textContent =
      summary.shipping === 0 && summary.subtotal > 0
        ? t(lang, 'cart.free')
        : formatMoney(summary.shipping, summary.currency);
  }
  if (totalEl) totalEl.textContent = formatMoney(summary.total, summary.currency);
}

document.querySelectorAll<HTMLButtonElement>('[data-market-btn]').forEach((btn) => {
  btn.addEventListener('click', () => setTimeout(syncCheckoutView, 0));
});
document.querySelector<HTMLSelectElement>('[data-currency-select]')?.addEventListener('change', () => {
  setTimeout(syncCheckoutView, 0);
});

const form = document.getElementById('checkout-form') as HTMLFormElement | null;
form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const region = getRegion();
  const currency = getCurrency(region);
  const cart = getCart();
  const data = new FormData(form);

  const input: CheckoutInput = {
    region,
    currency,
    fullName: String(data.get('fullName') || ''),
    email: String(data.get('email') || ''),
    phone: String(data.get('phone') || ''),
    documentId: String(data.get('documentId') || ''),
    department: String(data.get('department') || ''),
    country: String(data.get('country') || ''),
    postalCode: String(data.get('postalCode') || ''),
    city: String(data.get('city') || ''),
    address: String(data.get('address') || ''),
    paymentMethod: (String(data.get('paymentMethod') || (region === 'CO' ? 'wompi' : 'stripe')) as CheckoutInput['paymentMethod']),
    notes: String(data.get('notes') || '')
  };

  const validation = validateCheckoutInput(input, cart);
  const errorsEl = document.getElementById('checkout-errors');

  if (!validation.ok) {
    if (errorsEl) {
      errorsEl.innerHTML = Object.values(validation.errors)
        .map((msg) => `<p>• ${msg}</p>`)
        .join('');
      errorsEl.classList.remove('hidden');
    }
    return;
  }

  errorsEl?.classList.add('hidden');
  const orderRef = generateOrderReference();
  const summary = calculateCartSummary(cart, region, currency);
  const btcRateResult = input.paymentMethod === 'btc' ? await fetchLiveBtcUsdRate() : undefined;
  const paymentIntent = await createPaymentIntent({
    reference: orderRef,
    amount: summary.total,
    region,
    currency,
    customerEmail: input.email,
    preferredGateway: input.paymentMethod,
    btcUsdRate: btcRateResult?.rate,
    btcRateSource: btcRateResult?.source
  });
  const order = createOrderFromCheckout(orderRef, input, cart, paymentIntent.mode);
  const confirmationEmail = buildOrderConfirmationEmail(order);

  try {
    const existingRaw = localStorage.getItem(ORDERS_STORAGE_KEY);
    const existing = existingRaw ? (JSON.parse(existingRaw) as OrderRecord[]) : [];
    existing.unshift(order);
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(existing));
  } catch {
    // ignore storage errors
  }

  lastWhatsAppMsg = `${orderRef}\n${buildOrderSummaryText(cart, region, currency)}\nCliente: ${input.fullName} · ${input.city} (${input.address})`;

  const receipt = document.getElementById('order-receipt');
  const receiptRef = document.getElementById('receipt-ref');
  const receiptDetail = document.getElementById('receipt-detail');
  const btcPanel = document.getElementById('btc-payment-panel');

  const lang = getActiveLanguage();
  if (receiptRef) receiptRef.textContent = t(lang, 'co.receiptOrder', { ref: orderRef });
  if (receiptDetail) {
    receiptDetail.textContent = t(lang, 'co.receiptDetail', {
      total: formatMoney(summary.total, summary.currency),
      currency: summary.currency,
      gateway: paymentIntent.gateway.toUpperCase(),
      mode: paymentIntent.mode,
      email: confirmationEmail.to
    });
  }

  if (input.paymentMethod === 'btc' && paymentIntent.btcInvoice) {
    receipt?.classList.add('hidden');
    await showBtcPanel(paymentIntent.btcInvoice, orderRef);
  } else {
    stopBtcTimer();
    btcPanel?.classList.add('hidden');
    receipt?.classList.remove('hidden');
  }
});

document.getElementById('btc-tab-lightning')?.addEventListener('click', () => {
  void renderBtcNetworkView('lightning');
});

document.getElementById('btc-tab-onchain')?.addEventListener('click', () => {
  void renderBtcNetworkView('onchain');
});

document.getElementById('btc-copy-btn')?.addEventListener('click', () => {
  if (!activeBtcInvoice) return;
  const payload =
    activeBtcMode === 'lightning' ? activeBtcInvoice.lightningInvoice : activeBtcInvoice.bip21Uri;
  const btn = document.getElementById('btc-copy-btn');
  navigator.clipboard?.writeText(payload).then(() => {
    if (!btn) return;
    btn.textContent = t(getActiveLanguage(), 'btc.copied');
    setTimeout(() => {
      btn.textContent = t(getActiveLanguage(), 'btc.copy');
    }, 2000);
  });
});

document.getElementById('btc-simulate-paid-btn')?.addEventListener('click', () => {
  if (!activeBtcInvoice || !activeBtcOrderRef) return;
  activeBtcInvoice.status = 'settled';
  stopBtcTimer();

  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    const list = raw ? (JSON.parse(raw) as OrderRecord[]) : [];
    const idx = list.findIndex((o) => o.reference === activeBtcOrderRef);
    if (idx !== -1) {
      list[idx] = transitionOrderStatus(list[idx], 'paid');
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(list));
    }
  } catch {
    // ignore storage errors
  }

  const badge = document.getElementById('btc-status-badge');
  const countdown = document.getElementById('btc-countdown');
  const simBtn = document.getElementById('btc-simulate-paid-btn');
  const receipt = document.getElementById('order-receipt');
  const receiptDetail = document.getElementById('receipt-detail');

  const lang = getActiveLanguage();
  if (badge) {
    badge.textContent = t(lang, 'btc.statusConfirmed');
    badge.className = 'px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold';
  }
  if (countdown) countdown.textContent = t(lang, 'btc.paidTag');
  simBtn?.classList.add('hidden');
  if (receiptDetail) {
    receiptDetail.textContent = t(lang, 'co.receiptBtcSettled', {
      btc: activeBtcInvoice.amountBtc.toFixed(8),
      sats: formatSats(activeBtcInvoice.amountSats),
      ref: activeBtcOrderRef
    });
  }
  receipt?.classList.remove('hidden');
});

window.addEventListener('ot:lang-change', () => {
  syncCheckoutView();
});

document.getElementById('receipt-whatsapp-btn')?.addEventListener('click', () => {
  if (!lastWhatsAppMsg) return;
  window.open(`https://wa.me/573118332970?text=${encodeURIComponent(lastWhatsAppMsg)}`, '_blank', 'noopener,noreferrer');
});

syncCheckoutView();
