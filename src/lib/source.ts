import type { Source } from './types';

const DOMAIN_TO_SOURCE: Array<[RegExp, Source]> = [
  [/(^|\.)instagram\.com$|^instagr\.am$/, 'instagram'],
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)twitter\.com$|(^|\.)x\.com$/, 'twitter']
];

export function detectSource(url: string | null): Source {
  if (!url) return 'note';
  try {
    const host = new URL(url).host.toLowerCase();
    for (const [pattern, source] of DOMAIN_TO_SOURCE) {
      if (pattern.test(host)) return source;
    }
    return 'etc';
  } catch {
    return 'etc';
  }
}

export const SOURCE_EMOJI: Record<Source, string> = {
  instagram: '📷',
  youtube: '▶',
  tiktok: '🎵',
  twitter: '🐦',
  note: '📝',
  etc: '🔗'
};
