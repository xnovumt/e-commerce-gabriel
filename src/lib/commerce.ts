import type { GrindOption, WeightGrams } from '../data/products';

export type MarketRegion = 'CO' | 'INTL';

export interface CartLine {
  productId: string;
  name: string;
  weightGrams: WeightGrams;
  weightLabel: string;
  grind: GrindOption;
  unitPriceCOP: number;
  unitPriceUSD: number;
  qty: number;
  maxStockKg: number;
}

export interface CartSummary {
  itemCount: number;
  totalKg: number;
  subtotal: number;
  shipping: number;
  total: number;
  currency: 'COP' | 'USD';
  exceedsFncExportLimit: boolean;
  exceedsStock: boolean;
}

// Regla oficial FNC: modalidad simplificada de exportación por courier (DHL/FedEx) hasta 50.4 kg de café tostado.
export const FNC_SIMPLIFIED_EXPORT_MAX_KG = 50.4;

const copFormat = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0
});

const usdFormat = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function formatMoney(amount: number, currency: 'COP' | 'USD'): string {
  if (!Number.isFinite(amount)) return currency === 'COP' ? '$0' : '$0.00';
  if (currency === 'COP') {
    return copFormat.format(Math.round(amount)).replace(/\s+/g, '');
  }
  return usdFormat.format(amount);
}

export function estimateShipping(region: MarketRegion, totalKg: number, subtotal: number): number {
  if (totalKg <= 0) return 0;
  if (region === 'CO') {
    // Envío nacional gratis desde $140.000 COP; tarifa base por peso en Colombia.
    if (subtotal >= 140000) return 0;
    return totalKg <= 1 ? 14000 : 14000 + Math.ceil(totalKg - 1) * 4500;
  }
  // Estimado courier internacional (DHL/FedEx) por tramos de peso en USD.
  if (totalKg <= 1) return 24;
  return 24 + Math.ceil(totalKg - 1) * 11;
}

export function calculateCartSummary(lines: CartLine[], region: MarketRegion): CartSummary {
  const currency: 'COP' | 'USD' = region === 'CO' ? 'COP' : 'USD';
  let itemCount = 0;
  let totalGrams = 0;
  let subtotal = 0;
  let exceedsStock = false;

  const weightByProduct = new Map<string, { grams: number; maxStockKg: number }>();

  for (const line of lines) {
    if (!Number.isInteger(line.qty) || line.qty <= 0) continue;
    itemCount += line.qty;
    const lineGrams = line.weightGrams * line.qty;
    totalGrams += lineGrams;
    const unitPrice = region === 'CO' ? line.unitPriceCOP : line.unitPriceUSD;
    subtotal += unitPrice * line.qty;

    const prev = weightByProduct.get(line.productId);
    weightByProduct.set(line.productId, {
      grams: (prev?.grams ?? 0) + lineGrams,
      maxStockKg: line.maxStockKg
    });
  }

  for (const entry of weightByProduct.values()) {
    if (entry.grams / 1000 > entry.maxStockKg) {
      exceedsStock = true;
      break;
    }
  }

  const totalKg = Math.round((totalGrams / 1000) * 100) / 100;
  const shipping = estimateShipping(region, totalKg, subtotal);
  const total = subtotal + shipping;
  const exceedsFncExportLimit = region === 'INTL' && totalKg > FNC_SIMPLIFIED_EXPORT_MAX_KG;

  return {
    itemCount,
    totalKg,
    subtotal,
    shipping,
    total,
    currency,
    exceedsFncExportLimit,
    exceedsStock
  };
}

export function buildOrderSummaryText(lines: CartLine[], region: MarketRegion): string {
  const summary = calculateCartSummary(lines, region);
  const itemLines = lines.map((l) => {
    const unit = region === 'CO' ? l.unitPriceCOP : l.unitPriceUSD;
    return `• ${l.qty}x ${l.name} (${l.weightLabel} · ${l.grind}) — ${formatMoney(unit * l.qty, summary.currency)}`;
  });

  const marketLabel = region === 'CO' ? 'Nacional (Colombia · Wompi/PSE)' : 'Exportación (Internacional · DHL/FedEx)';
  return [
    `Nuevo pedido Origen Tolima (${marketLabel}):`,
    ...itemLines,
    ``,
    `Peso total: ${summary.totalKg} kg`,
    `Envío estimado: ${summary.shipping === 0 ? 'Gratis' : formatMoney(summary.shipping, summary.currency)}`,
    `Total: ${formatMoney(summary.total, summary.currency)} ${summary.currency}`
  ].join('\n');
}
