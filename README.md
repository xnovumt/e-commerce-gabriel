# Origen Tolima — E-commerce de Café de Especialidad (Nacional & Exportación)

Plataforma independiente de comercio electrónico para café de especialidad colombiano (Norte del Tolima / Fresno), construida con **Astro 5**, **TypeScript estricto** y **Tailwind CSS v4**. Diseñada bajo una estética **fresca y atemporal**, con soporte dual para **venta nacional (COP)** y **exportación simplificada por courier (USD)**.

---

## Características Principales

- **Doble Mercado (Nacional + Exportación):** selector instantáneo entre **Colombia (COP)** y **Exportación (USD)** con cálculo automático de envío por peso.
- **Regla Normativa FNC Integrada:** valida en vivo el tope de **50.4 kg por envío** establecido por la Federación Nacional de Cafeteros para exportación de café tostado en pequeñas cantidades (DHL Express / FedEx).
- **Control de Inventario y Variantes:** selección de peso (`250 g`, `500 g`, `1 kg`), molienda (`Grano entero`, `Espresso`, `Prensa Francesa`, `V60 / AeroPress`) y validación de stock disponible en kilogramos.
- **Guía de Cumplimiento (`/exportacion`):** página dedicada con lo que sí se puede y lo que no se puede hacer en envíos nacionales e internacionales (Arcafé FNC, DIAN, FDA EE. UU., pasarelas de pago).
- **Pruebas Unitarias (`Vitest`):** validación automatizada de formato de moneda, envíos, inventario y límites FNC.

---

## Stack Tecnológico

- **Framework:** [Astro 5](https://astro.build) (HTML estático rápido + SEO óptimo)
- **Lenguaje:** TypeScript (modo estricto)
- **Estilos:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Pruebas:** Vitest
- **CI/CD:** GitHub Actions (`.github/workflows/ci.yml`)

---

## Requisitos e Instalación

- **Node.js** ≥ 20.19 (recomendado 22.x)
- **npm**

```bash
npm install
npm run dev       # Servidor local en http://localhost:4321
```

---

## Scripts Disponibles

| Comando | Descripción |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo |
| `npm test` | Ejecuta las pruebas unitarias con Vitest |
| `npm run check` | Verifica tipos de TypeScript y plantillas Astro |
| `npm run build` | Genera el build de producción en `dist/` |
| `npm run preview` | Previsualiza el build de producción localmente |

---

## Configuración de Entorno y Pagos

Copia `.env.example` a `.env` (nunca subas `.env` a Git):

- **Colombia (COP):** variables preparadas para **Wompi** (Nequi, PSE, tarjetas).
- **Exportación (USD):** variables preparadas para **Stripe / PayPal**.
- **Fallback actual:** mientras no se conecten llaves reales de pasarela, la confirmación de orden genera un resumen estructurado listo para despacho.

---

## Despliegue Recomendado

Al compilar a archivos estáticos optimizados, puede alojarse con costo **$0** en **Cloudflare Pages** (recomendado para uso comercial gratuito) o en **Vercel**.

---

## Licencia

Ver [LICENSE](LICENSE).
