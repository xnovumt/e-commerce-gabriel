import {
  FNC_SIMPLIFIED_EXPORT_MAX_KG,
  buildOrderSummaryText,
  calculateCartSummary,
  formatMoney,
  type CartLine,
  type MarketRegion
} from '../lib/commerce';
import type { GrindOption, WeightGrams } from '../data/products';

const STORAGE_KEY = 'origen_tolima_cart_v1';
const MARKET_KEY = 'origen_tolima_market_v1';

let region: MarketRegion = (localStorage.getItem(MARKET_KEY) as MarketRegion) || 'CO';
if (region !== 'CO' && region !== 'INTL') region = 'CO';

let cart: CartLine[] = loadCart();

function loadCart(): CartLine[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CartLine =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as CartLine).productId === 'string' &&
        typeof (item as CartLine).qty === 'number' &&
        (item as CartLine).qty > 0
    );
  } catch {
    return [];
  }
}

function saveState(): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
  localStorage.setItem(MARKET_KEY, region);
}

function updatePricesOnCards(): void {
  const currency = region === 'CO' ? 'COP' : 'USD';
  document.querySelectorAll<HTMLElement>('[data-price-display]').forEach((el) => {
    const cop = Number(el.dataset.cop || 0);
    const usd = Number(el.dataset.usd || 0);
    el.textContent = formatMoney(region === 'CO' ? cop : usd, currency);
  });
}

function updateMarketButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-market-btn]').forEach((btn) => {
    const active = btn.dataset.marketBtn === region;
    btn.className = active
      ? 'px-2.5 py-1 rounded-full font-bold transition-colors bg-[var(--color-gold-roast)] text-[var(--color-ink)]'
      : 'px-2.5 py-1 rounded-full font-bold transition-colors bg-white/10 text-white hover:bg-white/20';
  });
  updatePricesOnCards();
  renderCart();
}

function renderCart(): void {
  const badge = document.getElementById('cart-badge');
  const marketLabel = document.getElementById('cart-market-label');
  const itemsEl = document.getElementById('cart-items');
  const alertsEl = document.getElementById('cart-alerts');
  const weightEl = document.getElementById('cart-weight');
  const shippingEl = document.getElementById('cart-shipping');
  const totalEl = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('checkout-btn') as HTMLButtonElement | null;
  const checkoutNote = document.getElementById('checkout-note');

  const summary = calculateCartSummary(cart, region);

  if (badge) badge.textContent = String(summary.itemCount);
  if (marketLabel) {
    marketLabel.textContent =
      region === 'CO'
        ? 'Envío Nacional · Colombia (COP · Wompi / PSE)'
        : 'Exportación · Internacional (USD · DHL / FedEx)';
  }
  if (weightEl) weightEl.textContent = `${summary.totalKg} kg`;
  if (shippingEl) {
    shippingEl.textContent =
      summary.shipping === 0 && summary.subtotal > 0
        ? 'Gratis'
        : formatMoney(summary.shipping, summary.currency);
  }
  if (totalEl) totalEl.textContent = formatMoney(summary.total, summary.currency);

  if (itemsEl) {
    if (cart.length === 0) {
      itemsEl.innerHTML =
        '<p class="text-sm text-[#6b5b4e] text-center py-10">Tu pedido está vacío. Elige una presentación en el catálogo.</p>';
    } else {
      itemsEl.innerHTML = cart
        .map((line, index) => {
          const unit = region === 'CO' ? line.unitPriceCOP : line.unitPriceUSD;
          return `
            <div class="p-3.5 rounded-2xl bg-white border border-[var(--color-sand)] flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="font-bold text-sm truncate">${line.name}</p>
                <p class="text-xs text-[#6b5b4e]">${line.weightLabel} · ${line.grind}</p>
                <p class="text-sm font-extrabold text-[var(--color-amber-roast)] mt-0.5">${formatMoney(unit * line.qty, summary.currency)}</p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-dec-idx="${index}" class="w-7 h-7 rounded-lg border border-[var(--color-sand)] font-bold">-</button>
                <span class="w-6 text-center text-sm font-bold tabular-nums">${line.qty}</span>
                <button type="button" data-inc-idx="${index}" class="w-7 h-7 rounded-lg border border-[var(--color-sand)] font-bold">+</button>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  if (alertsEl) {
    const warnings: string[] = [];
    if (summary.exceedsFncExportLimit) {
      warnings.push(
        `<div class="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-semibold">Supera el límite FNC de ${FNC_SIMPLIFIED_EXPORT_MAX_KG} kg para exportación simplificada por envío. Reduce la cantidad o divide la orden.</div>`
      );
    }
    if (summary.exceedsStock) {
      warnings.push(
        `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">La cantidad solicitada supera el stock disponible en kilogramos.</div>`
      );
    }
    alertsEl.innerHTML = warnings.join('');
  }

  if (checkoutBtn) {
    checkoutBtn.disabled = cart.length === 0 || summary.exceedsFncExportLimit || summary.exceedsStock;
  }
  if (checkoutNote) {
    checkoutNote.textContent =
      region === 'CO'
        ? 'Pasarela objetivo: Wompi (Nequi, PSE, Tarjeta). Por ahora genera orden directa.'
        : 'Pasarela objetivo: Stripe / PayPal en USD + guía DHL/FedEx y anuncio FNC.';
  }
}

function toggleDrawer(open: boolean): void {
  const overlay = document.getElementById('cart-overlay');
  if (!overlay) return;
  overlay.classList.toggle('hidden', !open);
}

// Event wiring
document.querySelectorAll<HTMLButtonElement>('[data-market-btn]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const next = btn.dataset.marketBtn as MarketRegion | undefined;
    if (next === 'CO' || next === 'INTL') {
      region = next;
      saveState();
      updateMarketButtons();
    }
  });
});

