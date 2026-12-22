import {
  CURRENCY_RATES,
  FNC_SIMPLIFIED_EXPORT_MAX_KG,
  calculateCartSummary,
  convertFromPrices,
  formatMoney,
  getFreeShippingProgress,
  recommendCoffeeLot,
  type BrewChoice,
  type CartLine,
  type CurrencyCode,
  type MarketRegion,
  type TasteProfileChoice
} from '../lib/commerce';
import { COFFEE_CATALOG, type GrindOption, type WeightGrams } from '../data/products';
import {
  applyPageTranslations,
  getActiveLanguage,
  setActiveLanguage,
  t,
  translateGrind,
  type LangCode
} from '../lib/i18n';

const STORAGE_KEY = 'origen_tolima_cart_v1';
const MARKET_KEY = 'origen_tolima_market_v1';
const CURRENCY_KEY = 'origen_tolima_currency_v1';

let region: MarketRegion = (localStorage.getItem(MARKET_KEY) as MarketRegion) || 'CO';
if (region !== 'CO' && region !== 'INTL') region = 'CO';

const VALID_CURRENCIES: CurrencyCode[] = ['COP', 'USD', 'EUR', 'BTC'];
let currency: CurrencyCode = (localStorage.getItem(CURRENCY_KEY) as CurrencyCode) || (region === 'CO' ? 'COP' : 'USD');
if (!VALID_CURRENCIES.includes(currency)) currency = region === 'CO' ? 'COP' : 'USD';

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
  localStorage.setItem(CURRENCY_KEY, currency);
}

function updatePricesOnCards(): void {
  const lang = getActiveLanguage();
  document.querySelectorAll<HTMLElement>('[data-price-display]').forEach((el) => {
    const cop = Number(el.dataset.cop || 0);
    const usd = Number(el.dataset.usd || 0);
    const prefix = el.dataset.pricePrefix === 'from' ? t(lang, 'hero.from') : '';
    const suffix = el.textContent?.includes('·') ? ` · ${el.textContent.split('·')[1].trim()}` : '';
    const converted = convertFromPrices(cop, usd, currency);
    el.textContent = `${prefix}${formatMoney(converted, currency)}${suffix}`;
  });
}

function updateMarketButtons(): void {
  document.querySelectorAll<HTMLButtonElement>('[data-market-btn]').forEach((btn) => {
    const active = btn.dataset.marketBtn === region;
    btn.className = active
      ? 'px-2 sm:px-2.5 py-1 rounded-full font-bold transition-colors bg-[var(--color-gold-roast)] text-[var(--color-ink)] text-[11px]'
      : 'px-2 sm:px-2.5 py-1 rounded-full font-bold transition-colors bg-white/10 text-white hover:bg-white/20 text-[11px]';
  });
  const currencySel = document.querySelector<HTMLSelectElement>('[data-currency-select]');
  if (currencySel && currencySel.value !== currency) {
    currencySel.value = currency;
  }
  updatePricesOnCards();
  renderCart();
}

