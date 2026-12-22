import type { GrindOption, WeightGrams } from '../data/products';

export type MarketRegion = 'CO' | 'INTL';
export type CurrencyCode = 'COP' | 'USD' | 'EUR' | 'BTC';

// Tasas de referencia para visualización inmediata (listo para conectar oracle/API en producción).
export const CURRENCY_RATES = {
  USD_TO_EUR: 0.92,
  USD_TO_BTC: 1 / 95000,
  COP_PER_USD: 4200
} as const;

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
  currency: CurrencyCode;
  exceedsFncExportLimit: boolean;
  exceedsStock: boolean;
}

// Regla oficial FNC: modalidad simplificada de exportación por courier (DHL/FedEx) hasta 50.4 kg de café tostado.
export const FNC_SIMPLIFIED_EXPORT_MAX_KG = 50.4;
export const FREE_SHIPPING_THRESHOLD_COP = 140000;

export type TasteProfileChoice = 'dulce' | 'frutal' | 'intenso' | 'descubrir';
export type BrewChoice = 'filtrado' | 'espresso' | 'prensa' | 'regalo';

export type ShippingProgress =
  | {
      mode: 'free_shipping';
      thresholdCOP: number;
      remainingCOP: number;
      percent: number;
      unlocked: boolean;
    }
  | {
      mode: 'fnc_export';
      limitKg: number;
      usedKg: number;
      remainingKg: number;
      percent: number;
      exceeded: boolean;
    };

export function getFreeShippingProgress(
  subtotalCOP: number,
  totalKg: number,
  region: MarketRegion
): ShippingProgress {
  if (region === 'INTL') {
    const safeKg = Math.max(0, Number.isFinite(totalKg) ? totalKg : 0);
    return {
      mode: 'fnc_export',
      limitKg: FNC_SIMPLIFIED_EXPORT_MAX_KG,
      usedKg: safeKg,
      remainingKg: Math.max(0, Number((FNC_SIMPLIFIED_EXPORT_MAX_KG - safeKg).toFixed(2))),
      percent: Math.min(100, Math.round((safeKg / FNC_SIMPLIFIED_EXPORT_MAX_KG) * 100)),
      exceeded: safeKg > FNC_SIMPLIFIED_EXPORT_MAX_KG
    };
  }

  const safeCop = Math.max(0, Number.isFinite(subtotalCOP) ? subtotalCOP : 0);
  return {
    mode: 'free_shipping',
    thresholdCOP: FREE_SHIPPING_THRESHOLD_COP,
    remainingCOP: Math.max(0, FREE_SHIPPING_THRESHOLD_COP - safeCop),
    percent: Math.min(100, Math.round((safeCop / FREE_SHIPPING_THRESHOLD_COP) * 100)),
    unlocked: safeCop >= FREE_SHIPPING_THRESHOLD_COP && safeCop > 0
  };
}

export function recommendCoffeeLot(prefs: {
  brew: BrewChoice;
  taste: TasteProfileChoice;
}): { productId: string; grind: GrindOption; reason: string } {
  const grindMap: Record<BrewChoice, GrindOption> = {
    filtrado: 'V60 / AeroPress',
    espresso: 'Espresso',
    prensa: 'Prensa Francesa',
    regalo: 'Grano entero'
  };

  if (prefs.brew === 'regalo' || prefs.taste === 'descubrir') {
    return {
      productId: 'pack-degustacion-origen',
      grind: 'Grano entero',
      reason: 'Incluye nuestros 3 perfiles principales (3 × 250 g) para comparar origen, proceso y tueste.'
    };
  }

  if (prefs.taste === 'frutal') {
    return {
      productId: 'bourbon-rosado-microlote',
      grind: grindMap[prefs.brew],
      reason: 'Microlote honey de altura con notas florales de jazmín, frutos rojos y miel.'
    };
  }

  if (prefs.taste === 'intenso' || prefs.brew === 'espresso') {
    return {
      productId: 'reserva-espresso-casa',
      grind: grindMap[prefs.brew],
      reason: 'Cuerpo denso, crema persistente y notas dulces a caramelo y chocolate oscuro.'
    };
  }

  return {
    productId: 'fresno-altura',
    grind: grindMap[prefs.brew],
    reason: 'Nuestro lote insignia balanceado: panela, mandarina y cacao dulce para cada día.'
  };
}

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

