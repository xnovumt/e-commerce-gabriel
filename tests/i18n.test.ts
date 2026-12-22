import { describe, expect, it } from 'vitest';
import {
  TRANSLATIONS,
  detectDeviceLanguage,
  resolveInitialLanguage,
  t,
  translateGrind
} from '../src/lib/i18n';

describe('i18n detection and dictionary integrity', () => {
  it('detects Spanish and English from device locales and defaults foreign locales to English', () => {
    expect(detectDeviceLanguage(['es-CO', 'en-US'])).toBe('es');
    expect(detectDeviceLanguage(['en-US', 'es-CO'])).toBe('en');
    expect(detectDeviceLanguage(['en-GB'])).toBe('en');
    expect(detectDeviceLanguage(['fr-FR', 'de-DE'])).toBe('en');
    expect(detectDeviceLanguage([])).toBe('es');
    expect(detectDeviceLanguage(undefined)).toBe('es');
  });

  it('respects manual user preference over device locale', () => {
    expect(resolveInitialLanguage('es', ['en-US'])).toBe('es');
    expect(resolveInitialLanguage('en', ['es-CO'])).toBe('en');
    expect(resolveInitialLanguage('invalid', ['en-US'])).toBe('en');
    expect(resolveInitialLanguage(null, ['es-MX'])).toBe('es');
  });

  it('interpolates variables and translates grind options cleanly', () => {
    expect(t('en', 'cart.progressRemaining', { amount: '$12.00' })).toBe(
      'Add $12.00 more for free shipping in Colombia'
    );
    expect(t('es', 'cart.marketCO', { currency: 'COP' })).toBe('Envío Nacional · Colombia (COP)');
    expect(translateGrind('Grano entero', 'en')).toBe('Whole Bean');
    expect(translateGrind('Prensa Francesa', 'en')).toBe('French Press');
  });

  it('maintains 100% key parity and non-empty strings between ES and EN', () => {
    const esKeys = Object.keys(TRANSLATIONS.es).sort();
    const enKeys = Object.keys(TRANSLATIONS.en).sort();
    expect(enKeys).toEqual(esKeys);
    for (const key of esKeys) {
      expect(TRANSLATIONS.es[key].trim().length, `es.${key}`).toBeGreaterThan(0);
      expect(TRANSLATIONS.en[key].trim().length, `en.${key}`).toBeGreaterThan(0);
    }
  });
});
