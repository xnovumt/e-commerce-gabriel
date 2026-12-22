import { describe, expect, it } from 'vitest';
import { COFFEE_CATALOG } from '../src/data/products';
import {
  FNC_SIMPLIFIED_EXPORT_MAX_KG,
  FREE_SHIPPING_THRESHOLD_COP,
  buildOrderSummaryText,
  calculateCartSummary,
  estimateShipping,
  formatMoney,
  getFreeShippingProgress,
  recommendCoffeeLot,
  type CartLine
} from '../src/lib/commerce';

const sampleLine: CartLine = {
  productId: 'fresno-altura',
  name: 'Fresno Altura',
  weightGrams: 500,
  weightLabel: '500 g',
  grind: 'Grano entero',
  unitPriceCOP: 58000,
  unitPriceUSD: 24,
  qty: 2,
  maxStockKg: 42
};

describe('commerce domain logic', () => {
  it('formats COP and USD cleanly', () => {
    expect(formatMoney(58000, 'COP')).toBe('$58.000');
    expect(formatMoney(24, 'USD')).toBe('$24.00');
    expect(formatMoney(Number.NaN, 'COP')).toBe('$0');
  });

  it('applies free national shipping at or above 140,000 COP', () => {
    expect(estimateShipping('CO', 1, 140000)).toBe(0);
    expect(estimateShipping('CO', 1, 58000)).toBe(14000);
    expect(estimateShipping('CO', 2, 116000)).toBe(18500);
  });

  it('calculates totals, weight, and stock limits accurately', () => {
    const summary = calculateCartSummary([sampleLine], 'CO');
    expect(summary.itemCount).toBe(2);
    expect(summary.totalKg).toBe(1);
    expect(summary.subtotal).toBe(116000);
    expect(summary.shipping).toBe(14000);
    expect(summary.total).toBe(130000);
    expect(summary.exceedsFncExportLimit).toBe(false);
    expect(summary.exceedsStock).toBe(false);
  });

  it('flags orders exceeding the 50.4 kg FNC simplified export cap', () => {
    const heavyOrder: CartLine = {
      ...sampleLine,
      weightGrams: 1000,
      weightLabel: '1 kg',
      qty: 51,
      maxStockKg: 100
    };
    const intl = calculateCartSummary([heavyOrder], 'INTL');
    expect(intl.totalKg).toBeGreaterThan(FNC_SIMPLIFIED_EXPORT_MAX_KG);
    expect(intl.exceedsFncExportLimit).toBe(true);

    const national = calculateCartSummary([heavyOrder], 'CO');
    expect(national.exceedsFncExportLimit).toBe(false);
  });

  it('flags when requested weight exceeds available stock', () => {
    const overStock: CartLine = {
      ...sampleLine,
      weightGrams: 1000,
      qty: 15,
      maxStockKg: 10
    };
    const summary = calculateCartSummary([overStock], 'CO');
    expect(summary.exceedsStock).toBe(true);
  });

  it('builds a complete WhatsApp/order summary text', () => {
    const text = buildOrderSummaryText([sampleLine], 'INTL');
    expect(text).toContain('Exportación');
    expect(text).toContain('Peso total: 1 kg');
    expect(text).toContain('$72.00 USD');
  });

  it('has valid catalog entries with unique slugs and positive pricing/stock', () => {
    const slugs = new Set<string>();
    for (const product of COFFEE_CATALOG) {
      expect(slugs.has(product.slug)).toBe(false);
      slugs.add(product.slug);
      expect(product.stockKg).toBeGreaterThan(0);
      expect(product.variants.length).toBeGreaterThan(0);
      for (const variant of product.variants) {
        expect(variant.priceCOP).toBeGreaterThan(0);
        expect(variant.priceUSD).toBeGreaterThan(0);
      }
    }
  });

  it('tracks national free-shipping progress and international FNC capacity', () => {
    const partial = getFreeShippingProgress(70000, 0.5, 'CO');
    expect(partial.mode).toBe('free_shipping');
    if (partial.mode === 'free_shipping') {
      expect(partial.thresholdCOP).toBe(FREE_SHIPPING_THRESHOLD_COP);
      expect(partial.remainingCOP).toBe(70000);
      expect(partial.percent).toBe(50);
      expect(partial.unlocked).toBe(false);
    }

    const unlocked = getFreeShippingProgress(150000, 1.5, 'CO');
    if (unlocked.mode === 'free_shipping') {
      expect(unlocked.remainingCOP).toBe(0);
      expect(unlocked.percent).toBe(100);
      expect(unlocked.unlocked).toBe(true);
    }

    const exportQuota = getFreeShippingProgress(0, 25.2, 'INTL');
    expect(exportQuota.mode).toBe('fnc_export');
    if (exportQuota.mode === 'fnc_export') {
      expect(exportQuota.percent).toBe(50);
      expect(exportQuota.remainingKg).toBe(25.2);
      expect(exportQuota.exceeded).toBe(false);
    }
  });

  it('recommends matching lots for all 4 taste/brew profiles', () => {
    expect(recommendCoffeeLot({ brew: 'regalo', taste: 'dulce' }).productId).toBe('pack-degustacion-origen');
    expect(recommendCoffeeLot({ brew: 'filtrado', taste: 'frutal' })).toMatchObject({
      productId: 'bourbon-rosado-microlote',
      grind: 'V60 / AeroPress'
    });
    expect(recommendCoffeeLot({ brew: 'espresso', taste: 'dulce' })).toMatchObject({
      productId: 'reserva-espresso-casa',
      grind: 'Espresso'
    });
    expect(recommendCoffeeLot({ brew: 'prensa', taste: 'dulce' })).toMatchObject({
      productId: 'fresno-altura',
      grind: 'Prensa Francesa'
    });
  });
});
