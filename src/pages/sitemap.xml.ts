import type { APIRoute } from 'astro';
import { COFFEE_CATALOG } from '../data/products';

export const GET: APIRoute = ({ site }) => {
  const baseUrl = (site?.toString() || 'https://e-commerce-gabriel.vercel.app').replace(/\/$/, '');
  const paths = [
    '/',
    '/origen',
    '/exportacion',
    '/suscripciones',
    '/privacidad',
    '/terminos',
    ...COFFEE_CATALOG.map((p) => `/cafe/${p.slug}`)
  ];

  const urls = paths
    .map((path) => `  <url><loc>${baseUrl}${path}</loc></url>`)
    .join('\n');

  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(body, {
    headers: {
      'Content-Type': 'application/xml; charset=utf-8'
    }
  });
};
