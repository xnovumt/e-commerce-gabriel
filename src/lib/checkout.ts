import { calculateCartSummary, type CartLine, type CurrencyCode, type MarketRegion } from './commerce';
import type { PaymentGateway } from './payments';

export interface CheckoutInput {
  region: MarketRegion;
  currency?: CurrencyCode;
  fullName: string;
  email: string;
  phone: string;
  // Colombia fields
  documentId?: string;
  department?: string;
  city: string;
  address: string;
  // International export fields
  country?: string;
  postalCode?: string;
  paymentMethod: PaymentGateway;
  notes?: string;
}

export interface CheckoutValidationResult {
  ok: boolean;
  errors: Record<string, string>;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateCheckoutInput(
  input: CheckoutInput,
  cart: CartLine[]
): CheckoutValidationResult {
  const errors: Record<string, string> = {};

  if (cart.length === 0) {
    errors.cart = 'Tu pedido está vacío.';
  } else {
    const summary = calculateCartSummary(cart, input.region);
    if (summary.exceedsFncExportLimit) {
      errors.cart = 'El peso supera el límite FNC de 50.4 kg para exportación simplificada.';
    } else if (summary.exceedsStock) {
      errors.cart = 'La cantidad solicitada supera el stock disponible.';
    }
  }

  if (!input.fullName || input.fullName.trim().length < 3) {
    errors.fullName = 'Ingresa tu nombre completo.';
  }
  if (!input.email || !EMAIL_RE.test(input.email.trim())) {
    errors.email = 'Ingresa un correo electrónico válido.';
  }
  if (!input.phone || input.phone.replace(/\D/g, '').length < 7) {
    errors.phone = 'Ingresa un teléfono o WhatsApp válido.';
  }
  if (!input.city || input.city.trim().length < 2) {
    errors.city = 'Ingresa la ciudad de destino.';
  }
  if (!input.address || input.address.trim().length < 5) {
    errors.address = 'Ingresa la dirección completa de entrega.';
  }

  if (input.region === 'CO') {
    if (!input.documentId || input.documentId.trim().length < 5) {
      errors.documentId = 'Cédula o NIT requerido para facturación en Colombia.';
    }
    if (!input.department || input.department.trim().length < 2) {
      errors.department = 'Selecciona o escribe el departamento.';
    }
  } else {
    if (!input.country || input.country.trim().length < 2) {
      errors.country = 'Selecciona el país de destino.';
    }
    if (!input.postalCode || input.postalCode.trim().length < 3) {
      errors.postalCode = 'Código postal (ZIP) requerido para courier internacional.';
    }
  }

  return {
    ok: Object.keys(errors).length === 0,
    errors
  };
}

export function generateOrderReference(date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `OT-${y}${m}${d}-${rand}`;
}
