import type { CoffeeProduct } from '../data/products';
import type { CheckoutInput } from './checkout';
import { calculateCartSummary, type CartLine, type CurrencyCode, type MarketRegion } from './commerce';
import type { PaymentGateway } from './payments';

export type OrderStatus =
  | 'pending_payment'
  | 'paid'
  | 'roasting'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface OrderRecord {
  reference: string;
  createdAt: string;
  updatedAt: string;
  status: OrderStatus;
  paymentMethod: PaymentGateway;
  paymentMode: 'live' | 'sandbox';
  region: MarketRegion;
  currency: CurrencyCode;
  customer: {
    fullName: string;
    email: string;
    phone: string;
    documentId?: string;
    department?: string;
    country?: string;
    postalCode?: string;
    city: string;
    address: string;
    notes?: string;
  };
  items: CartLine[];
  subtotal: number;
  shipping: number;
  total: number;
  totalKg: number;
}

export type StockOverrides = Record<string, number>;

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending_payment: ['paid', 'cancelled'],
  paid: ['roasting', 'cancelled'],
  roasting: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Pago pendiente',
  paid: 'Pagado',
  roasting: 'En tueste',
  shipped: 'Despachado',
  delivered: 'Entregado',
  cancelled: 'Cancelado'
};

export function canTransitionOrderStatus(from: OrderStatus, to: OrderStatus): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function transitionOrderStatus(
  order: OrderRecord,
  nextStatus: OrderStatus,
  now = new Date()
): OrderRecord {
  if (!canTransitionOrderStatus(order.status, nextStatus)) {
    throw new Error(`Transición inválida de ${order.status} a ${nextStatus}`);
  }
  return {
    ...order,
    status: nextStatus,
    updatedAt: now.toISOString()
  };
}

export function createOrderFromCheckout(
  reference: string,
  input: CheckoutInput,
  cart: CartLine[],
  paymentMode: 'live' | 'sandbox' = 'sandbox',
  now = new Date()
): OrderRecord {
  const summary = calculateCartSummary(cart, input.region, input.currency);
  const iso = now.toISOString();

  return {
    reference,
    createdAt: iso,
    updatedAt: iso,
    status: paymentMode === 'sandbox' && input.paymentMethod !== 'btc' ? 'paid' : 'pending_payment',
    paymentMethod: input.paymentMethod,
    paymentMode,
    region: input.region,
    currency: summary.currency,
    customer: {
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      documentId: input.documentId?.trim(),
      department: input.department?.trim(),
      country: input.country?.trim(),
      postalCode: input.postalCode?.trim(),
      city: input.city.trim(),
      address: input.address.trim(),
      notes: input.notes?.trim()
    },
    items: cart.map((line) => ({ ...line })),
    subtotal: summary.subtotal,
    shipping: summary.shipping,
    total: summary.total,
    totalKg: summary.totalKg
  };
}

export function computeRemainingStockKg(
  catalog: CoffeeProduct[],
  orders: OrderRecord[],
  stockOverrides: StockOverrides = {}
): Record<string, number> {
  const remaining: Record<string, number> = {};
  for (const product of catalog) {
    const base =
      typeof stockOverrides[product.id] === 'number' && stockOverrides[product.id] >= 0
        ? stockOverrides[product.id]
        : product.stockKg;
    remaining[product.id] = base;
  }

  for (const order of orders) {
    if (order.status === 'cancelled') continue;
    for (const item of order.items) {
      if (typeof remaining[item.productId] !== 'number') continue;
      const kgUsed = (item.weightGrams * item.qty) / 1000;
      remaining[item.productId] = Math.max(0, Number((remaining[item.productId] - kgUsed).toFixed(2)));
    }
  }

  return remaining;
}

export const ORDERS_STORAGE_KEY = 'origen_tolima_orders_v1';
export const STOCK_OVERRIDES_STORAGE_KEY = 'origen_tolima_stock_overrides_v1';