function renderCart(): void {
  const badge = document.getElementById('cart-badge');
  const mobileCount = document.getElementById('mobile-cart-count');
  const mobileTotal = document.getElementById('mobile-cart-total');
  const marketLabel = document.getElementById('cart-market-label');
  const itemsEl = document.getElementById('cart-items');
  const alertsEl = document.getElementById('cart-alerts');
  const weightEl = document.getElementById('cart-weight');
  const shippingEl = document.getElementById('cart-shipping');
  const totalEl = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('checkout-btn') as HTMLButtonElement | null;
  const checkoutNote = document.getElementById('checkout-note');

  const lang = getActiveLanguage();
  const summary = calculateCartSummary(cart, region, currency);

  if (badge) badge.textContent = String(summary.itemCount);
  if (mobileCount) mobileCount.textContent = String(summary.itemCount);
  if (mobileTotal) mobileTotal.textContent = formatMoney(summary.total, summary.currency);

  if (marketLabel) {
    marketLabel.textContent =
      region === 'CO'
        ? t(lang, 'cart.marketCO', { currency: summary.currency })
        : t(lang, 'cart.marketINTL', { currency: summary.currency });
  }
  if (weightEl) weightEl.textContent = `${summary.totalKg} kg`;
  if (shippingEl) {
    shippingEl.textContent =
      summary.shipping === 0 && summary.subtotal > 0
        ? t(lang, 'cart.free')
        : formatMoney(summary.shipping, summary.currency);
  }
  if (totalEl) totalEl.textContent = formatMoney(summary.total, summary.currency);

  if (itemsEl) {
    if (cart.length === 0) {
      itemsEl.innerHTML = `<p class="text-sm text-[#6b5b4e] text-center py-10">${t(lang, 'cart.empty')}</p>`;
    } else {
      itemsEl.innerHTML = cart
        .map((line, index) => {
          const unit = convertFromPrices(line.unitPriceCOP, line.unitPriceUSD, summary.currency);
          return `
            <div class="p-3.5 rounded-2xl bg-[var(--color-surface)] border border-[var(--color-sand)] flex items-center justify-between gap-3">
              <div class="min-w-0">
                <p class="font-bold text-sm truncate">${line.name}</p>
                <p class="text-xs text-[#6b5b4e]">${line.weightLabel} · ${translateGrind(line.grind, lang)}</p>
                <p class="text-sm font-extrabold text-[var(--color-amber-roast)] mt-0.5">${formatMoney(unit * line.qty, summary.currency)}</p>
              </div>
              <div class="flex items-center gap-1.5 shrink-0">
                <button type="button" data-dec-idx="${index}" class="w-8 h-8 rounded-lg border border-[var(--color-sand)] font-bold">-</button>
                <span class="w-6 text-center text-sm font-bold tabular-nums">${line.qty}</span>
                <button type="button" data-inc-idx="${index}" class="w-8 h-8 rounded-lg border border-[var(--color-sand)] font-bold">+</button>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  const subtotalCOP = cart.reduce((acc, line) => acc + line.unitPriceCOP * line.qty, 0);
  const progress = getFreeShippingProgress(subtotalCOP, summary.totalKg, region);
  const progressText = document.getElementById('cart-progress-text');
  const progressBar = document.getElementById('cart-progress-bar');

  if (progressText && progressBar) {
    if (progress.mode === 'free_shipping') {
      if (progress.unlocked) {
        progressText.textContent = t(lang, 'cart.progressUnlocked');
      } else {
        const missingDisplay = convertFromPrices(
          progress.remainingCOP,
          Number((progress.remainingCOP / CURRENCY_RATES.COP_PER_USD).toFixed(2)),
          summary.currency
        );
        progressText.textContent = t(lang, 'cart.progressRemaining', {
          amount: formatMoney(missingDisplay, summary.currency)
        });
      }
      progressBar.style.width = `${progress.percent}%`;
      progressBar.className = progress.unlocked
        ? 'h-full rounded-full bg-emerald-600 transition-all duration-300'
        : 'h-full rounded-full bg-gradient-to-r from-[var(--color-amber-roast)] to-[var(--color-gold-roast)] transition-all duration-300';
    } else {
      progressText.textContent = progress.exceeded
        ? t(lang, 'cart.fncExceeded', { used: progress.usedKg, limit: progress.limitKg })
        : t(lang, 'cart.fncQuota', { used: progress.usedKg, limit: progress.limitKg });
      progressBar.style.width = `${progress.percent}%`;
      progressBar.className = progress.exceeded
        ? 'h-full rounded-full bg-red-600 transition-all duration-300'
        : 'h-full rounded-full bg-gradient-to-r from-[var(--color-amber-roast)] to-[var(--color-gold-roast)] transition-all duration-300';
    }
  }

  if (alertsEl) {
    const warnings: string[] = [];
    if (summary.exceedsFncExportLimit) {
      warnings.push(
        `<div class="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-semibold">${t(lang, 'cart.alertFnc', { limit: FNC_SIMPLIFIED_EXPORT_MAX_KG })}</div>`
      );
    }
    if (summary.exceedsStock) {
      warnings.push(
        `<div class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-semibold">${t(lang, 'cart.alertStock')}</div>`
      );
    }
    alertsEl.innerHTML = warnings.join('');
  }

  if (checkoutBtn) {
    checkoutBtn.disabled = cart.length === 0 || summary.exceedsFncExportLimit || summary.exceedsStock;
  }
  if (checkoutNote) {
    checkoutNote.textContent = region === 'CO' ? t(lang, 'cart.noteCO') : t(lang, 'cart.noteINTL');
  }
}

function toggleDrawer(open: boolean): void {
  const overlay = document.getElementById('cart-overlay');
  if (!overlay) return;
  overlay.classList.toggle('hidden', !open);
}

// Roast filter chips
document.querySelectorAll<HTMLButtonElement>('[data-roast-filter]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const selected = btn.dataset.roastFilter || 'all';
    document.querySelectorAll<HTMLButtonElement>('[data-roast-filter]').forEach((b) => {
      const active = b.dataset.roastFilter === selected;
      b.className = active
        ? 'pill-tactile shrink-0 px-4 py-2 rounded-full text-xs font-extrabold bg-[var(--color-gold-roast)] text-[var(--color-ink)] shadow-sm cursor-pointer'
        : 'pill-tactile shrink-0 px-4 py-2 rounded-full text-xs font-bold bg-white/10 border border-[var(--color-gold-roast)]/35 text-[var(--color-surface)] hover:bg-white/20 cursor-pointer';
    });
    document.querySelectorAll<HTMLElement>('[data-product-card]').forEach((card) => {
      const roast = card.dataset.roast || '';
      const show = selected === 'all' || roast === selected;
      card.classList.toggle('hidden', !show);
    });
  });
});

