export interface EditorialChapter {
  id: string;
  code: string;
  duration: string;
  location: string;
  format: string;
  poster: string;
  videoUrl: string;
  titleKey: string;
  tagKey: string;
  summaryKey: string;
  approachKey: string;
}

export const EDITORIAL_CHAPTERS: EditorialChapter[] = [
  {
    id: 'oficio-montana',
    code: 'CAP. 01',
    duration: '03:20',
    location: 'Cordillera del Tolima',
    format: '16:9',
    poster: 'https://images.unsplash.com/photo-1447933601403-0c6688de566e?auto=format&fit=crop&w=1200&q=80',
    videoUrl: '',
    titleKey: 'origen.ch1.title',
    tagKey: 'origen.ch1.tag',
    summaryKey: 'origen.ch1.summary',
    approachKey: 'origen.ch1.approach'
  },
  {
    id: '430-nombres',
    code: 'CAP. 02',
    duration: '01:45',
    location: 'Mariquita, Tolima',
    format: '16:9',
    poster: 'https://images.unsplash.com/photo-1511920170033-f8396924c348?auto=format&fit=crop&w=900&q=80',
    videoUrl: '',
    titleKey: 'origen.ch2.title',
    tagKey: 'origen.ch2.tag',
    summaryKey: 'origen.ch2.summary',
    approachKey: 'origen.ch2.approach'
  },
  {
    id: 'tueste-precision',
    code: 'CAP. 03',
    duration: '02:15',
    location: 'Sala de tueste',
    format: '16:9',
    poster: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
    videoUrl: '',
    titleKey: 'origen.ch3.title',
    tagKey: 'origen.ch3.tag',
    summaryKey: 'origen.ch3.summary',
    approachKey: 'origen.ch3.approach'
  },
  {
    id: 'cordillera-al-mundo',
    code: 'CAP. 04',
    duration: '02:05',
    location: 'Colombia · Exportación FNC',
    format: '16:9',
    poster: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80',
    videoUrl: '',
    titleKey: 'origen.ch4.title',
    tagKey: 'origen.ch4.tag',
    summaryKey: 'origen.ch4.summary',
    approachKey: 'origen.ch4.approach'
  }
];

export type VideoKind = 'none' | 'mp4' | 'embed';

export function resolveVideoKind(url?: string): VideoKind {
  const trimmed = (url ?? '').trim();
  if (!trimmed) return 'none';
  if (/^https:\/\/.+\.(mp4|webm)(\?.*)?$/i.test(trimmed)) return 'mp4';
  if (/^https:\/\/(www\.youtube(-nocookie)?\.com\/embed\/|player\.vimeo\.com\/video\/)/i.test(trimmed)) {
    return 'embed';
  }
  return 'none';
}
