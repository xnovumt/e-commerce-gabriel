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
import { createOrderFromCheckout, ORDERS_STORAGE_KEY, type OrderRecord } from '../lib/orders';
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

function syncCheckoutView(): void {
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
        ? `Despacho Nacional (Colombia · ${summary.currency}) · Wompi / BTC`
        : `Exportación Simplificada FNC (Internacional · ${summary.currency}) · DHL / FedEx`;
  }

  fieldsCo?.classList.toggle('hidden', region !== 'CO');
  fieldsIntl?.classList.toggle('hidden', region !== 'INTL');

  if (paymentBox) {
    const btcChecked = currency === 'BTC' ? 'checked' : '';
    const defaultChecked = currency === 'BTC' ? '' : 'checked';
    paymentBox.innerHTML =
      region === 'CO'
        ? `<label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-amber-roast)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="wompi" ${defaultChecked} />
             <span>Wompi (Nequi, PSE, Tarjeta COP)</span>
           </label>
           <label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="btc" ${btcChecked} />
             <span>Bitcoin / Lightning (BTC)</span>
           </label>`
        : `<label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-amber-roast)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="stripe" ${defaultChecked} />
             <span>Tarjeta Internacional (Stripe ${summary.currency === 'EUR' ? 'EUR' : 'USD'})</span>
           </label>
           <label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="paypal" />
             <span>PayPal (${summary.currency === 'EUR' ? 'EUR' : 'USD'})</span>
           </label>
           <label class="p-3.5 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand)] flex items-center gap-2 cursor-pointer">
             <input type="radio" name="paymentMethod" value="btc" ${btcChecked} />
             <span>Bitcoin / Lightning (BTC)</span>
           </label>`;
  }

  if (itemsEl) {
    itemsEl.innerHTML =
      cart.length === 0
        ? '<p class="text-xs text-[var(--color-mocha)]">Tu taza de pedido está vacía.</p>'
        : cart
            .map((line) => {
              const unit = convertFromPrices(line.unitPriceCOP, line.unitPriceUSD, summary.currency);
              return `<div class="flex justify-between gap-2">
                <span>${line.qty}x ${line.name} (${line.weightLabel}, ${line.grind})</span>
                <span class="font-bold tabular-nums">${formatMoney(unit * line.qty, summary.currency)}</span>
              </div>`;
            })
            .join('');
  }

  if (weightEl) weightEl.textContent = `${summary.totalKg} kg`;
  if (shippingEl) {
    shippingEl.textContent =
      summary.shipping === 0 && summary.subtotal > 0
        ? 'Gratis'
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
  const paymentIntent = await createPaymentIntent({
    reference: orderRef,
    amount: summary.total,
    region,
    currency,
    customerEmail: input.email,
    preferredGateway: input.paymentMethod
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
  if (receiptRef) receiptRef.textContent = `Orden ${orderRef}`;
  if (receiptDetail) {
    receiptDetail.textContent = `Total: ${formatMoney(summary.total, summary.currency)} ${summary.currency} · Pasarela: ${paymentIntent.gateway.toUpperCase()} (${paymentIntent.mode}) · Correo preparado para ${confirmationEmail.to}.`;
  }
  receipt?.classList.remove('hidden');
});

document.getElementById('receipt-whatsapp-btn')?.addEventListener('click', () => {
  if (!lastWhatsAppMsg) return;
  window.open(`https://wa.me/573118332970?text=${encodeURIComponent(lastWhatsAppMsg)}`, '_blank', 'noopener,noreferrer');
});

syncCheckoutView();