// Weight pills
document.querySelectorAll<HTMLButtonElement>('[data-weight-pill]').forEach((pill) => {
  pill.addEventListener('click', () => {
    const productId = pill.dataset.weightPill;
    if (!productId) return;

    document.querySelectorAll<HTMLButtonElement>(`[data-weight-pill="${productId}"]`).forEach((p) => {
      const active = p === pill;
      p.className = active
        ? 'pill-tactile px-3.5 py-2 rounded-xl text-xs font-extrabold bg-[var(--color-ink)] text-white cursor-pointer'
        : 'pill-tactile px-3.5 py-2 rounded-xl text-xs font-bold bg-[var(--color-surface)] border border-[var(--color-sand)] text-[var(--color-ink)] hover:border-[var(--color-amber-roast)] cursor-pointer';
    });

    const addBtn = document.querySelector<HTMLButtonElement>(`[data-add-product="${productId}"]`);
    if (addBtn) {
      addBtn.dataset.grams = pill.dataset.grams;
      addBtn.dataset.label = pill.dataset.label;
      addBtn.dataset.cop = pill.dataset.cop;
      addBtn.dataset.usd = pill.dataset.usd;
    }

    const priceEl = document.querySelector<HTMLElement>(`[data-price-display="${productId}"]`);
    if (priceEl) {
      priceEl.dataset.cop = pill.dataset.cop || '0';
      priceEl.dataset.usd = pill.dataset.usd || '0';
      updatePricesOnCards();
    }
  });
});

