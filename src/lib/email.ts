import { convertFromPrices, formatMoney } from './commerce';
import type { OrderRecord } from './orders';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface WholesaleInquiry {
  businessName: string;
  contactName: string;
  email: string;
  phone: string;
  country: string;
  monthlyKg: number;
  frequency: 'quincenal' | 'mensual' | 'lote-exportacion';
  notes?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildOrderConfirmationEmail(order: OrderRecord): EmailMessage {
  const itemLines = order.items
    .map((item) => {
      const unit = convertFromPrices(item.unitPriceCOP, item.unitPriceUSD, order.currency);
      const lineTotal = formatMoney(unit * item.qty, order.currency);
      return `- ${item.qty}x ${item.name} (${item.weightLabel}, ${item.grind}): ${lineTotal}`;
    })
    .join('\n');

  const htmlRows = order.items
    .map((item) => {
      const unit = convertFromPrices(item.unitPriceCOP, item.unitPriceUSD, order.currency);
      const lineTotal = formatMoney(unit * item.qty, order.currency);
      return `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #e3d3be;">${escapeHtml(item.name)} (${escapeHtml(item.weightLabel)} · ${escapeHtml(item.grind)})</td>
        <td style="padding:8px 0;border-bottom:1px solid #e3d3be;text-align:center;">${item.qty}</td>
        <td style="padding:8px 0;border-bottom:1px solid #e3d3be;text-align:right;font-weight:600;">${escapeHtml(lineTotal)}</td>
      </tr>`;
    })
    .join('');

  const exportNote =
    order.region === 'INTL'
      ? 'Envío internacional bajo modalidad courier simplificada FNC (lote menor a 50.4 kg).'
      : 'Envío nacional desde Tolima, Colombia.';

  const totalFormatted = formatMoney(order.total, order.currency);
  const shippingFormatted =
    order.shipping === 0 ? 'Gratis' : formatMoney(order.shipping, order.currency);

  const text = [
    `Hola ${order.customer.fullName},`,
    '',
    `Confirmamos la recepción de tu pedido ${order.reference} en Origen Tolima.`,
    exportNote,
    '',
    'Detalle del pedido:',
    itemLines,
    '',
    `Envío: ${shippingFormatted}`,
    `Total: ${totalFormatted}`,
    `Destino: ${order.customer.address}, ${order.customer.city}`,
    '',
    'Tostamos tu lote bajo pedido para asegurar máxima frescura.',
    'Origen Tolima · Café de Especialidad'
  ].join('\n');

  const html = `
  <div style="font-family:Arial,sans-serif;background:#f5eadb;color:#3b281a;padding:24px;">
    <div style="max-width:560px;margin:0 auto;background:#fcf7ef;border:1px solid #e3d3be;border-radius:16px;padding:24px;">
      <p style="font-size:12px;letter-spacing:0.15em;text-transform:uppercase;color:#9c4a16;margin:0 0 8px;">Origen Tolima · Confirmación</p>
      <h1 style="font-size:22px;margin:0 0 12px;">Pedido ${escapeHtml(order.reference)}</h1>
      <p style="margin:0 0 16px;font-size:14px;">Hola <strong>${escapeHtml(order.customer.fullName)}</strong>, recibimos tu orden. ${escapeHtml(exportNote)}</p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
        <thead>
          <tr>
            <th style="text-align:left;padding-bottom:8px;border-bottom:2px solid #e3d3be;">Producto</th>
            <th style="text-align:center;padding-bottom:8px;border-bottom:2px solid #e3d3be;">Cant.</th>
            <th style="text-align:right;padding-bottom:8px;border-bottom:2px solid #e3d3be;">Total</th>
          </tr>
        </thead>
        <tbody>${htmlRows}</tbody>
      </table>
      <p style="margin:4px 0;font-size:13px;">Envío: <strong>${escapeHtml(shippingFormatted)}</strong></p>
      <p style="margin:4px 0 16px;font-size:16px;">Total: <strong>${escapeHtml(totalFormatted)}</strong></p>
      <p style="font-size:12px;color:#5c4838;margin:0;">Destino: ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)}</p>
    </div>
  </div>`.trim();

  return {
    to: order.customer.email,
    subject: `Confirmación de pedido ${order.reference} · Origen Tolima`,
    text,
    html
  };
}

export function buildWholesaleInquiryEmail(inquiry: WholesaleInquiry): EmailMessage {
  const subject = `Nueva solicitud B2B / Suscripción · ${inquiry.businessName} (${inquiry.monthlyKg} kg)`;
  const text = [
    `Negocio: ${inquiry.businessName}`,
    `Contacto: ${inquiry.contactName}`,
    `Correo: ${inquiry.email}`,
    `Teléfono/WhatsApp: ${inquiry.phone}`,
    `País destino: ${inquiry.country}`,
    `Volumen mensual estimado: ${inquiry.monthlyKg} kg`,
    `Frecuencia: ${inquiry.frequency}`,
    inquiry.notes ? `Notas: ${inquiry.notes}` : ''
  ]
    .filter(Boolean)
    .join('\n');

  const html = `<div style="font-family:Arial,sans-serif;color:#3b281a;">
    <h2>Solicitud B2B / Suscripción</h2>
    <p><strong>Negocio:</strong> ${escapeHtml(inquiry.businessName)}</p>
    <p><strong>Contacto:</strong> ${escapeHtml(inquiry.contactName)} (${escapeHtml(inquiry.email)} · ${escapeHtml(inquiry.phone)})</p>
    <p><strong>País:</strong> ${escapeHtml(inquiry.country)} · <strong>Volumen:</strong> ${inquiry.monthlyKg} kg/mes (${escapeHtml(inquiry.frequency)})</p>
    ${inquiry.notes ? `<p><strong>Notas:</strong> ${escapeHtml(inquiry.notes)}</p>` : ''}
  </div>`;

  return {
    to: 'ventas@origentolima.co',
    subject,
    text,
    html
  };
}