const eurFormat = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

export function convertFromPrices(
  priceCOP: number,
  priceUSD: number,
  currency: CurrencyCode
): number {
  if (currency === 'COP') return priceCOP;
  if (currency === 'USD') return priceUSD;
  if (currency === 'EUR') return Number((priceUSD * CURRENCY_RATES.USD_TO_EUR).toFixed(2));
  return Number((priceUSD * CURRENCY_RATES.USD_TO_BTC).toFixed(6));
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  if (!Number.isFinite(amount)) {
    if (currency === 'COP') return '$0';
    if (currency === 'BTC') return '₿0.00000';
    if (currency === 'EUR') return '€0.00';
    return '$0.00';
  }
  if (currency === 'COP') {
    return copFormat.format(Math.round(amount)).replace(/\s+/g, '');
  }
  if (currency === 'EUR') {
    return eurFormat.format(amount);
  }
  if (currency === 'BTC') {
    return `₿${amount.toFixed(5)}`;
  }
  return usdFormat.format(amount);
}

export function estimateShipping(
  region: MarketRegion,
  totalKg: number,
  subtotal: number,
  currency?: CurrencyCode
): number {
  if (totalKg <= 0) return 0;
  const activeCurrency: CurrencyCode = currency ?? (region === 'CO' ? 'COP' : 'USD');

  const baseShippingCOP =
    subtotal >= 140000 && activeCurrency === 'COP'
      ? 0
      : totalKg <= 1
        ? 14000
        : 14000 + Math.ceil(totalKg - 1) * 4500;

  const baseShippingUSD = totalKg <= 1 ? 24 : 24 + Math.ceil(totalKg - 1) * 11;

  if (region === 'CO') {
    if (activeCurrency === 'COP') return baseShippingCOP;
    const approxUsd =
      baseShippingCOP === 0 ? 0 : Number((baseShippingCOP / CURRENCY_RATES.COP_PER_USD).toFixed(2));
    return convertFromPrices(baseShippingCOP, approxUsd, activeCurrency);
  }

  const approxCop = Math.round(baseShippingUSD * CURRENCY_RATES.COP_PER_USD);
  return convertFromPrices(approxCop, baseShippingUSD, activeCurrency);
}

export function calculateCartSummary(
  lines: CartLine[],
  region: MarketRegion,
  currency?: CurrencyCode
): CartSummary {
  const activeCurrency: CurrencyCode = currency ?? (region === 'CO' ? 'COP' : 'USD');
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
    const unitPrice = convertFromPrices(line.unitPriceCOP, line.unitPriceUSD, activeCurrency);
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
  const shipping = estimateShipping(region, totalKg, subtotal, activeCurrency);
  const total = activeCurrency === 'BTC' ? Number((subtotal + shipping).toFixed(6)) : Number((subtotal + shipping).toFixed(2));
  const exceedsFncExportLimit = region === 'INTL' && totalKg > FNC_SIMPLIFIED_EXPORT_MAX_KG;

  return {
    itemCount,
    totalKg,
    subtotal,
    shipping,
    total,
    currency: activeCurrency,
    exceedsFncExportLimit,
    exceedsStock
  };
}

export function buildOrderSummaryText(
  lines: CartLine[],
  region: MarketRegion,
  currency?: CurrencyCode
): string {
  const summary = calculateCartSummary(lines, region, currency);
  const itemLines = lines.map((l) => {
    const unit = convertFromPrices(l.unitPriceCOP, l.unitPriceUSD, summary.currency);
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
