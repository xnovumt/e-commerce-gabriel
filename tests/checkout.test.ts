import { describe, expect, it } from 'vitest';
import { generateOrderReference, validateCheckoutInput } from '../src/lib/checkout';
import type { CartLine } from '../src/lib/commerce';

const cart: CartLine[] = [
  {
    productId: 'fresno-altura',
    name: 'Fresno Altura',
    weightGrams: 500,
    weightLabel: '500 g',
    grind: 'Grano entero',
    unitPriceCOP: 58000,
    unitPriceUSD: 24,
    qty: 1,
    maxStockKg: 42
  }
];

describe('checkout validation', () => {
  it('validates a complete Colombia order', () => {
    const res = validateCheckoutInput(
      {
        region: 'CO',
        fullName: 'Laura Gómez',
        email: 'laura@ejemplo.com',
        phone: '3118332970',
        documentId: '1012345678',
        department: 'Tolima',
        city: 'Mariquita',
        address: 'Carrera 2 # 6-90',
        paymentMethod: 'wompi'
      },
      cart
    );
    expect(res.ok).toBe(true);
    expect(res.errors).toEqual({});
  });

  it('requires country and postal code for export orders', () => {
    const res = validateCheckoutInput(
      {
        region: 'INTL',
        fullName: 'John Smith',
        email: 'john@example.com',
        phone: '+1 555 234 5678',
        city: 'Miami',
        address: '123 Biscayne Blvd',
        paymentMethod: 'stripe'
      },
      cart
    );
    expect(res.ok).toBe(false);
    expect(res.errors.country).toBeDefined();
    expect(res.errors.postalCode).toBeDefined();
  });

  it('generates formatted order references', () => {
    const ref = generateOrderReference(new Date('2026-12-21T12:00:00Z'));
    expect(ref).toMatch(/^OT-20261221-[A-Z0-9]{4}$/);
  });
});