// Grind pills
document.querySelectorAll<HTMLButtonElement>('[data-grind-pill]').forEach((pill) => {
  pill.addEventListener('click', () => {
    const productId = pill.dataset.grindPill;
    if (!productId) return;

    document.querySelectorAll<HTMLButtonElement>(`[data-grind-pill="${productId}"]`).forEach((p) => {
      const active = p === pill;
      p.className = active
        ? 'pill-tactile px-3 py-1.5 rounded-lg text-[11px] font-extrabold bg-[var(--color-amber-roast)] text-white cursor-pointer'
        : 'pill-tactile px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-[var(--color-surface)] border border-[var(--color-sand)] text-[#3a2b20] hover:border-[var(--color-amber-roast)] cursor-pointer';
    });

    const addBtn = document.querySelector<HTMLButtonElement>(`[data-add-product="${productId}"]`);
    if (addBtn) {
      addBtn.dataset.grind = pill.dataset.grind;
    }
  });
});

// Fallback select support (e.g. detail page)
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

// Add to cart
document.querySelectorAll<HTMLButtonElement>('[data-add-product]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const productId = btn.dataset.addProduct || '';
    const name = btn.dataset.name || '';
    const maxStockKg = Number(btn.dataset.stock || 0);

    // Support both pill data attributes and select fallback
    const weightSel = document.querySelector<HTMLSelectElement>(`[data-weight-select="${productId}"]`);
    const grindSel = document.querySelector<HTMLSelectElement>(`[data-grind-select="${productId}"]`);
    const opt = weightSel?.selectedOptions[0];

    const weightGrams = Number(btn.dataset.grams || opt?.dataset.grams || 250) as WeightGrams;
    const weightLabel = btn.dataset.label || opt?.dataset.label || '250 g';
    const unitPriceCOP = Number(btn.dataset.cop || opt?.dataset.cop || 0);
    const unitPriceUSD = Number(btn.dataset.usd || opt?.dataset.usd || 0);
    const grind = (btn.dataset.grind || grindSel?.value || 'Grano entero') as GrindOption;

    if (!productId || unitPriceCOP <= 0) return;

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
document.getElementById('mobile-cart-btn')?.addEventListener('click', () => toggleDrawer(true));
document.getElementById('close-cart-btn')?.addEventListener('click', () => toggleDrawer(false));
document.getElementById('cart-scrim')?.addEventListener('click', () => toggleDrawer(false));

document.getElementById('checkout-btn')?.addEventListener('click', () => {
  if (cart.length === 0) return;
  window.location.href = '/checkout';
});

// 2-Step "Encuentra tu Grano" Taste Matcher
let quizBrew: BrewChoice = 'filtrado';
let quizTaste: TasteProfileChoice = 'dulce';

function renderQuizMatch(): void {
  const lang = getActiveLanguage();
  const match = recommendCoffeeLot({ brew: quizBrew, taste: quizTaste });
  const product = COFFEE_CATALOG.find((p) => p.id === match.productId) ?? COFFEE_CATALOG[0];
  const variant = product.variants[0];

  const nameEl = document.getElementById('quiz-lot-name');
  const reasonEl = document.getElementById('quiz-reason');
  const grindEl = document.getElementById('quiz-grind-badge');
  const priceEl = document.getElementById('quiz-price');

  const reasonKey =
    match.productId === 'pack-degustacion-origen'
      ? 'quiz.reason.pack'
      : match.productId === 'bourbon-rosado-microlote'
        ? 'quiz.reason.frutal'
        : match.productId === 'reserva-espresso-casa'
          ? 'quiz.reason.intenso'
          : 'quiz.reason.dulce';

  if (nameEl) nameEl.textContent = product.name;
  if (reasonEl) reasonEl.textContent = t(lang, reasonKey);
  if (grindEl) grindEl.textContent = translateGrind(match.grind, lang);
  if (priceEl) {
    const converted = convertFromPrices(variant.priceCOP, variant.priceUSD, currency);
    priceEl.textContent = formatMoney(converted, currency);
  }
}

document.querySelectorAll<HTMLButtonElement>('[data-quiz-brew]').forEach((btn) => {
  btn.addEventListener('click', () => {
    quizBrew = (btn.dataset.quizBrew as BrewChoice) || 'filtrado';
    document.querySelectorAll<HTMLButtonElement>('[data-quiz-brew]').forEach((b) => {
      const active = b.dataset.quizBrew === quizBrew;
      b.className = active
        ? 'pill-tactile px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[var(--color-gold-roast)] text-[var(--color-ink)] cursor-pointer'
        : 'pill-tactile px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 border border-white/15 text-[#f5eadb] cursor-pointer';
    });
    renderQuizMatch();
  });
});

document.querySelectorAll<HTMLButtonElement>('[data-quiz-taste]').forEach((btn) => {
  btn.addEventListener('click', () => {
    quizTaste = (btn.dataset.quizTaste as TasteProfileChoice) || 'dulce';
    document.querySelectorAll<HTMLButtonElement>('[data-quiz-taste]').forEach((b) => {
      const active = b.dataset.quizTaste === quizTaste;
      b.className = active
        ? 'pill-tactile px-3 py-1.5 rounded-xl text-xs font-extrabold bg-[var(--color-gold-roast)] text-[var(--color-ink)] cursor-pointer'
        : 'pill-tactile px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 border border-white/15 text-[#f5eadb] cursor-pointer';
    });
    renderQuizMatch();
  });
});

document.getElementById('quiz-add-btn')?.addEventListener('click', () => {
  const match = recommendCoffeeLot({ brew: quizBrew, taste: quizTaste });
  const product = COFFEE_CATALOG.find((p) => p.id === match.productId) ?? COFFEE_CATALOG[0];
  const variant = product.variants[0];
  const existing = cart.find(
    (c) => c.productId === product.id && c.weightLabel === variant.label && c.grind === match.grind
  );
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      weightGrams: variant.weightGrams,
      weightLabel: variant.label,
      grind: match.grind,
      unitPriceCOP: variant.priceCOP,
      unitPriceUSD: variant.priceUSD,
      qty: 1,
      maxStockKg: product.stockKg
    });
  }
  saveState();
  renderCart();
  toggleDrawer(true);
});

