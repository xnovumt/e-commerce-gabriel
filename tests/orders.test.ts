import { describe, expect, it } from 'vitest';
import { COFFEE_CATALOG } from '../src/data/products';
import type { CartLine } from '../src/lib/commerce';
import {
  canTransitionOrderStatus,
  computeRemainingStockKg,
  createOrderFromCheckout,
  transitionOrderStatus
} from '../src/lib/orders';

const sampleCart: CartLine[] = [
  {
    productId: 'fresno-altura',
    name: 'Fresno Altura',
    weightGrams: 500,
    weightLabel: '500 g',
    grind: 'Grano entero',
    unitPriceCOP: 68000,
    unitPriceUSD: 22,
    qty: 2,
    maxStockKg: 42
  }
];

describe('orders & inventory domain', () => {
  it('creates an order with server-like summary totals and enforces valid status transitions', () => {
    const order = createOrderFromCheckout(
      'OT-20261221-9001',
      {
        region: 'CO',
        fullName: 'María Gómez',
        email: 'maria@ejemplo.co',
        phone: '3101234567',
        documentId: '10101010',
        department: 'Tolima',
        city: 'Ibagué',
        address: 'Cra 5 # 12-30',
        paymentMethod: 'wompi'
      },
      sampleCart,
      'sandbox'
    );

    expect(order.status).toBe('paid');
    expect(order.totalKg).toBe(1);
    expect(order.subtotal).toBe(136000);
    expect(canTransitionOrderStatus('paid', 'roasting')).toBe(true);
    expect(canTransitionOrderStatus('delivered', 'roasting')).toBe(false);

    const roasting = transitionOrderStatus(order, 'roasting');
    expect(roasting.status).toBe('roasting');
  });

  it('computes remaining stock deducting active orders and respecting manual overrides', () => {
    const order = createOrderFromCheckout(
      'OT-20261221-9002',
      {
        region: 'INTL',
        fullName: 'Alex Carter',
        email: 'alex@example.com',
        phone: '+13055550101',
        country: 'Estados Unidos',
        postalCode: '33101',
        city: 'Miami',
        address: '100 Biscayne Blvd',
        paymentMethod: 'stripe'
      },
      sampleCart,
      'sandbox'
    );

    const cancelled = transitionOrderStatus(
      createOrderFromCheckout(
        'OT-20261221-9003',
        {
          region: 'CO',
          fullName: 'Luis',
          email: 'luis@ejemplo.co',
          phone: '3001234567',
          documentId: '99887766',
          department: 'Cundinamarca',
          city: 'Bogotá',
          address: 'Calle 80 # 10-20',
          paymentMethod: 'wompi'
        },
        sampleCart,
        'sandbox'
      ),
      'cancelled'
    );

    const remaining = computeRemainingStockKg(COFFEE_CATALOG, [order, cancelled], {
      'fresno-altura': 20
    });
    // 20 kg override - 1 kg active order (cancelled ignored) = 19 kg
    expect(remaining['fresno-altura']).toBe(19);
  });
});
