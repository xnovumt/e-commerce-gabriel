export type WeightGrams = 250 | 500 | 1000;
export type GrindOption = 'Grano entero' | 'Espresso' | 'Prensa Francesa' | 'V60 / AeroPress';
export type RoastLevel = 'Claro' | 'Medio' | 'Medio-Alto';

export interface WeightVariant {
  weightGrams: WeightGrams;
  label: string;
  priceCOP: number;
  priceUSD: number;
}

export interface FlavorProfile {
  acidity: number; // 1-5
  body: number;    // 1-5
  sweetness: number; // 1-5
}

export interface CoffeeProduct {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  origin: string;
  altitude: string;
  process: string;
  variety: string;
  roast: RoastLevel;
  notes: string[];
  description: string;
  image: string;
  imageAlt: string;
  profile: FlavorProfile;
  stockKg: number;
  badge?: string;
  variants: WeightVariant[];
}

export const GRIND_OPTIONS: GrindOption[] = [
  'Grano entero',
  'Espresso',
  'Prensa Francesa',
  'V60 / AeroPress'
];

export const COFFEE_CATALOG: CoffeeProduct[] = [
  {
    id: 'fresno-altura',
    slug: 'fresno-altura',
    name: 'Fresno Altura · Cosecha Norte del Tolima',
    subtitle: 'Tueste fresco bajo pedido · Perfil dulce y limpio',
    origin: 'Fresno, Tolima',
    altitude: '1.650 – 1.800 msnm',
    process: 'Lavado tradicional',
    variety: 'Caturra & Castillo',
    roast: 'Medio',
    notes: ['Panela', 'Mandarina', 'Cacao dulce'],
    description:
      'Lote seleccionado de caficultores de altura en el norte del Tolima. Tostado en pequeños baches y empacado con válvula desgasificadora para preservar su aroma nacional e internacionalmente.',
    image: 'https://images.unsplash.com/photo-1559056199-641a0ac8b55e?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Bolsa de café de especialidad colombiano con granos tostados',
    profile: { acidity: 4, body: 3, sweetness: 5 },
    stockKg: 42,
    badge: 'Más vendido',
    variants: [
      { weightGrams: 250, label: '250 g', priceCOP: 32000, priceUSD: 14 },
      { weightGrams: 500, label: '500 g', priceCOP: 58000, priceUSD: 24 },
      { weightGrams: 1000, label: '1 kg', priceCOP: 108000, priceUSD: 44 }
    ]
  },
  {
    id: 'bourbon-rosado-microlote',
    slug: 'bourbon-rosado-microlote',
    name: 'Bourbon Rosado · Microlote de Especialidad',
    subtitle: 'Edición limitada · Alta complejidad floral',
    origin: 'Norte del Tolima',
    altitude: '1.850 msnm',
    process: 'Honey / Fermentación controlada',
    variety: 'Bourbon Rosado',
    roast: 'Claro',
    notes: ['Jazmín', 'Frutos rojos', 'Miel'],
    description:
      'Microlote de producción acotada para métodos filtrados (V60, Chemex, AeroPress). Acidez brillante y posgusto prolongado.',
    image: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Extracción artesanal de café de especialidad en método filtrado',
    profile: { acidity: 5, body: 3, sweetness: 4 },
    stockKg: 14,
    badge: 'Microlote',
    variants: [
      { weightGrams: 250, label: '250 g', priceCOP: 45000, priceUSD: 19 },
      { weightGrams: 500, label: '500 g', priceCOP: 84000, priceUSD: 35 },
      { weightGrams: 1000, label: '1 kg', priceCOP: 158000, priceUSD: 64 }
    ]
  },
  {
    id: 'reserva-espresso-casa',
    slug: 'reserva-espresso-casa',
    name: 'Reserva Espresso · Cuerpo & Caramelo',
    subtitle: 'Diseñado para espresso, moka italiana y bebidas con leche',
    origin: 'Líbano & Norte del Tolima',
    altitude: '1.550 – 1.700 msnm',
    process: 'Lavado',
    variety: 'Colombia & Tabi',
    roast: 'Medio-Alto',
    notes: ['Caramelo', 'Chocolate oscuro', 'Avellana'],
    description:
      'Extracción densa y crema persistente. Ideal tanto para máquinas domésticas como para cafeterías y restaurantes.',
    image: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Espresso recién extraído con crema densa y notas de caramelo',
    profile: { acidity: 2, body: 5, sweetness: 4 },
    stockKg: 65,
    variants: [
      { weightGrams: 250, label: '250 g', priceCOP: 30000, priceUSD: 13 },
      { weightGrams: 500, label: '500 g', priceCOP: 54000, priceUSD: 23 },
      { weightGrams: 1000, label: '1 kg', priceCOP: 102000, priceUSD: 41 }
    ]
  },
  {
    id: 'pack-degustacion-origen',
    slug: 'pack-degustacion-origen',
    name: 'Pack Degustación Origen Tolima (3 × 250 g)',
    subtitle: 'Tres perfiles de tueste para descubrir en casa o regalar',
    origin: 'Norte del Tolima',
    altitude: '1.550 – 1.850 msnm',
    process: 'Lavado & Honey',
    variety: 'Blend & Microlote',
    roast: 'Medio',
    notes: ['Panela', 'Frutos rojos', 'Cacao'],
    description:
      'Incluye nuestras tres referencias principales en bolsas individuales de 250 g con válvula unidireccional.',
    image: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1000&q=80',
    imageAlt: 'Granos de café colombiano tostados listos para empacar',
    profile: { acidity: 4, body: 4, sweetness: 5 },
    stockKg: 21,
    badge: 'Regalo / Export',
    variants: [
      { weightGrams: 500, label: '750 g (Pack)', priceCOP: 98000, priceUSD: 42 }
    ]
  }
];
