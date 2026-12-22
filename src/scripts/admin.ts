import { COFFEE_CATALOG } from '../data/products';
import { formatMoney } from '../lib/commerce';
import { getActiveLanguage, t } from '../lib/i18n';
import {
  canTransitionOrderStatus,
  computeRemainingStockKg,
  ORDERS_STORAGE_KEY,
  STOCK_OVERRIDES_STORAGE_KEY,
  transitionOrderStatus,
  type OrderRecord,
  type OrderStatus,
  type StockOverrides
} from '../lib/orders';

const ADMIN_SESSION_KEY = 'origen_tolima_admin_unlocked_v1';
const DEMO_PIN = 'tolima2026';

function loadOrders(): OrderRecord[] {
  try {
    const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
  } catch {
    return [];
  }
}

function saveOrders(orders: OrderRecord[]): void {
  localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
}

function loadStockOverrides(): StockOverrides {
  try {
    const raw = localStorage.getItem(STOCK_OVERRIDES_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StockOverrides) : {};
  } catch {
    return {};
  }
}

function saveStockOverrides(overrides: StockOverrides): void {
  localStorage.setItem(STOCK_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
}

function renderAdmin(): void {
  const lang = getActiveLanguage();
  const orders = loadOrders();
  const overrides = loadStockOverrides();
  const remaining = computeRemainingStockKg(COFFEE_CATALOG, orders, overrides);

  const statsEl = document.getElementById('admin-stats');
  if (statsEl) {
    const activeOrders = orders.filter((o) => o.status !== 'cancelled').length;
    const totalKg = orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((acc, o) => acc + (o.totalKg || 0), 0);
    statsEl.innerHTML = `
      <div class="px-3.5 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-sand)]">
        <span class="text-[var(--color-mocha)]">${t(lang, 'adm.activeOrders')}</span>
        <strong class="ml-1 text-[var(--color-ink)]">${activeOrders}</strong>
      </div>
      <div class="px-3.5 py-2 rounded-xl bg-[var(--color-surface)] border border-[var(--color-sand)]">
        <span class="text-[var(--color-mocha)]">${t(lang, 'adm.committedKg')}</span>
        <strong class="ml-1 text-[var(--color-ink)]">${totalKg.toFixed(2)} kg</strong>
      </div>
    `;
  }

  const invGrid = document.getElementById('admin-inventory-grid');
  if (invGrid) {
    invGrid.innerHTML = COFFEE_CATALOG.map((p) => {
      const baseKg = typeof overrides[p.id] === 'number' ? overrides[p.id] : p.stockKg;
      const remKg = remaining[p.id] ?? baseKg;
      return `
        <div class="p-4 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand)]">
          <p class="text-xs font-bold text-[var(--color-ink)] line-clamp-1">${p.name}</p>
          <p class="text-[11px] text-[var(--color-mocha)] mt-1">${t(lang, 'adm.realAvailable')} <strong>${remKg} kg</strong></p>
          <label class="block text-[11px] text-[var(--color-mocha)] mt-3">
            ${t(lang, 'adm.baseStock')}
            <div class="mt-1 flex gap-2">
              <input
                type="number"
                min="0"
                step="0.5"
                value="${baseKg}"
                data-stock-input="${p.id}"
                class="w-24 px-2.5 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-sand)] text-xs font-semibold"
              />
              <button
                type="button"
                data-stock-save="${p.id}"
                class="px-3 py-1.5 rounded-lg bg-[var(--color-ink)] text-[var(--color-cream)] text-xs font-semibold hover:bg-[var(--color-amber-roast)] cursor-pointer"
              >
                ${t(lang, 'adm.save')}
              </button>
            </div>
          </label>
        </div>
      `;
    }).join('');

    invGrid.querySelectorAll<HTMLButtonElement>('[data-stock-save]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.stockSave;
        if (!id) return;
        const input = invGrid.querySelector<HTMLInputElement>(`[data-stock-input="${id}"]`);
        const val = Number(input?.value ?? 0);
        if (!Number.isFinite(val) || val < 0) return;
        const current = loadStockOverrides();
        current[id] = val;
        saveStockOverrides(current);
        renderAdmin();
      });
    });
  }

  const ordersList = document.getElementById('admin-orders-list');
  if (ordersList) {
    if (orders.length === 0) {
      ordersList.innerHTML = `<p class="text-sm text-[var(--color-mocha)] py-6 text-center">${t(lang, 'adm.emptyOrders')}</p>`;
      return;
    }

    const allStatuses: OrderStatus[] = [
      'pending_payment',
      'paid',
      'roasting',
      'shipped',
      'delivered',
      'cancelled'
    ];

    ordersList.innerHTML = orders
      .map((order) => {
        const statusOptions = allStatuses
          .filter((s) => s === order.status || canTransitionOrderStatus(order.status, s))
          .map(
            (s) =>
              `<option value="${s}" ${s === order.status ? 'selected' : ''}>${t(lang, `status.${s}`)}</option>`
          )
          .join('');

        return `
          <div class="p-4 rounded-xl bg-[var(--color-cream)] border border-[var(--color-sand)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div class="space-y-1">
              <div class="flex flex-wrap items-center gap-2">
                <span class="font-mono text-xs font-bold text-[var(--color-ink)]">${order.reference}</span>
                <span class="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[var(--color-surface)] border border-[var(--color-sand)]">
                  ${order.region === 'CO' ? t(lang, 'adm.marketCO') : t(lang, 'adm.marketINTL')}
                </span>
                <span class="text-xs text-[var(--color-mocha)]">${new Date(order.createdAt).toLocaleString(lang === 'en' ? 'en-US' : 'es-CO')}</span>
              </div>
              <p class="text-sm font-semibold text-[var(--color-ink)]">
                ${order.customer.fullName} · ${order.customer.city} (${order.customer.phone})
              </p>
              <p class="text-xs text-[var(--color-mocha)]">
                ${order.items.map((i) => `${i.qty}x ${i.name} (${i.weightLabel})`).join(', ')}
              </p>
            </div>
            <div class="flex flex-wrap items-center gap-3">
              <span class="font-bold text-sm tabular-nums text-[var(--color-ink)]">
                ${formatMoney(order.total, order.currency)}
              </span>
              <select
                data-order-status="${order.reference}"
                class="px-3 py-1.5 rounded-lg bg-[var(--color-surface)] border border-[var(--color-sand)] text-xs font-semibold"
              >
                ${statusOptions}
              </select>
            </div>
          </div>
        `;
      })
      .join('');

    ordersList.querySelectorAll<HTMLSelectElement>('[data-order-status]').forEach((select) => {
      select.addEventListener('change', () => {
        const ref = select.dataset.orderStatus;
        const nextStatus = select.value as OrderStatus;
        if (!ref) return;
        const list = loadOrders();
        const idx = list.findIndex((o) => o.reference === ref);
        if (idx === -1) return;
        try {
          list[idx] = transitionOrderStatus(list[idx], nextStatus);
          saveOrders(list);
          renderAdmin();
        } catch {
          renderAdmin();
        }
      });
    });
  }
}

function unlockAdmin(): void {
  document.getElementById('admin-auth-box')?.classList.add('hidden');
  document.getElementById('admin-panel')?.classList.remove('hidden');
  renderAdmin();
}

if (sessionStorage.getItem(ADMIN_SESSION_KEY) === '1') {
  unlockAdmin();
}

document.getElementById('admin-login-form')?.addEventListener('submit', (e) => {
  e.preventDefault();
  const pinInput = document.getElementById('admin-pin') as HTMLInputElement | null;
  const err = document.getElementById('admin-login-error');
  if (pinInput?.value.trim() === DEMO_PIN) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
    err?.classList.add('hidden');
    unlockAdmin();
  } else {
    err?.classList.remove('hidden');
  }
});

document.getElementById('admin-refresh-btn')?.addEventListener('click', () => {
  renderAdmin();
});

window.addEventListener('ot:lang-change', () => {
  if (sessionStorage.getItem(ADMIN_SESSION_KEY) === '1') {
    renderAdmin();
  }
});
