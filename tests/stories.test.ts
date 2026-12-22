import { describe, expect, it } from 'vitest';
import { EDITORIAL_CHAPTERS, resolveVideoKind } from '../src/data/stories';
import { TRANSLATIONS } from '../src/lib/i18n';

describe('editorial stories and audiovisual archive', () => {
  it('defines 4 chapters with complete ES and EN translation keys', () => {
    expect(EDITORIAL_CHAPTERS).toHaveLength(4);
    for (const chapter of EDITORIAL_CHAPTERS) {
      expect(chapter.id.length).toBeGreaterThan(0);
      expect(chapter.poster.startsWith('https://')).toBe(true);
      for (const key of [chapter.titleKey, chapter.tagKey, chapter.summaryKey, chapter.approachKey]) {
        expect(TRANSLATIONS.es[key]?.trim().length, `es.${key}`).toBeGreaterThan(0);
        expect(TRANSLATIONS.en[key]?.trim().length, `en.${key}`).toBeGreaterThan(0);
      }
    }
  });

  it('classifies empty, direct MP4/WebM, and safe embed video URLs properly', () => {
    expect(resolveVideoKind('')).toBe('none');
    expect(resolveVideoKind(undefined)).toBe('none');
    expect(resolveVideoKind('http://insecure.example.com/v.mp4')).toBe('none');
    expect(resolveVideoKind('https://cdn.example.com/cap-01.mp4')).toBe('mp4');
    expect(resolveVideoKind('https://cdn.example.com/cap-01.webm?v=2')).toBe('mp4');
    expect(resolveVideoKind('https://www.youtube-nocookie.com/embed/abc123')).toBe('embed');
    expect(resolveVideoKind('https://player.vimeo.com/video/123456')).toBe('embed');
    expect(resolveVideoKind('https://evil.example.com/embed/1')).toBe('none');
  });
});
