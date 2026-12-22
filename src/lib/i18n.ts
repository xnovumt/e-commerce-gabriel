export type LangCode = 'es' | 'en';

export const LANG_STORAGE_KEY = 'origen_tolima_lang_v1';

export function detectDeviceLanguage(
  browserLanguages?: readonly string[],
  fallback: LangCode = 'es'
): LangCode {
  if (!browserLanguages || browserLanguages.length === 0) return fallback;

  let sawAnyLocale = false;
  for (const raw of browserLanguages) {
    if (!raw || typeof raw !== 'string') continue;
    const primary = raw.trim().toLowerCase().split(/[-_]/)[0];
    if (!primary) continue;
    sawAnyLocale = true;
    if (primary === 'es') return 'es';
    if (primary === 'en') return 'en';
  }

  return sawAnyLocale ? 'en' : fallback;
}

export function resolveInitialLanguage(
  savedPref: string | null | undefined,
  browserLanguages?: readonly string[]
): LangCode {
  if (savedPref === 'es' || savedPref === 'en') return savedPref;
  return detectDeviceLanguage(browserLanguages, 'es');
}

export function getActiveLanguage(): LangCode {
  if (typeof window === 'undefined') return 'es';
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    const navLangs =
      Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : navigator.language
          ? [navigator.language]
          : [];
    return resolveInitialLanguage(saved, navLangs);
  } catch {
    return 'es';
  }
}

export function t(
  lang: LangCode,
  key: string,
  vars?: Record<string, string | number>
): string {
  const dict = TRANSLATIONS[lang] ?? TRANSLATIONS.es;
  let template = dict[key] ?? TRANSLATIONS.es[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      template = template.replaceAll(`{${name}}`, String(value));
    }
  }
  return template;
}

export const GRIND_I18N_KEYS: Record<string, string> = {
  'Grano entero': 'grind.whole',
  Espresso: 'grind.espresso',
  'Prensa Francesa': 'grind.frenchPress',
  'V60 / AeroPress': 'grind.v60'
};

export function translateGrind(grind: string, lang: LangCode): string {
  const key = GRIND_I18N_KEYS[grind];
  return key ? t(lang, key) : grind;
}

export function applyPageTranslations(lang: LangCode, root: ParentNode = document): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = lang;

  const titleKey = document.body?.dataset?.pageTitleI18n;
  if (titleKey && TRANSLATIONS[lang][titleKey]) {
    document.title = t(lang, titleKey);
  }

  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((el) => {
    const key = el.dataset.i18n;
    if (key) el.textContent = t(lang, key);
  });

  root.querySelectorAll<HTMLElement>('[data-i18n-html]').forEach((el) => {
    const key = el.dataset.i18nHtml;
    if (key) el.innerHTML = t(lang, key);
  });

  root.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-i18n-placeholder]').forEach((el) => {
    const key = el.dataset.i18nPlaceholder;
    if (key) el.placeholder = t(lang, key);
  });

  root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((el) => {
    const key = el.dataset.i18nAria;
    if (key) el.setAttribute('aria-label', t(lang, key));
  });

  root.querySelectorAll<HTMLButtonElement>('[data-lang-btn]').forEach((btn) => {
    const active = btn.dataset.langBtn === lang;
    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    btn.className = active
      ? 'px-1.5 sm:px-2 py-0.5 rounded-full font-extrabold text-[10px] sm:text-[11px] bg-[var(--color-gold-roast)] text-[var(--color-ink)] transition-colors cursor-pointer'
      : 'px-1.5 sm:px-2 py-0.5 rounded-full font-semibold text-[10px] sm:text-[11px] text-[#f5eadb] hover:text-white transition-colors cursor-pointer';
  });
}

export function setActiveLanguage(lang: LangCode): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
  applyPageTranslations(lang);
  window.dispatchEvent(new CustomEvent('ot:lang-change', { detail: { lang } }));
}