// Subtle scroll-reveal entrance (respects reduced motion)
const revealNodes = document.querySelectorAll<HTMLElement>('.reveal-up');
const prefersReduced =
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (prefersReduced || typeof IntersectionObserver === 'undefined') {
  revealNodes.forEach((node) => node.classList.add('is-visible'));
} else {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.08 }
  );
  revealNodes.forEach((node) => observer.observe(node));
}

document.querySelectorAll<HTMLButtonElement>('[data-market-btn]').forEach((btn) => {
  btn.addEventListener('click', () => {
    region = btn.dataset.marketBtn === 'INTL' ? 'INTL' : 'CO';
    if (region === 'CO' && currency === 'USD') currency = 'COP';
    if (region === 'INTL' && currency === 'COP') currency = 'USD';
    saveState();
    updateMarketButtons();
    renderQuizMatch();
  });
});

document.querySelector<HTMLSelectElement>('[data-currency-select]')?.addEventListener('change', (e) => {
  const val = (e.target as HTMLSelectElement).value as CurrencyCode;
  if (VALID_CURRENCIES.includes(val)) {
    currency = val;
    saveState();
    updateMarketButtons();
    renderQuizMatch();
  }
});

// Manual ES | EN switch & reactive updates
document.querySelectorAll<HTMLButtonElement>('[data-lang-btn]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const next = btn.dataset.langBtn as LangCode | undefined;
    if (next === 'es' || next === 'en') {
      setActiveLanguage(next);
    }
  });
});

window.addEventListener('ot:lang-change', () => {
  updatePricesOnCards();
  renderCart();
  renderQuizMatch();
});

const initialLang = getActiveLanguage();
applyPageTranslations(initialLang);
updateMarketButtons();
renderQuizMatch();
