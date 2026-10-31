import cleanCodeCover from '../assets/covers/clean-code.svg';
import designCover from '../assets/covers/the-design-of-everyday-things.svg';
import atomicCover from '../assets/covers/atomic-habits.svg';
import thinkingCover from '../assets/covers/thinking-fast-and-slow.svg';
import duneCover from '../assets/covers/dune.svg';

/**
 * Generate an authentic bookstore-quality SVG book cover as a data URI.
 * Designed with Apple aesthetic principles: refined typography, natural spine depth,
 * subtle textures, and disciplined discipline-aligned palettes.
 */
export function createEditorialCoverUri({
  title = 'Book Title',
  author = 'Author',
  category = 'General',
  bg1 = '#0F172A',
  bg2 = '#1E293B',
  accent = '#38BDF8',
  textColor = '#FFFFFF',
  subtextColor = '#94A3B8',
  tagline = 'INSTITUTIONAL ARCHIVE',
  motifType = 'geometric',
}) {
  // Truncate or clean title/author for SVG rendering
  const safeTitle = (title || 'Untitled').replace(/[<>&"]/g, '');
  const safeAuthor = (author || 'Unknown Author').replace(/[<>&"]/g, '');
  const safeCategory = (category || 'General').toUpperCase().replace(/[<>&"]/g, '');
  const safeTagline = tagline.replace(/[<>&"]/g, '');

  // Word-wrap title into 2-3 lines if long
  const words = safeTitle.split(' ');
  const lines = [];
  let currentLine = '';
  for (const word of words) {
    if ((currentLine + ' ' + word).trim().length <= 18) {
      currentLine = (currentLine + ' ' + word).trim();
    } else {
      if (currentLine) lines.push(currentLine);
      currentLine = word;
      if (lines.length >= 3) break;
    }
  }
  if (currentLine && lines.length < 3) lines.push(currentLine);

  // Motif decorations based on theme
  let motifSvg = '';
  if (motifType === 'code') {
    motifSvg = `
      <g opacity="0.18">
        <circle cx="200" cy="380" r="110" stroke="${accent}" stroke-width="1.5" fill="none" stroke-dasharray="4 6" />
        <circle cx="200" cy="380" r="75" stroke="${accent}" stroke-width="1" fill="none" />
        <circle cx="200" cy="380" r="40" fill="${accent}" opacity="0.25" />
        <text x="200" y="386" fill="${accent}" font-family="monospace" font-size="20" font-weight="bold" text-anchor="middle">&lt;/&gt;</text>
      </g>
    `;
  } else if (motifType === 'algorithms') {
    motifSvg = `
      <g opacity="0.2">
        <rect x="140" y="320" width="120" height="120" rx="6" stroke="${accent}" stroke-width="2" fill="none" />
        <line x1="200" y1="320" x2="200" y2="440" stroke="${accent}" stroke-width="1.5" />
        <line x1="140" y1="380" x2="260" y2="380" stroke="${accent}" stroke-width="1.5" />
        <circle cx="200" cy="380" r="8" fill="${accent}" />
      </g>
    `;
  } else if (motifType === 'literature') {
    motifSvg = `
      <g opacity="0.22">
        <path d="M 120 400 Q 200 340 280 400 Q 200 420 120 400 Z" fill="${accent}" />
        <line x1="200" y1="330" x2="200" y2="430" stroke="${accent}" stroke-width="1" stroke-dasharray="2 3" />
        <circle cx="200" cy="330" r="4" fill="${accent}" />
      </g>
    `;
  } else if (motifType === 'dystopian') {
    motifSvg = `
      <g opacity="0.28">
        <polygon points="200,320 280,440 120,440" stroke="${accent}" stroke-width="2" fill="none" />
        <circle cx="200" cy="390" r="28" stroke="${accent}" stroke-width="2" fill="none" />
        <circle cx="200" cy="390" r="10" fill="${accent}" />
      </g>
    `;
  } else if (motifType === 'cosmos') {
    motifSvg = `
      <g opacity="0.25">
        <ellipse cx="200" cy="380" rx="110" ry="45" stroke="${accent}" stroke-width="1.5" fill="none" transform="rotate(-25 200 380)" />
        <ellipse cx="200" cy="380" rx="110" ry="45" stroke="${accent}" stroke-width="1" fill="none" transform="rotate(35 200 380)" />
        <circle cx="200" cy="380" r="18" fill="${accent}" />
      </g>
    `;
  } else if (motifType === 'philosophy') {
    motifSvg = `
      <g opacity="0.2">
        <line x1="130" y1="420" x2="270" y2="420" stroke="${accent}" stroke-width="3" />
        <line x1="150" y1="420" x2="150" y2="330" stroke="${accent}" stroke-width="2" />
        <line x1="200" y1="420" x2="200" y2="330" stroke="${accent}" stroke-width="2" />
        <line x1="250" y1="420" x2="250" y2="330" stroke="${accent}" stroke-width="2" />
        <polygon points="120,330 200,290 280,330" stroke="${accent}" stroke-width="2" fill="none" />
      </g>
    `;
  } else if (motifType === 'math') {
    motifSvg = `
      <g opacity="0.22">
        <line x1="120" y1="420" x2="280" y2="420" stroke="${accent}" stroke-width="1.5" />
        <line x1="140" y1="440" x2="140" y2="310" stroke="${accent}" stroke-width="1.5" />
        <path d="M 140 420 Q 200 410 240 330 T 280 310" stroke="${accent}" stroke-width="2.5" fill="none" />
        <circle cx="240" cy="330" r="4" fill="${accent}" />
      </g>
    `;
  } else {
    motifSvg = `
      <g opacity="0.15">
        <circle cx="200" cy="380" r="60" stroke="${accent}" stroke-width="1.5" fill="none" />
        <circle cx="200" cy="380" r="30" fill="${accent}" />
      </g>
    `;
  }

  const titleLinesSvg = lines
    .map(
      (line, idx) =>
        `<text x="36" y="${130 + idx * 36}" fill="${textColor}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="28" font-weight="800" letter-spacing="-0.5">${line}</text>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" width="100%" height="100%">
    <defs>
      <linearGradient id="coverBg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${bg1}" />
        <stop offset="100%" stop-color="${bg2}" />
      </linearGradient>
    </defs>
    <rect width="400" height="560" fill="url(#coverBg)" rx="6" />
    
    <!-- Spine shadow depth -->
    <rect width="16" height="560" fill="black" opacity="0.32" />
    <line x1="16" y1="0" x2="16" y2="560" stroke="white" stroke-opacity="0.1" stroke-width="0.7" />

    <!-- Top Tagline & Discipline -->
    <text x="36" y="46" fill="${accent}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="10" font-weight="700" letter-spacing="1.5">${safeTagline}</text>
    <text x="36" y="62" fill="${subtextColor}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="11" font-weight="600" letter-spacing="0.5">${safeCategory}</text>
    <line x1="36" y1="76" x2="120" y2="76" stroke="${accent}" stroke-width="1.5" opacity="0.7" />

    <!-- Title Lines -->
    ${titleLinesSvg}

    <!-- Author -->
    <text x="36" y="${140 + lines.length * 36}" fill="${subtextColor}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="14" font-weight="500">${safeAuthor}</text>

    <!-- Visual Centerpiece Motif -->
    ${motifSvg}

    <!-- Bottom Footer Bar -->
    <rect x="0" y="525" width="400" height="35" fill="black" opacity="0.25" />
    <text x="36" y="547" fill="${subtextColor}" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" font-size="9" font-weight="600" letter-spacing="1">BOOKNEST LIBRARY COLLECTION</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

// Pre-generated distinct covers for all standard institutional library books
const CURATED_COVERS = {
  'clean code': cleanCodeCover,
  'everyday things': designCover,
  'design of everyday': designCover,
  'atomic habits': atomicCover,
  'thinking, fast': thinkingCover,
  'fast and slow': thinkingCover,
  'dune': duneCover,

  'designing data-intensive': createEditorialCoverUri({
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    category: 'Technology',
    bg1: '#1E293B',
    bg2: '#0F172A',
    accent: '#F43F5E',
    tagline: "O'REILLY MEDIA",
    motifType: 'code',
  }),

  'clean architecture': createEditorialCoverUri({
    title: 'Clean Architecture: Craftsman Guide',
    author: 'Robert C. Martin',
    category: 'Technology',
    bg1: '#0B192C',
    bg2: '#1E3E62',
    accent: '#00D2D3',
    tagline: 'PRENTICE HALL PTR',
    motifType: 'code',
  }),

  'structure and interpretation': createEditorialCoverUri({
    title: 'Structure & Interpretation of Computer Programs',
    author: 'Harold Abelson, Gerald Jay Sussman',
    category: 'Technology',
    bg1: '#2E0249',
    bg2: '#570A57',
    accent: '#F806CC',
    tagline: 'MIT PRESS TEXTBOOK',
    motifType: 'code',
  }),

  'introduction to algorithms': createEditorialCoverUri({
    title: 'Introduction to Algorithms (CLRS)',
    author: 'Cormen, Leiserson, Rivest, Stein',
    category: 'Computer Science',
    bg1: '#0F172A',
    bg2: '#1E293B',
    accent: '#38BDF8',
    tagline: 'MIT PRESS STANDARD',
    motifType: 'algorithms',
  }),

  'to kill a mockingbird': createEditorialCoverUri({
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    category: 'Literature',
    bg1: '#2A1B40',
    bg2: '#1D132D',
    accent: '#F59E0B',
    tagline: 'HARPER PERENNIAL CLASSIC',
    motifType: 'literature',
  }),

  '1984': createEditorialCoverUri({
    title: 'Nineteen Eighty-Four (1984)',
    author: 'George Orwell',
    category: 'Literature',
    bg1: '#1C1917',
    bg2: '#0C0A09',
    accent: '#EF4444',
    tagline: 'SECKER & WARBURG DYSTOPIA',
    motifType: 'dystopian',
  }),

  'great gatsby': createEditorialCoverUri({
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    category: 'Literature',
    bg1: '#031E3E',
    bg2: '#010B18',
    accent: '#FBBF24',
    tagline: 'CHARLES SCRIBNER CLASSIC',
    motifType: 'literature',
  }),

  'pride and prejudice': createEditorialCoverUri({
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    category: 'Literature',
    bg1: '#143628',
    bg2: '#0B1F17',
    accent: '#E2E8F0',
    tagline: 'T. EGERTON REGENCY NOVEL',
    motifType: 'literature',
  }),

  'brief history of time': createEditorialCoverUri({
    title: 'A Brief History of Time',
    author: 'Stephen Hawking',
    category: 'Science',
    bg1: '#020617',
    bg2: '#0F172A',
    accent: '#38BDF8',
    tagline: 'BANTAM DELL ASTROPHYSICS',
    motifType: 'cosmos',
  }),

  'cosmos': createEditorialCoverUri({
    title: 'Cosmos: A Personal Voyage',
    author: 'Carl Sagan',
    category: 'Science',
    bg1: '#0A0E2A',
    bg2: '#1A184D',
    accent: '#FBBF24',
    tagline: 'RANDOM HOUSE COSMOLOGY',
    motifType: 'cosmos',
  }),

  'selfish gene': createEditorialCoverUri({
    title: 'The Selfish Gene',
    author: 'Richard Dawkins',
    category: 'Science',
    bg1: '#064E3B',
    bg2: '#022C22',
    accent: '#34D399',
    tagline: 'OXFORD UNIVERSITY PRESS',
    motifType: 'science',
  }),

  'meditations': createEditorialCoverUri({
    title: 'Meditations of Marcus Aurelius',
    author: 'Marcus Aurelius',
    category: 'Philosophy',
    bg1: '#262626',
    bg2: '#171717',
    accent: '#E5E5E5',
    tagline: 'ROMAN STOIC PHILOSOPHY',
    motifType: 'philosophy',
  }),

  'beyond good and evil': createEditorialCoverUri({
    title: 'Beyond Good and Evil',
    author: 'Friedrich Nietzsche',
    category: 'Philosophy',
    bg1: '#1E1E24',
    bg2: '#111113',
    accent: '#E11D48',
    tagline: 'CRITICAL PHILOSOPHY',
    motifType: 'philosophy',
  }),

  'republic': createEditorialCoverUri({
    title: 'The Republic of Plato',
    author: 'Plato',
    category: 'Philosophy',
    bg1: '#1F2937',
    bg2: '#111827',
    accent: '#60A5FA',
    tagline: 'CLASSICAL ATHENIAN DIALOGUE',
    motifType: 'philosophy',
  }),

  'linear algebra': createEditorialCoverUri({
    title: 'Linear Algebra & Applications',
    author: 'Gilbert Strang',
    category: 'Mathematics',
    bg1: '#1E1B4B',
    bg2: '#2E1065',
    accent: '#A78BFA',
    tagline: 'WELLESLEY-CAMBRIDGE PRESS',
    motifType: 'math',
  }),

  'calculus': createEditorialCoverUri({
    title: 'Calculus: Early Transcendentals',
    author: 'James Stewart',
    category: 'Mathematics',
    bg1: '#0B2447',
    bg2: '#19376D',
    accent: '#576CBC',
    tagline: 'CENGAGE LEARNING STEM',
    motifType: 'math',
  }),
};

/**
 * Returns an authentic high-resolution vector book cover for any book record.
 * Never falls back to generic Unsplash stock photos.
 */
export const getBookCoverAsset = (book) => {
  if (!book) return cleanCodeCover;

  // 1. If book has an explicit external image URL, upgrade to HTTPS if needed and use it
  if (
    book.coverUrl &&
    (book.coverUrl.startsWith('https://') ||
      book.coverUrl.startsWith('http://') ||
      book.coverUrl.startsWith('data:image/svg+xml'))
  ) {
    if (book.coverUrl.startsWith('http://ecx.images-amazon.com/')) {
      return 'https://' + book.coverUrl.slice(7);
    }
    return book.coverUrl;
  }

  const title = (book.title || '').toLowerCase();

  // 2. Check curated vector designs for standard baseline titles
  for (const [key, asset] of Object.entries(CURATED_COVERS)) {
    if (title.includes(key)) {
      return asset;
    }
  }

  // 3. Dynamic SVG generation for unmapped titles
  return createEditorialCoverUri({
    title: book.title || 'Institutional Holding',
    author: book.author || 'Author',
    category: book.category || 'General',
    tagline: 'BOOKNEST ARCHIVE',
  });
};