export const TRANSLATIONS: Record<LangCode, Record<string, string>> = {
  es: {
    // Page titles
    'title.home': 'Origen Tolima · Café de Especialidad | Venta Nacional y Exportación',
    'title.origen': 'Origen y Crónicas · Origen Tolima',
    'title.checkout': 'Finalizar Pedido · Origen Tolima',
    'title.export': 'Exportación y Reglas · Origen Tolima',
    'title.subscriptions': 'Suscripciones y Mayoristas B2B · Origen Tolima',
    'title.privacy': 'Política de Privacidad · Origen Tolima',
    'title.terms': 'Términos, Retracto y Envíos · Origen Tolima',
    'title.admin': 'Panel de Control · Origen Tolima',

    // Layout: Topbar, Header, Dock, Footer
    'topbar.tagline': 'Fresca y atemporal · Envíos Colombia y Exportación',
    'topbar.marketAria': 'Mercado y moneda',
    'topbar.currencySr': 'Moneda',
    'topbar.currencyAria': 'Seleccionar moneda',
    'topbar.langAria': 'Seleccionar idioma',
    'nav.catalog': 'Catálogo',
    'nav.origin': 'Origen',
    'nav.export': 'Exportación',
    'nav.b2b': 'B2B',
    'nav.subscriptions': 'Suscripciones',
    'nav.admin': 'Admin',
    'nav.cup': 'Tu Taza',
    'nav.cupAria': 'Abrir tu taza de pedido',
    'dock.export': 'Exportar',
    'dock.cupShort': 'Taza',
    'footer.location': 'Tolima, Colombia · Nacional & Exportación',
    'footer.whatsapp': 'Hablar por WhatsApp',
    'footer.privacy': 'Privacidad',
    'footer.terms': 'Términos',
    'footer.madeBy': 'Hecho by',

    // Cart Drawer
    'cart.dialogAria': 'Resumen de pedido',
    'cart.title': 'Tu Pedido',
    'cart.close': 'Cerrar',
    'cart.empty': 'Tu pedido está vacío. Elige una presentación en el catálogo.',
    'cart.weight': 'Peso total',
    'cart.shipping': 'Envío estimado',
    'cart.free': 'Gratis',
    'cart.total': 'Total',
    'cart.checkoutBtn': 'Confirmar / Enviar Orden',
    'cart.marketCO': 'Envío Nacional · Colombia ({currency})',
    'cart.marketINTL': 'Exportación · Internacional ({currency} · DHL / FedEx)',
    'cart.progressUnlocked': 'Envío nacional gratis desbloqueado (Colombia)',
    'cart.progressRemaining': 'Te faltan {amount} para envío gratis en Colombia',
    'cart.fncExceeded': 'Excede cupo FNC ({used} / {limit} kg)',
    'cart.fncQuota': 'Cupo exportación simplificada FNC: {used} / {limit} kg',
    'cart.alertFnc': 'Supera el límite FNC de {limit} kg para exportación simplificada por envío. Reduce la cantidad o divide la orden.',
    'cart.alertStock': 'La cantidad solicitada supera el stock disponible en kilogramos.',
    'cart.noteCO': 'Pasarela objetivo: Wompi (Nequi, PSE, Tarjeta) o Bitcoin/Lightning.',
    'cart.noteINTL': 'Pasarela objetivo: Stripe / PayPal / Bitcoin (Lightning) + guía DHL/FedEx.',

    // Home Hero
    'hero.eyebrow': 'Fresca y atemporal · Tueste de Origen',
    'hero.subtitleHtml': 'Granos de altura tostados bajo pedido. Compra directa en <strong>Colombia (COP)</strong> o exportación por courier hasta <strong>50.4 kg (USD / EUR / BTC)</strong>.',
    'hero.starLot': 'Lote estrella',
    'hero.from': 'Desde ',
    'hero.buy': 'Comprar',
    'hero.explore': 'Explorar Lotes',
    'hero.export': 'Exportación',

    // Quiz
    'quiz.eyebrow': 'Tueste semanal bajo pedido · Recomendador rápido',
    'quiz.title': 'Encuentra tu grano en 2 toques',
    'quiz.step1': '1. ¿Cómo lo preparas?',
    'quiz.brew.filtrado': 'Filtrado (V60/AeroPress)',
    'quiz.brew.espresso': 'Espresso / Moka',
    'quiz.brew.prensa': 'Prensa Francesa',
    'quiz.brew.regalo': 'Para Regalar',
    'quiz.step2': '2. ¿Qué perfil prefieres?',
    'quiz.taste.dulce': 'Dulce y balanceado',
    'quiz.taste.frutal': 'Frutal y floral',
    'quiz.taste.intenso': 'Intenso y chocolate',
    'quiz.taste.descubrir': 'Probar los 3',
    'quiz.resultLabel': 'Tu lote ideal',
    'quiz.addBtn': 'Añadir a tu taza',
    'quiz.reason.pack': 'Incluye nuestros 3 perfiles principales (3 × 250 g) para comparar origen, proceso y tueste.',
    'quiz.reason.frutal': 'Microlote honey de altura con notas florales de jazmín, frutos rojos y miel.',
    'quiz.reason.intenso': 'Cuerpo denso, crema persistente y notas dulces a caramelo y chocolate oscuro.',
    'quiz.reason.dulce': 'Nuestro lote insignia balanceado: panela, mandarina y cacao dulce para cada día.',

    // Catalog & Products
    'catalog.eyebrow': 'Catálogo en Grano & Molido',
    'catalog.title': 'Cosechas Seleccionadas',
    'catalog.filterAria': 'Filtrar por tueste',
    'catalog.filterAll': 'Todos',
    'catalog.filterLight': 'Tueste Claro',
    'catalog.filterMedium': 'Tueste Medio',
    'catalog.filterMedDark': 'Medio-Alto',
    'catalog.batch': 'LOTE',
    'catalog.acidity': 'Acidez',
    'catalog.body': 'Cuerpo',
    'catalog.sweetness': 'Dulzor',
    'catalog.weight': 'Presentación',
    'catalog.grind': 'Molienda',
    'catalog.stock': 'Stock:',
    'catalog.add': '+ Añadir',
    'catalog.addLong': '+ Añadir al pedido',

    'grind.whole': 'Grano entero',
    'grind.espresso': 'Espresso',
    'grind.frenchPress': 'Prensa Francesa',
    'grind.v60': 'V60 / AeroPress',

    'badge.Más vendido': 'Más vendido',
    'badge.Microlote': 'Microlote',
    'badge.Regalo / Export': 'Regalo / Export',

    'roast.Claro': 'Claro',
    'roast.Medio': 'Medio',
    'roast.Medio-Alto': 'Medio-Alto',

    'product.fresno-altura.desc': 'Lote seleccionado de caficultores de altura en el norte del Tolima. Tostado en pequeños baches y empacado con válvula desgasificadora para preservar su aroma nacional e internacionalmente.',
    'product.fresno-altura.process': 'Lavado tradicional',
    'product.bourbon-rosado-microlote.desc': 'Microlote de producción acotada para métodos filtrados (V60, Chemex, AeroPress). Acidez brillante y posgusto prolongado.',
    'product.bourbon-rosado-microlote.process': 'Honey / Fermentación controlada',
    'product.reserva-espresso-casa.desc': 'Extracción densa y crema persistente. Ideal tanto para máquinas domésticas como para cafeterías y restaurantes.',
    'product.reserva-espresso-casa.process': 'Lavado',
    'product.pack-degustacion-origen.desc': 'Incluye nuestras tres referencias principales en bolsas individuales de 250 g con válvula unidireccional.',
    'product.pack-degustacion-origen.process': 'Lavado & Honey',

    'note.Panela': 'Panela',
    'note.Mandarina': 'Mandarina',
    'note.Cacao dulce': 'Cacao dulce',
    'note.Jazmín': 'Jazmín',
    'note.Frutos rojos': 'Frutos rojos',
    'note.Miel': 'Miel',
    'note.Caramelo': 'Caramelo',
    'note.Chocolate oscuro': 'Chocolate oscuro',
    'note.Avellana': 'Avellana',
    'note.Cacao': 'Cacao',

    // Origin & Logistics strip
    'strip.01.eyebrow': '01 · Frescura',
    'strip.01.title': 'Tueste bajo pedido',
    'strip.01.desc': 'Empacado en bolsa con válvula desgasificadora sin almacenamiento prolongado.',
    'strip.02.eyebrow': '02 · Colombia',
    'strip.02.title': 'Envío nacional',
    'strip.02.desc': 'Despacho a todo el país y envío gratis desde $140.000 COP.',
    'strip.03.eyebrow': '03 · Mundo',
    'strip.03.title': 'Exportación FNC',
    'strip.03.desc': 'Modalidad simplificada por courier autorizado hasta 50.4 kg por guía.',

    // PDP
    'pdp.back': '← Volver al catálogo',
    'pdp.variety': 'Variedad',
    'pdp.process': 'Proceso',
    'pdp.roast': 'Tueste',
    'pdp.available': 'Disponible',
    'pdp.tastingNotes': 'Notas de cata',
    'pdp.unitPrice': 'Precio unitario',
    'pdp.exportNote': 'Empacado con válvula desgasificadora. Envíos nacionales en Colombia (Wompi/PSE) y exportación simplificada FNC hasta 50.4 kg vía DHL/FedEx.',

    // Checkout & Bitcoin Panel
    'co.back': '← Seguir comprando',
    'co.title': 'Finalizar Pedido',
    'co.subtitleCO': 'Despacho Nacional (Colombia · {currency}) · Wompi / BTC',
    'co.subtitleINTL': 'Exportación Simplificada FNC (Internacional · {currency}) · DHL / FedEx',
    'co.step1': '1. Datos de contacto',
    'co.fullName': 'Nombre completo *',
    'co.fullNamePh': 'Ej. Camila Rodríguez',
    'co.email': 'Correo electrónico *',
    'co.emailPh': 'tu@correo.com',
    'co.phone': 'Teléfono / WhatsApp *',
    'co.step2': '2. Dirección de entrega',
    'co.documentId': 'Cédula o NIT (Factura DIAN) *',
    'co.documentIdPh': 'Ej. 1012345678',
    'co.department': 'Departamento *',
    'co.departmentPh': 'Ej. Tolima / Cundinamarca',
    'co.country': 'País de destino *',
    'co.countryUS': 'Estados Unidos (FDA Prior Notice)',
    'co.countryCA': 'Canadá',
    'co.countryES': 'España',
    'co.countryUK': 'Reino Unido',
    'co.countryDE': 'Alemania',
    'co.countryOther': 'Otro país',
    'co.postalCode': 'Código Postal (ZIP) *',
    'co.city': 'Ciudad *',
    'co.cityPh': 'Ciudad',
    'co.address': 'Dirección completa *',
    'co.addressPh': 'Calle, número, apto / barrio',
    'co.notes': 'Notas de entrega o tueste (opcional)',
    'co.notesPh': 'Ej. Dejar en portería / método de preparación',
    'co.step3': '3. Método de pago',
    'co.submitBtn': 'Generar Orden de Compra',
    'co.summaryTitle': 'Resumen del Pedido',
    'co.emptyCart': 'Tu taza de pedido está vacía.',
    'co.payWompi': 'Wompi (Nequi, PSE, Tarjeta COP)',
    'co.payStripe': 'Tarjeta Internacional (Stripe {currency})',
    'co.payPayPal': 'PayPal ({currency})',
    'co.payBtc': 'Bitcoin / Lightning (BTC)',
    'co.receiptEyebrow': 'Orden Registrada (Pre-pasarela)',
    'co.receiptWhatsApp': 'Enviar respaldo por WhatsApp',
    'co.receiptOrder': 'Orden {ref}',
    'co.receiptDetail': 'Total: {total} {currency} · Pasarela: {gateway} ({mode}) · Correo preparado para {email}.',
    'co.receiptBtcSettled': 'Pago Bitcoin (Sandbox) confirmado: ₿{btc} ({sats}). La orden {ref} ya aparece como PAGADO en /admin.',
    'btc.eyebrow': 'Bitcoin · Lightning & On-Chain',
    'btc.titleDefault': 'Factura BTC',
    'btc.copy': 'Copiar',
    'btc.copied': '¡Copiado!',
    'btc.openWallet': 'Abrir Wallet',
    'btc.statusLabel': 'Estado:',
    'btc.statusPending': 'Esperando pago',
    'btc.statusConfirmed': 'Pago BTC confirmado',
    'btc.statusExpired': 'Factura expirada',
    'btc.paidTag': 'PAGADO',
    'btc.sandboxNoteHtml': 'Modo <strong>Sandbox (Testnet)</strong>: dirección de prueba sin fondos reales hasta conectar tus credenciales de BTCPay Server u OpenNode en Vercel.',
    'btc.simulateBtn': 'Simular confirmación de pago BTC (Sandbox)',
    'btc.rateNote': 'Tasa BTC/USD {source}: ${rate} (bloqueada 15 min)',
    'btc.rateLive': 'en vivo',
    'btc.rateFallback': 'referencia',

    // Export page
    'exp.eyebrow': 'Guía Operativa y Legal',
    'exp.titleHtml': 'Qué se puede y qué no en <span class="whitespace-nowrap">e-commerce</span> de café',
    'exp.subtitle': 'Resumen técnico y normativo basado en el procedimiento simplificado de la Federación Nacional de Cafeteros (FNC) y referentes colombianos como Pergamino, Devoción y Café Quindío.',
    'exp.canBadge': 'Lo que SÍ se puede',
    'exp.can1': '• <strong>Venta nacional sin registro exportador:</strong> envíos por transportadora local y pagos en COP con Wompi (Nequi, PSE, tarjeta), Mercado Pago o PayU.',
    'exp.can2': '• <strong>Exportación simplificada hasta 50.4 kg por guía:</strong> café tostado (grano o molido) por couriers autorizados FNC (<strong>DHL Express</strong> o <strong>FedEx</strong>).',
    'exp.can3': '• <strong>Registro gratuito en Arcafé (FNC):</strong> con Cámara de Comercio, RUT exportador DIAN y certificación bancaria.',
    'exp.can4': '• <strong>Pagos internacionales:</strong> cobro en USD mediante Stripe, PayPal, dLocal o Bitcoin / Lightning.',
    'exp.cantBadge': 'Lo que NO se puede',
    'exp.cant1': '• <strong>No</strong> despachar café comercial al exterior sin registro de exportador en Arcafé ni sin anunciar el envío y pagar la contribución cafetera en el Portal Cafetero.',
    'exp.cant2': '• <strong>No</strong> enviar a EE. UU. sin <strong>FDA Prior Notice</strong>, registro de planta tostadora y etiqueta en inglés con peso en oz/lb.',
    'exp.cant3': '• <strong>No</strong> superar 50.4 kg por guía bajo la modalidad simplificada (requiere exportación ordinaria).',
    'exp.cant4': '• <strong>No</strong> usar pasarelas locales solo en COP para tarjetas extranjeras.',

    // Subscriptions & B2B
    'sub.eyebrow': 'Recurrencia y Mayoristas',
    'sub.title': 'Suscripciones y Suministro B2B',
    'sub.subtitle': 'Tueste fresco programado cada 15 o 30 días para tu casa, oficina, cafetería o restaurante, y lotes de exportación desde el norte del Tolima.',
    'sub.c1.tag': 'Hogar · Quincenal',
    'sub.c1.title': '1 kg al mes (2 × 500 g)',
    'sub.c1.desc': 'Ideal para consumo diario en métodos filtrados o espresso. 10% de descuento frente a compra unitaria.',
    'sub.c2.tag': 'Oficinas & Cafés',
    'sub.c2.title': '5 kg – 25 kg / mes',
    'sub.c2.desc': 'Molienda o grano entero bajo curva personalizada de tueste y despacho programado en Colombia.',
    'sub.c3.tag': 'B2B Exportación',
    'sub.c3.title': 'Hasta 50.4 kg FNC / lote',
    'sub.c3.desc': 'Envíos recurrentes vía DHL/FedEx con certificado de origen, ficha técnica y factura comercial de exportación.',
    'sub.formTitle': 'Solicitar cotización o plan',
    'sub.ph.business': 'Nombre de cafetería, empresa o tuyo *',
    'sub.ph.contact': 'Persona de contacto *',
    'sub.ph.email': 'Correo electrónico *',
    'sub.ph.phone': 'WhatsApp / Teléfono *',
    'sub.ph.country': 'País de destino *',
    'sub.ph.kg': 'Kg estimados por mes *',
    'sub.opt.biweekly': 'Entrega quincenal',
    'sub.opt.monthly': 'Entrega mensual',
    'sub.opt.export': 'Lote de exportación FNC',
    'sub.ph.notes': 'Perfil de tueste o notas adicionales...',
    'sub.submit': 'Enviar solicitud por WhatsApp',
    'sub.feedback': 'Solicitud preparada ({subject}). Abriendo WhatsApp...',

    // Legal pages
    'priv.eyebrow': 'Marco Legal Colombia · Ley 1581 de 2012',
    'priv.title': 'Política de Tratamiento de Datos Personales',
    'priv.p1': 'En cumplimiento de la <strong>Ley 1581 de 2012</strong> y el Decreto 1377 de 2013 de la República de Colombia, <strong>Origen Tolima</strong> informa a sus clientes nacionales e internacionales que los datos personales suministrados durante el proceso de compra, suscripción o solicitud de exportación serán tratados únicamente para:',
    'priv.li1': 'Procesar pedidos, facturación electrónica, pagos a través de pasarelas autorizadas (Wompi, Stripe, PayPal o BTCPay/OpenNode) y envíos nacionales o internacionales.',
    'priv.li2': 'Emitir documentación aduanera y de exportación simplificada ante operadores logísticos cuando aplique.',
    'priv.li3': 'Enviar confirmaciones de tueste, guías de rastreo y soporte postventa.',
    'priv.h2': 'Derechos del Titular',
    'priv.p2': 'Como titular puedes conocer, actualizar, rectificar o solicitar la supresión de tus datos enviando un mensaje a nuestros canales oficiales de atención en Colombia. Origen Tolima no almacena datos completos de tarjetas de crédito ni credenciales bancarias en sus servidores.',

    'terms.eyebrow': 'Condiciones Comerciales',
    'terms.title': 'Términos de Venta, Retracto y Exportación',
    'terms.h1': '1. Tueste fresco y tiempos de despacho',
    'terms.p1': 'Nuestros lotes se tuestan y empacan bajo pedido en el Tolima para garantizar frescura. Los pedidos nacionales se despachan entre 24 y 48 horas hábiles; los envíos internacionales se entregan al courier dentro de 2 a 3 días hábiles.',
    'terms.h2': '2. Exportación simplificada FNC (hasta 50.4 kg)',
    'terms.p2': 'Los pedidos internacionales de café tostado de hasta <strong>50.4 kg</strong> por envío se tramitan bajo la modalidad simplificada para pequeños exportadores de la Federación Nacional de Cafeteros (FNC) vía DHL o FedEx. Los impuestos locales de importación o aranceles en el país de destino corren por cuenta del comprador salvo pacto distinto en cotización B2B.',
    'terms.h3': '3. Derecho de retracto y garantías (Ley 1480 de Colombia)',
    'terms.p3': 'Al ser un producto alimenticio perecedero tostado bajo pedido, las devoluciones aplican por error en el despacho, daño en el empaque durante el transporte o defecto de calidad reportado dentro de los 5 días hábiles siguientes a la entrega, con reemplazo del lote o reembolso total.',

    // Admin
    'adm.eyebrow': 'Operación Interna · Gabriel',
    'adm.title': 'Panel de Pedidos e Inventario',
    'adm.subtitle': 'Visualiza órdenes nacionales e internacionales, cambia estados de tueste/despacho y ajusta el stock en kg.',
    'adm.authTitle': 'Acceso de Administrador',
    'adm.authHint': 'Modo local/demo activo (clave por defecto: <code class="px-1.5 py-0.5 bg-[var(--color-cream)] rounded">tolima2026</code>). Listo para conectar Supabase Auth.',
    'adm.pinPh': 'Clave de acceso',
    'adm.enter': 'Entrar',
    'adm.wrongPin': 'Clave incorrecta.',
    'adm.inventoryTitle': 'Inventario por Lote (kg)',
    'adm.inventoryNote': 'Descuento automático por órdenes activas',
    'adm.ordersTitle': 'Órdenes Recientes',
    'adm.refresh': 'Actualizar',
    'adm.activeOrders': 'Órdenes activas:',
    'adm.committedKg': 'Kg comprometidos:',
    'adm.realAvailable': 'Disponible real:',
    'adm.baseStock': 'Stock base (kg):',
    'adm.save': 'Guardar',
    'adm.emptyOrders': 'Aún no hay pedidos registrados en este navegador. Completa un pedido en <a href="/checkout" class="underline text-[var(--color-amber-roast)]">/checkout</a> para verlo aquí.',
    'adm.marketCO': 'Colombia · COP',
    'adm.marketINTL': 'Exportación · USD',
    'status.pending_payment': 'Pago pendiente',
    'status.paid': 'Pagado',
    'status.roasting': 'En tueste',
    'status.shipped': 'Despachado',
    'status.delivered': 'Entregado',
    'status.cancelled': 'Cancelado',

    // Origen & Audiovisual Archive
    'origen.eyebrow': 'Narrativa · Origen y Oficio',
    'origen.title': 'Las montañas del Tolima, contadas con respeto',
    'origen.subtitle': 'Una historia sobria sobre personas que dominan el oficio del café en altura, 430 nombres iterados hasta hallar la calma y una forma honesta de enviar cada cosecha.',
    'origen.jumpVideos': 'Ver archivo audiovisual',
    'origen.jumpCatalog': 'Ir al catálogo',
    'origen.actsEyebrow': 'Tres principios de nuestra historia',
    'origen.actsTitle': 'Menos ruido, más oficio',
    'origen.act1.code': '01 · La Cordillera',
    'origen.act1.title': 'Montañas de trabajo preciso',
    'origen.act1.body': 'En las laderas del norte del Tolima, el café crece entre bruma, altura y suelo fértil. Cada cosecha depende de saber leer la maduración exacta, lavar con limpieza y secar sin afán.',
    'origen.act2.code': '02 · Respeto, nunca pesar',
    'origen.act2.title': 'Reconocimiento de par a par',
    'origen.act2.body': 'No contamos el trabajo del campo para despertar lástima ni para dramatizar una bolsa. Honramos el oficio, la disciplina y la autonomía de las personas trabajadoras que producen cada lote.',
    'origen.act3.code': '03 · 430 Nombres',
    'origen.act3.title': 'Un mismo criterio de calma',
    'origen.act3.body': 'En Mariquita se iteraron 430 nombres hasta encontrar Coloquial: tranquilidad, calma y hablar con naturalidad. Esa raíz inspira esta tienda independiente: directa, clara y fresca sin exagerar.',
    'origen.quote': '"Contar el café con dignidad significa mostrar destreza y orgullo, nunca tristeza."',
    'origen.media.eyebrow': 'Archivo Audiovisual',
    'origen.media.title': 'Videos y Crónicas',
    'origen.media.sub': 'Piezas breves grabadas con luz natural y sonido ambiente real. Sin guiones forzados ni música melodramática.',
    'origen.media.status': 'Serie piloto · En rodaje',
    'origen.media.filming': 'En producción',
    'origen.media.inProductionBadge': 'En producción · Espacio reservado para video',
    'origen.media.previewBtn': 'Ver sinopsis',
    'origen.media.closeBtn': 'Cerrar',
    'origen.media.directionLabel': 'Enfoque de rodaje',
    'origen.ch1.title': 'El Oficio de la Montaña',
    'origen.ch1.tag': 'Origen',
    'origen.ch1.summary': 'Recolección selectiva y criterio agrícola en la cordillera del Tolima, filmado con respeto profesional hacia quienes trabajan la tierra.',
    'origen.ch1.approach': 'Luz natural de mañana, manos expertas en cosecha y voz directa de los productores sin dramatización.',
    'origen.ch2.title': '430 Nombres · Raíz en Mariquita',
    'origen.ch2.tag': 'Identidad',
    'origen.ch2.summary': 'Cómo 430 intentos descartados dieron paso a Coloquial: tranquilidad, calma y hablar con naturalidad, hoy base de nuestro tono editorial.',
    'origen.ch2.approach': 'Planos fijos de archivo, cuaderno de bocetos y audio ambiente de barra sin artificios.',
    'origen.ch3.title': 'Tueste Semanal y Precisión',
    'origen.ch3.tag': 'Proceso',
    'origen.ch3.summary': 'Del grano verde al empaque con válvula bajo pedido: control de curva, reposo limpio y respeto por cada perfil de taza.',
    'origen.ch3.approach': 'Sonido real del tambor, encuadres pausados y tipografía mínima en pantalla.',
    'origen.ch4.title': 'De la Cordillera al Mundo',
    'origen.ch4.tag': 'Logística',
    'origen.ch4.summary': 'Un mismo rigor desde el despacho nacional en Colombia hasta la exportación simplificada FNC por courier autorizado.',
    'origen.ch4.approach': 'Seguimiento real de empaque, sellado y despacho internacional con claridad total.',
    'origen.cta.title': 'Conoce los lotes disponibles',
    'origen.cta.sub': 'Tueste semanal bajo pedido para Colombia (COP) y exportación simplificada por courier.'
  },
  en: {
    // Page titles
    'title.home': 'Origen Tolima · Specialty Coffee | Domestic & Export',
    'title.origen': 'Origin & Chronicles · Origen Tolima',
    'title.checkout': 'Checkout · Origen Tolima',
    'title.export': 'Export Guide & Rules · Origen Tolima',
    'title.subscriptions': 'Subscriptions & B2B Wholesale · Origen Tolima',
    'title.privacy': 'Privacy Policy · Origen Tolima',
    'title.terms': 'Terms, Returns & Shipping · Origen Tolima',
    'title.admin': 'Admin Dashboard · Origen Tolima',

    // Layout: Topbar, Header, Dock, Footer
    'topbar.tagline': 'Fresh & timeless · Colombia & Global Export',
    'topbar.marketAria': 'Market and currency',
    'topbar.currencySr': 'Currency',
    'topbar.currencyAria': 'Select currency',
    'topbar.langAria': 'Select language',
    'nav.catalog': 'Catalog',
    'nav.origin': 'Origin',
    'nav.export': 'Export',
    'nav.b2b': 'B2B',
    'nav.subscriptions': 'Subscriptions',
    'nav.admin': 'Admin',
    'nav.cup': 'Your Cup',
    'nav.cupAria': 'Open your order cup',
    'dock.export': 'Export',
    'dock.cupShort': 'Cup',
    'footer.location': 'Tolima, Colombia · Domestic & Export',
    'footer.whatsapp': 'Chat on WhatsApp',
    'footer.privacy': 'Privacy',
    'footer.terms': 'Terms',
    'footer.madeBy': 'Built by',

    // Cart Drawer
    'cart.dialogAria': 'Order summary',
    'cart.title': 'Your Order',
    'cart.close': 'Close',
    'cart.empty': 'Your cup is empty. Pick a coffee lot from the catalog.',
    'cart.weight': 'Total weight',
    'cart.shipping': 'Estimated shipping',
    'cart.free': 'Free',
    'cart.total': 'Total',
    'cart.checkoutBtn': 'Proceed to Checkout',
    'cart.marketCO': 'Domestic Shipping · Colombia ({currency})',
    'cart.marketINTL': 'Export · International ({currency} · DHL / FedEx)',
    'cart.progressUnlocked': 'Free domestic shipping unlocked (Colombia)',
    'cart.progressRemaining': 'Add {amount} more for free shipping in Colombia',
    'cart.fncExceeded': 'Exceeds FNC export cap ({used} / {limit} kg)',
    'cart.fncQuota': 'Simplified FNC export quota: {used} / {limit} kg',
    'cart.alertFnc': 'Weight exceeds the {limit} kg FNC simplified export cap per shipment. Reduce quantity or split the order.',
    'cart.alertStock': 'Requested weight exceeds available stock in kilograms.',
    'cart.noteCO': 'Target gateway: Wompi (Nequi, PSE, Card) or Bitcoin/Lightning.',
    'cart.noteINTL': 'Target gateway: Stripe / PayPal / Bitcoin (Lightning) + DHL/FedEx airway bill.',

    // Home Hero
    'hero.eyebrow': 'Fresh & timeless · Origin Roasted',
    'hero.subtitleHtml': 'High-altitude beans roasted to order. Shop direct in <strong>Colombia (COP)</strong> or courier export up to <strong>50.4 kg (USD / EUR / BTC)</strong>.',
    'hero.starLot': 'Flagship lot',
    'hero.from': 'From ',
    'hero.buy': 'Shop',
    'hero.explore': 'Explore Lots',
    'hero.export': 'Export Guide',

    // Quiz
    'quiz.eyebrow': 'Weekly roast to order · Quick matcher',
    'quiz.title': 'Find your bean in 2 taps',
    'quiz.step1': '1. How do you brew it?',
    'quiz.brew.filtrado': 'Pour-over (V60/AeroPress)',
    'quiz.brew.espresso': 'Espresso / Moka',
    'quiz.brew.prensa': 'French Press',
    'quiz.brew.regalo': 'As a Gift',
    'quiz.step2': '2. Which profile do you prefer?',
    'quiz.taste.dulce': 'Sweet & balanced',
    'quiz.taste.frutal': 'Fruity & floral',
    'quiz.taste.intenso': 'Bold & chocolatey',
    'quiz.taste.descubrir': 'Try all 3',
    'quiz.resultLabel': 'Your ideal lot',
    'quiz.addBtn': 'Add to your cup',
    'quiz.reason.pack': 'Includes our 3 signature profiles (3 × 250 g) to compare origin, process, and roast.',
    'quiz.reason.frutal': 'High-altitude honey microlot with floral notes of jasmine, red berries, and honey.',
    'quiz.reason.intenso': 'Dense body, lasting crema, and sweet notes of caramel and dark chocolate.',
    'quiz.reason.dulce': 'Our balanced flagship lot: panela, mandarin, and sweet cocoa for every day.',

    // Catalog & Products
    'catalog.eyebrow': 'Whole Bean & Ground Catalog',
    'catalog.title': 'Selected Harvests',
    'catalog.filterAria': 'Filter by roast',
    'catalog.filterAll': 'All',
    'catalog.filterLight': 'Light Roast',
    'catalog.filterMedium': 'Medium Roast',
    'catalog.filterMedDark': 'Medium-Dark',
    'catalog.batch': 'LOT',
    'catalog.acidity': 'Acidity',
    'catalog.body': 'Body',
    'catalog.sweetness': 'Sweetness',
    'catalog.weight': 'Bag size',
    'catalog.grind': 'Grind',
    'catalog.stock': 'Stock:',
    'catalog.add': '+ Add',
    'catalog.addLong': '+ Add to order',

    'grind.whole': 'Whole Bean',
    'grind.espresso': 'Espresso',
    'grind.frenchPress': 'French Press',
    'grind.v60': 'V60 / AeroPress',

    'badge.Más vendido': 'Best seller',
    'badge.Microlote': 'Microlot',
    'badge.Regalo / Export': 'Gift / Export',

    'roast.Claro': 'Light',
    'roast.Medio': 'Medium',
    'roast.Medio-Alto': 'Medium-Dark',

    'product.fresno-altura.desc': 'Selected lot from high-altitude growers in northern Tolima. Roasted in small batches and sealed with a degassing valve for domestic and export freshness.',
    'product.fresno-altura.process': 'Traditional washed',
    'product.bourbon-rosado-microlote.desc': 'Limited-run microlot crafted for pour-over methods (V60, Chemex, AeroPress). Bright acidity and lingering finish.',
    'product.bourbon-rosado-microlote.process': 'Honey / Controlled fermentation',
    'product.reserva-espresso-casa.desc': 'Syrupy extraction with persistent crema. Built for both home espresso setups and specialty cafes.',
    'product.reserva-espresso-casa.process': 'Washed',
    'product.pack-degustacion-origen.desc': 'Includes our three signature coffees in individual 250 g bags with one-way degassing valves.',
    'product.pack-degustacion-origen.process': 'Washed & Honey',

    'note.Panela': 'Panela',
    'note.Mandarina': 'Mandarin',
    'note.Cacao dulce': 'Sweet cocoa',
    'note.Jazmín': 'Jasmine',
    'note.Frutos rojos': 'Red berries',
    'note.Miel': 'Honey',
    'note.Caramelo': 'Caramel',
    'note.Chocolate oscuro': 'Dark chocolate',
    'note.Avellana': 'Hazelnut',
    'note.Cacao': 'Cocoa',

    // Origin & Logistics strip
    'strip.01.eyebrow': '01 · Freshness',
    'strip.01.title': 'Roasted to order',
    'strip.01.desc': 'Packed with a one-way degassing valve—no long warehouse storage.',
    'strip.02.eyebrow': '02 · Colombia',
    'strip.02.title': 'Domestic shipping',
    'strip.02.desc': 'Nationwide delivery with free shipping starting at 140,000 COP.',
    'strip.03.eyebrow': '03 · Worldwide',
    'strip.03.title': 'FNC Export',
    'strip.03.desc': 'Simplified courier export up to 50.4 kg per airway bill.',

    // PDP
    'pdp.back': '← Back to catalog',
    'pdp.variety': 'Variety',
    'pdp.process': 'Process',
    'pdp.roast': 'Roast',
    'pdp.available': 'Available',
    'pdp.tastingNotes': 'Tasting notes',
    'pdp.unitPrice': 'Unit price',
    'pdp.exportNote': 'Sealed with a degassing valve. Domestic delivery across Colombia (Wompi/PSE) and FNC simplified export up to 50.4 kg via DHL/FedEx.',

    // Checkout & Bitcoin Panel
    'co.back': '← Continue shopping',
    'co.title': 'Checkout',
    'co.subtitleCO': 'Domestic Delivery (Colombia · {currency}) · Wompi / BTC',
    'co.subtitleINTL': 'FNC Simplified Export (International · {currency}) · DHL / FedEx',
    'co.step1': '1. Contact details',
    'co.fullName': 'Full name *',
    'co.fullNamePh': 'e.g. Jordan Miller',
    'co.email': 'Email address *',
    'co.emailPh': 'you@email.com',
    'co.phone': 'Phone / WhatsApp *',
    'co.step2': '2. Shipping address',
    'co.documentId': 'National ID / Tax ID (DIAN Invoice) *',
    'co.documentIdPh': 'e.g. 1012345678',
    'co.department': 'Department / State *',
    'co.departmentPh': 'e.g. Tolima / Cundinamarca',
    'co.country': 'Destination country *',
    'co.countryUS': 'United States (FDA Prior Notice)',
    'co.countryCA': 'Canada',
    'co.countryES': 'Spain',
    'co.countryUK': 'United Kingdom',
    'co.countryDE': 'Germany',
    'co.countryOther': 'Other country',
    'co.postalCode': 'Postal / ZIP code *',
    'co.city': 'City *',
    'co.cityPh': 'City',
    'co.address': 'Street address *',
    'co.addressPh': 'Street, number, apt / suite',
    'co.notes': 'Delivery or roast notes (optional)',
    'co.notesPh': 'e.g. Leave at reception / brew method',
    'co.step3': '3. Payment method',
    'co.submitBtn': 'Place Order',
    'co.summaryTitle': 'Order Summary',
    'co.emptyCart': 'Your order cup is empty.',
    'co.payWompi': 'Wompi (Nequi, PSE, Card COP)',
    'co.payStripe': 'International Card (Stripe {currency})',
    'co.payPayPal': 'PayPal ({currency})',
    'co.payBtc': 'Bitcoin / Lightning (BTC)',
    'co.receiptEyebrow': 'Order Recorded (Pre-gateway)',
    'co.receiptWhatsApp': 'Send backup via WhatsApp',
    'co.receiptOrder': 'Order {ref}',
    'co.receiptDetail': 'Total: {total} {currency} · Gateway: {gateway} ({mode}) · Confirmation email prepared for {email}.',
    'co.receiptBtcSettled': 'Bitcoin (Sandbox) payment confirmed: ₿{btc} ({sats}). Order {ref} now shows as PAID in /admin.',
    'btc.eyebrow': 'Bitcoin · Lightning & On-Chain',
    'btc.titleDefault': 'BTC Invoice',
    'btc.copy': 'Copy',
    'btc.copied': 'Copied!',
    'btc.openWallet': 'Open Wallet',
    'btc.statusLabel': 'Status:',
    'btc.statusPending': 'Awaiting payment',
    'btc.statusConfirmed': 'BTC payment confirmed',
    'btc.statusExpired': 'Invoice expired',
    'btc.paidTag': 'PAID',
    'btc.sandboxNoteHtml': '<strong>Sandbox (Testnet)</strong> mode: test address with no real funds until BTCPay Server or OpenNode credentials are connected in Vercel.',
    'btc.simulateBtn': 'Simulate BTC payment confirmation (Sandbox)',
    'btc.rateNote': 'BTC/USD rate ({source}): ${rate} (locked 15 min)',
    'btc.rateLive': 'live',
    'btc.rateFallback': 'reference',

    // Export page
    'exp.eyebrow': 'Operational & Legal Guide',
    'exp.titleHtml': 'What you can and cannot do in coffee <span class="whitespace-nowrap">e-commerce</span>',
    'exp.subtitle': 'Technical and regulatory summary based on the Colombian Coffee Growers Federation (FNC) simplified export procedure and benchmarks such as Pergamino, Devoción, and Café Quindío.',
    'exp.canBadge': 'What you CAN do',
    'exp.can1': '• <strong>Domestic sales without an export license:</strong> local courier shipping and COP payments via Wompi (Nequi, PSE, card), Mercado Pago, or PayU.',
    'exp.can2': '• <strong>Simplified export up to 50.4 kg per shipment:</strong> roasted coffee (whole bean or ground) through FNC-authorized couriers (<strong>DHL Express</strong> or <strong>FedEx</strong>).',
    'exp.can3': '• <strong>Free registration on Arcafé (FNC):</strong> with Chamber of Commerce certificate, DIAN exporter RUT, and bank certification.',
    'exp.can4': '• <strong>International payments:</strong> charge in USD/EUR via Stripe, PayPal, dLocal, or Bitcoin / Lightning.',
    'exp.cantBadge': 'What you CANNOT do',
    'exp.cant1': '• <strong>Do not</strong> ship commercial coffee abroad without Arcafé registration, shipment notice, and coffee contribution payment.',
    'exp.cant2': '• <strong>Do not</strong> ship to the U.S. without <strong>FDA Prior Notice</strong>, roastery facility registration, and English labeling with oz/lb weights.',
    'exp.cant3': '• <strong>Do not</strong> exceed 50.4 kg per airway bill under the simplified program (requires ordinary export customs).',
    'exp.cant4': '• <strong>Do not</strong> rely solely on COP-only local gateways for international cards.',

    // Subscriptions & B2B
    'sub.eyebrow': 'Recurring & Wholesale',
    'sub.title': 'Subscriptions & B2B Supply',
    'sub.subtitle': 'Scheduled fresh roasting every 15 or 30 days for your home, office, cafe, or restaurant, plus export lots from northern Tolima.',
    'sub.c1.tag': 'Home · Biweekly',
    'sub.c1.title': '1 kg / month (2 × 500 g)',
    'sub.c1.desc': 'Ideal for daily pour-over or espresso brewing. Save 10% versus single-bag purchases.',
    'sub.c2.tag': 'Offices & Cafes',
    'sub.c2.title': '5 kg – 25 kg / month',
    'sub.c2.desc': 'Whole bean or custom grind with tailored roast profiles and scheduled delivery across Colombia.',
    'sub.c3.tag': 'B2B Export',
    'sub.c3.title': 'Up to 50.4 kg FNC / lot',
    'sub.c3.desc': 'Recurring DHL/FedEx shipments with certificate of origin, spec sheet, and commercial export invoice.',
    'sub.formTitle': 'Request a quote or plan',
    'sub.ph.business': 'Cafe, company, or your name *',
    'sub.ph.contact': 'Contact person *',
    'sub.ph.email': 'Email address *',
    'sub.ph.phone': 'WhatsApp / Phone *',
    'sub.ph.country': 'Destination country *',
    'sub.ph.kg': 'Estimated kg per month *',
    'sub.opt.biweekly': 'Biweekly delivery',
    'sub.opt.monthly': 'Monthly delivery',
    'sub.opt.export': 'FNC export lot',
    'sub.ph.notes': 'Roast profile or additional notes...',
    'sub.submit': 'Send request via WhatsApp',
    'sub.feedback': 'Request prepared ({subject}). Opening WhatsApp...',

    // Legal pages
    'priv.eyebrow': 'Colombia Legal Framework · Law 1581 of 2012',
    'priv.title': 'Personal Data Privacy Policy',
    'priv.p1': 'In compliance with <strong>Law 1581 of 2012</strong> and Decree 1377 of 2013 of Colombia, <strong>Origen Tolima</strong> informs domestic and international customers that personal data provided during checkout, subscriptions, or export inquiries will be used solely to:',
    'priv.li1': 'Process orders, electronic invoicing, authorized gateway payments (Wompi, Stripe, PayPal, or BTCPay/OpenNode), and domestic or international shipping.',
    'priv.li2': 'Issue customs and simplified export documentation with logistics carriers when applicable.',
    'priv.li3': 'Send roast confirmations, tracking numbers, and post-purchase support.',
    'priv.h2': 'Data Subject Rights',
    'priv.p2': 'You may access, update, rectify, or request deletion of your personal data by contacting our official channels in Colombia. Origen Tolima never stores full credit card numbers or banking credentials on its servers.',

    'terms.eyebrow': 'Commercial Terms',
    'terms.title': 'Terms of Sale, Returns & Export',
    'terms.h1': '1. Fresh roasting & dispatch windows',
    'terms.p1': 'Our lots are roasted and packed to order in Tolima to preserve peak aroma. Domestic orders ship within 24–48 business hours; international shipments are handed to the courier within 2–3 business days.',
    'terms.h2': '2. FNC simplified export (up to 50.4 kg)',
    'terms.p2': 'International roasted coffee orders up to <strong>50.4 kg</strong> per shipment travel under the Colombian Coffee Growers Federation (FNC) simplified small-exporter program via DHL or FedEx. Local import duties or taxes in the destination country are the buyer’s responsibility unless agreed otherwise in a B2B quote.',
    'terms.h3': '3. Returns & warranties (Colombian Law 1480)',
    'terms.p3': 'Because coffee is a perishable food product roasted to order, returns apply to fulfillment errors, transit packaging damage, or quality defects reported within 5 business days of delivery, eligible for lot replacement or full refund.',

    // Admin
    'adm.eyebrow': 'Internal Operations · Gabriel',
    'adm.title': 'Orders & Inventory Dashboard',
    'adm.subtitle': 'Track domestic and export orders, update roasting/shipping statuses, and adjust available stock in kg.',
    'adm.authTitle': 'Admin Access',
    'adm.authHint': 'Local/demo mode active (default PIN: <code class="px-1.5 py-0.5 bg-[var(--color-cream)] rounded">tolima2026</code>). Ready to connect Supabase Auth.',
    'adm.pinPh': 'Access PIN',
    'adm.enter': 'Sign in',
    'adm.wrongPin': 'Incorrect PIN.',
    'adm.inventoryTitle': 'Inventory by Lot (kg)',
    'adm.inventoryNote': 'Auto-deducted by active orders',
    'adm.ordersTitle': 'Recent Orders',
    'adm.refresh': 'Refresh',
    'adm.activeOrders': 'Active orders:',
    'adm.committedKg': 'Committed kg:',
    'adm.realAvailable': 'Available stock:',
    'adm.baseStock': 'Base stock (kg):',
    'adm.save': 'Save',
    'adm.emptyOrders': 'No orders recorded in this browser yet. Complete an order at <a href="/checkout" class="underline text-[var(--color-amber-roast)]">/checkout</a> to view it here.',
    'adm.marketCO': 'Colombia · COP',
    'adm.marketINTL': 'Export · USD',
    'status.pending_payment': 'Pending payment',
    'status.paid': 'Paid',
    'status.roasting': 'Roasting',
    'status.shipped': 'Shipped',
    'status.delivered': 'Delivered',
    'status.cancelled': 'Cancelled',

    // Origen & Audiovisual Archive
    'origen.eyebrow': 'Narrative · Origin & Craft',
    'origen.title': 'The mountains of Tolima, told with respect',
    'origen.subtitle': 'A grounded story about people who master high-altitude coffee craft, 430 names iterated until calm was found, and an honest way to ship every harvest.',
    'origen.jumpVideos': 'Watch audiovisual archive',
    'origen.jumpCatalog': 'Browse catalog',
    'origen.actsEyebrow': 'Three principles behind our story',
    'origen.actsTitle': 'Less noise, more craft',
    'origen.act1.code': '01 · The Mountain Range',
    'origen.act1.title': 'Slopes of precise work',
    'origen.act1.body': 'Along northern Tolima’s ridges, coffee grows amid mist, elevation, and fertile volcanic soil. Every harvest relies on reading exact ripeness, clean washing, and patient drying.',
    'origen.act2.code': '02 · Respect, never pity',
    'origen.act2.title': 'Peer-to-peer recognition',
    'origen.act2.body': 'We never frame farm labor to evoke sorrow or dramatize a bag of coffee. We honor the skill, discipline, and autonomy of the hardworking people who produce every lot.',
    'origen.act3.code': '03 · 430 Names',
    'origen.act3.title': 'One standard of calm',
    'origen.act3.body': 'In Mariquita, 430 names were tested until Coloquial remained: tranquility, calm, and natural conversation. That root inspires this independent store: direct, clear, and fresh without hype.',
    'origen.quote': '"Telling coffee’s story with dignity means showing skill and pride, never sorrow."',
    'origen.media.eyebrow': 'Audiovisual Archive',
    'origen.media.title': 'Films & Chronicles',
    'origen.media.sub': 'Short pieces captured with natural light and real ambient sound. No forced scripts or melodramatic scores.',
    'origen.media.status': 'Pilot series · Filming',
    'origen.media.filming': 'In production',
    'origen.media.inProductionBadge': 'In production · Video slot reserved',
    'origen.media.previewBtn': 'View synopsis',
    'origen.media.closeBtn': 'Close',
    'origen.media.directionLabel': 'Filming approach',
    'origen.ch1.title': 'The Craft of the Mountain',
    'origen.ch1.tag': 'Origin',
    'origen.ch1.summary': 'Selective picking and agricultural judgment in the Tolima highlands, filmed with professional respect for the people working the land.',
    'origen.ch1.approach': 'Morning natural light, skilled hands harvesting, and growers speaking directly without dramatization.',
    'origen.ch2.title': '430 Names · Rooted in Mariquita',
    'origen.ch2.tag': 'Identity',
    'origen.ch2.summary': 'How 430 discarded options led to Coloquial: calm, ease, and natural speech—now guiding our understated editorial voice.',
    'origen.ch2.approach': 'Steady archival framing, name notebooks, and quiet bar ambience with zero artifice.',
    'origen.ch3.title': 'Weekly Roast & Precision',
    'origen.ch3.tag': 'Process',
    'origen.ch3.summary': 'From green seed to valve-sealed bag roasted to order: curve control, clean resting, and respect for each harvest profile.',
    'origen.ch3.approach': 'Real drum acoustics, unhurried framing, and minimal on-screen typography.',
    'origen.ch4.title': 'From the Highlands to the World',
    'origen.ch4.tag': 'Logistics',
    'origen.ch4.summary': 'The same rigor from domestic Colombian dispatch to simplified FNC courier export.',
    'origen.ch4.approach': 'Transparent packing, sealing, and international handoff documentation.',
    'origen.cta.title': 'Explore available lots',
    'origen.cta.sub': 'Roasted weekly to order for Colombia (COP) and simplified courier export.'
  }
};
