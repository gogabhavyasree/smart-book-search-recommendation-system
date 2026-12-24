const CATEGORY_PALETTES = {
  'Computer Science': { primary: '#1E3557', secondary: '#365B7D', accent: '#B79555' },
  'AI': { primary: '#233D4D', secondary: '#527C78', accent: '#D4B475' },
  'Machine Learning': { primary: '#2B4162', secondary: '#385F71', accent: '#B79555' },
  'Java': { primary: '#3D2B24', secondary: '#6B4436', accent: '#C8A464' },
  'Python': { primary: '#1F3A52', secondary: '#456D82', accent: '#B79555' },
  'DBMS': { primary: '#2A434A', secondary: '#527C78', accent: '#C5A568' },
  'DSA': { primary: '#1A2D4A', secondary: '#2E5077', accent: '#B79555' },
  'Web Development': { primary: '#283F5B', secondary: '#4A6E8C', accent: '#D0AE6E' },
  'Mathematics': { primary: '#3A2E39', secondary: '#5D495B', accent: '#B79555' },
  'Electronics': { primary: '#263B3A', secondary: '#476A68', accent: '#C9A769' },
};

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapTitle(title, maxChars = 18, maxLines = 4) {
  const words = String(title || '').split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

const coverCache = new Map();

export function getBookCoverUrl(book) {
  if (!book) return '';
  if (coverCache.has(book.id)) return coverCache.get(book.id);

  const palette = CATEGORY_PALETTES[book.category] || {
    primary: '#1E3557',
    secondary: '#365B7D',
    accent: '#B79555',
  };

  const titleLines = wrapTitle(book.title, 18, 4);
  const titleTspans = titleLines
    .map(
      (line, idx) =>
        `<tspan x="34" dy="${idx === 0 ? 0 : 22}">${escapeXml(line)}</tspan>`
    )
    .join('');

  const shortAuthor =
    book.author && book.author.length > 26
      ? `${book.author.slice(0, 24)}…`
      : book.author || '';

  const shortPublisher =
    book.publisher && book.publisher.length > 24
      ? `${book.publisher.slice(0, 22)}…`
      : book.publisher || 'University Press';

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="340" viewBox="0 0 240 340">
  <defs>
    <linearGradient id="bg-${book.id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${palette.primary}" />
      <stop offset="100%" stop-color="${palette.secondary}" />
    </linearGradient>
    <linearGradient id="spine-${book.id}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="rgba(0,0,0,0.42)" />
      <stop offset="55%" stop-color="rgba(0,0,0,0.12)" />
      <stop offset="100%" stop-color="rgba(255,255,255,0.08)" />
    </linearGradient>
  </defs>

  <rect width="240" height="340" rx="6" fill="url(#bg-${book.id})" />
  <rect x="0" y="0" width="18" height="340" rx="3" fill="url(#spine-${book.id})" />
  <line x1="18" y1="0" x2="18" y2="340" stroke="rgba(255,255,255,0.16)" stroke-width="1" />

  <!-- Classic Library Gold Border Frame -->
  <rect x="24" y="16" width="202" height="308" rx="3" fill="none" stroke="${palette.accent}" stroke-opacity="0.55" stroke-width="1.2" />
  <rect x="28" y="20" width="194" height="300" rx="2" fill="none" stroke="${palette.accent}" stroke-opacity="0.22" stroke-width="0.8" />

  <!-- Category Label -->
  <rect x="34" y="30" width="128" height="20" rx="3" fill="${palette.accent}" fill-opacity="0.18" />
  <text x="41" y="43.5" font-family="Inter, Arial, sans-serif" font-size="9.5" font-weight="700" letter-spacing="0.9" fill="${palette.accent}">
    ${escapeXml(book.category.toUpperCase())}
  </text>

  <!-- Subtle Geometric Crest -->
  <circle cx="198" cy="40" r="10" fill="none" stroke="${palette.accent}" stroke-opacity="0.45" stroke-width="1.2" />
  <circle cx="198" cy="40" r="4" fill="${palette.accent}" fill-opacity="0.6" />

  <!-- Decorative Divider -->
  <line x1="34" y1="68" x2="212" y2="68" stroke="${palette.accent}" stroke-opacity="0.35" stroke-width="1" />

  <!-- Title -->
  <text x="34" y="102" font-family="Georgia, Times New Roman, serif" font-size="17" font-weight="700" fill="#FFFFFF">
    ${titleTspans}
  </text>

  <!-- Author -->
  <text x="34" y="218" font-family="Inter, Arial, sans-serif" font-size="11.5" font-weight="500" fill="#E6ECF2">
    ${escapeXml(shortAuthor)}
  </text>

  <!-- Edition & Year -->
  <text x="34" y="238" font-family="Inter, Arial, sans-serif" font-size="10" fill="#CBD6E2">
    ${escapeXml(book.edition || 'Standard Edition')} • ${escapeXml(book.year || '')}
  </text>

  <!-- Bottom Library Plate -->
  <rect x="34" y="264" width="182" height="44" rx="3" fill="rgba(12, 22, 38, 0.35)" />
  <text x="44" y="282" font-family="Inter, Arial, sans-serif" font-size="9.5" font-weight="600" fill="${palette.accent}">
    ${escapeXml(shortPublisher)}
  </text>
  <text x="44" y="297" font-family="monospace" font-size="9" fill="#D9E2EC">
    ${escapeXml(book.bookCode || book.isbn)}
  </text>
</svg>`.trim();

  const uri = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  coverCache.set(book.id, uri);
  return uri;
}