document.querySelectorAll<HTMLSelectElement>('[data-weight-select]').forEach((sel) => {
  sel.addEventListener('change', () => {
    const productId = sel.dataset.weightSelect;
    const opt = sel.selectedOptions[0];
    if (!productId || !opt) return;
    const priceEl = document.querySelector<HTMLElement>(`[data-price-display="${productId}"]`);
    if (priceEl) {
      priceEl.dataset.cop = opt.dataset.cop || '0';
      priceEl.dataset.usd = opt.dataset.usd || '0';
      updatePricesOnCards();
    }
  });
});

document.querySelectorAll<HTMLButtonElement>('[data-add-product]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const productId = btn.dataset.addProduct || '';
    const name = btn.dataset.name || '';
    const maxStockKg = Number(btn.dataset.stock || 0);
    const weightSel = document.querySelector<HTMLSelectElement>(`[data-weight-select="${productId}"]`);
    const grindSel = document.querySelector<HTMLSelectElement>(`[data-grind-select="${productId}"]`);
    const opt = weightSel?.selectedOptions[0];
    if (!productId || !opt) return;

    const weightGrams = Number(opt.dataset.grams || 250) as WeightGrams;
    const weightLabel = opt.dataset.label || '250 g';
    const unitPriceCOP = Number(opt.dataset.cop || 0);
    const unitPriceUSD = Number(opt.dataset.usd || 0);
    const grind = (grindSel?.value || 'Grano entero') as GrindOption;

    const existing = cart.find(
      (c) => c.productId === productId && c.weightLabel === weightLabel && c.grind === grind
    );
    if (existing) {
      existing.qty += 1;
    } else {
      cart.push({
        productId,
        name,
        weightGrams,
        weightLabel,
        grind,
        unitPriceCOP,
        unitPriceUSD,
        qty: 1,
        maxStockKg
      });
    }
    saveState();
    renderCart();
    toggleDrawer(true);
  });
});

document.getElementById('cart-items')?.addEventListener('click', (e) => {
  const target = e.target as HTMLElement;
  const inc = target.getAttribute('data-inc-idx');
  const dec = target.getAttribute('data-dec-idx');
  if (inc !== null) {
    const idx = Number(inc);
    if (cart[idx]) cart[idx].qty += 1;
  } else if (dec !== null) {
    const idx = Number(dec);
    if (cart[idx]) {
      cart[idx].qty -= 1;
      if (cart[idx].qty <= 0) cart.splice(idx, 1);
    }
  } else {
    return;
  }
  saveState();
  renderCart();
});

document.getElementById('open-cart-btn')?.addEventListener('click', () => toggleDrawer(true));
document.getElementById('close-cart-btn')?.addEventListener('click', () => toggleDrawer(false));
document.getElementById('cart-scrim')?.addEventListener('click', () => toggleDrawer(false));

document.getElementById('checkout-btn')?.addEventListener('click', () => {
  if (cart.length === 0) return;
  const summaryText = buildOrderSummaryText(cart, region);
  const phone = '573118332970';
  window.open(`https://wa.me/${phone}?text=${encodeURIComponent(summaryText)}`, '_blank', 'noopener,noreferrer');
});

updateMarketButtons();
