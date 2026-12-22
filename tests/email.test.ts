import { describe, expect, it } from 'vitest';
import { buildOrderConfirmationEmail, buildWholesaleInquiryEmail } from '../src/lib/email';
import { createOrderFromCheckout } from '../src/lib/orders';

describe('transactional email templates', () => {
  it('renders order confirmation with export FNC note and escaped customer data', () => {
    const order = createOrderFromCheckout(
      'OT-20261221-5555',
      {
        region: 'INTL',
        fullName: 'Claire <Demo>',
        email: 'claire@example.com',
        phone: '+3312345678',
        country: 'Francia',
        postalCode: '75001',
        city: 'París',
        address: '10 Rue de Rivoli',
        paymentMethod: 'stripe'
      },
      [
        {
          productId: 'fresno-altura',
          name: 'Fresno Altura',
          weightGrams: 500,
          weightLabel: '500 g',
          grind: 'Grano entero',
          unitPriceCOP: 68000,
          unitPriceUSD: 22,
          qty: 1,
          maxStockKg: 42
        }
      ]
    );

    const email = buildOrderConfirmationEmail(order);
    expect(email.to).toBe('claire@example.com');
    expect(email.subject).toContain('OT-20261221-5555');
    expect(email.text).toContain('50.4 kg');
    expect(email.html).toContain('Claire &lt;Demo&gt;');
  });

  it('renders B2B wholesale inquiry email', () => {
    const msg = buildWholesaleInquiryEmail({
      businessName: 'Café Central',
      contactName: 'Sofía',
      email: 'sofia@cafecentral.co',
      phone: '3115556677',
      country: 'Colombia',
      monthlyKg: 25,
      frequency: 'mensual'
    });
    expect(msg.subject).toContain('Café Central');
    expect(msg.text).toContain('25 kg');
  });
});
