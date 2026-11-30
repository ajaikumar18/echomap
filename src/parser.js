const { matchCanonicalLandmarks, VARIANT_INDEX } = require('./dictionary');

const TYPE_ICONS = {
  shop: '🏪',
  temple: '🛕',
  gate: '🚧',
  staircase: '🪜',
  'tea stall': '☕',
  house: '🏠',
  other: '📍'
};

const RELATION_PATTERNS = [
  { relation: 'opposite', regex: /\b(opposite(?:\s+to)?|across\s+from|in\s+front\s+of|facing|ke\s+samne|samne|edhire|eduru)\b/i },
  { relation: 'beside', regex: /\b(beside|next\s+to|adjacent\s+to|by\s+the\s+side\s+of|ke\s+bagal\s+mein|ke\s+baju\s+mein|bagal\s+mein|baju\s+mein|pakkathula|pakkana|pakkadalli)\b/i },
  { relation: 'behind', regex: /\b(behind|at\s+the\s+back\s+of|ke\s+peeche|peeche|pinnadi|venaka|hinde)\b/i },
  { relation: 'near', regex: /\b(near|close\s+to|ke\s+paas|paas|kitta|daggara|hattira)\b/i }
];

// Common English words that should NOT be flagged as unrecognized regional words
const COMMON_ENGLISH_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for', 'from', 'with',
  'by', 'is', 'are', 'was', 'be', 'it', 'its', 'that', 'this', 'there', 'my', 'our',
  'your', 'then', 'after', 'next', 'first', 'second', 'third', 'last', 'take', 'turn',
  'left', 'right', 'straight', 'go', 'walk', 'come', 'find', 'look', 'see', 'stop',
  'opposite', 'across', 'front', 'facing', 'beside', 'behind', 'near', 'close',
  'big', 'small', 'tiny', 'tall', 'old', 'new', 'closed', 'shut', 'open', 'broken',
  'red', 'blue', 'green', 'yellow', 'white', 'black', 'orange', 'pink', 'brown', 'grey',
  'gray', 'dark', 'light', 'bright', 'painted', 'wooden', 'iron', 'steel', 'metal',
  'railing', 'wall', 'door', 'roof', 'floor', 'corner', 'lane', 'street', 'road',
  'cross', 'main', 'dead', 'end', 'number', 'no', 'one', 'two', 'three', 'four', 'five',
  'six', 'seven', 'eight', 'nine', 'ten', 'outside', 'inside', 'upstairs', 'downstairs',
  'ground', 'first', 'second', 'third', 'narrow', 'wide', 'tree', 'trees', 'park',
  'board', 'sign', 'light', 'pole', 'post', 'pillar', 'car', 'bike', 'auto', 'stand',
  'center', 'centre', 'clinic', 'hospital', 'office', 'hotel', 'restaurant', 'mess',
  'juice', 'tailor', 'salon', 'parlour', 'parlor', 'hardware', 'electrical', 'laundry',
  'depot', 'circle', 'junction', 'bridge', 'flyover', 'metro', 'station', 'parked',
  // Common Hindi / Tamil / Telugu / Kannada connector words used when code-mixing
  'ke', 'ki', 'ka', 'ko', 'mein', 'me', 'se', 'pe', 'par', 'wala', 'wali', 'wale', 'ek', 'aur',
  'samne', 'baju', 'bagal', 'paas', 'peeche', 'phir', 'uske', 'baad', 'kitta', 'pakkathula',
  'edhire', 'eduru', 'daggara', 'hattira', 'venaka', 'hinde', 'pinnadi', 'apram', 'athukku'
]);

const DICTIONARY_WORDS = new Set(
  VARIANT_INDEX.flatMap((item) => item.variant.split(/\s+/))
);

/**
 * Splits a segment further only when it contains multiple spatial relation
 * clauses without commas (e.g. "temple opposite gate beside tea stall").
 * A single relation like "the closed shop opposite the gate" stays one card.
 */
function splitSecondaryRelations(segment) {
  const combinedRegex = /\b(opposite(?:\s+to)?|across\s+from|in\s+front\s+of|facing|beside|next\s+to|adjacent\s+to|behind|near|close\s+to)\b/gi;
  const hits = [];
  let m;
  while ((m = combinedRegex.exec(segment)) !== null) {
    hits.push({ index: m.index, text: m[0] });
  }

  if (hits.length <= 1) {
    return [segment];
  }

  const parts = [];
  let start = 0;
  // Keep the first relation attached to its subject; split at 2nd, 3rd, etc.
  for (let i = 1; i < hits.length; i++) {
    const splitPos = hits[i].index;
    const chunk = segment.slice(start, splitPos).trim();
    if (chunk) parts.push(chunk);
    start = splitPos;
  }
  const tail = segment.slice(start).trim();
  if (tail) parts.push(tail);
  return parts;
}

/**
 * Detects the primary spatial relation in a clause.
 */
function detectRelation(clause) {
  let earliest = { relation: 'none', index: Infinity };
  for (const { relation, regex } of RELATION_PATTERNS) {
    const m = regex.exec(clause);
    if (m && m.index < earliest.index) {
      earliest = { relation, index: m.index };
    }
  }
  return earliest.relation;
}

/**
 * Finds unrecognized regional or proper words in a clause so the UI can ask
 * "Did you mean this word as written?".
 */
function findUnknownWords(clause) {
  const cleaned = clause.replace(/[.,!?;:"'()]/g, ' ');
  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const unknown = [];

  for (const rawToken of tokens) {
    // Any non-Latin script token (Tamil, Hindi, Kannada, Telugu) not matched verbatim
    const hasNonAscii = /[^\x00-\x7F]/.test(rawToken);
    const lower = rawToken.toLowerCase();
    if (/^\d+$/.test(lower) || lower.length <= 1) continue;

    if (hasNonAscii) {
      unknown.push(rawToken);
      continue;
    }

    if (!COMMON_ENGLISH_WORDS.has(lower) && !DICTIONARY_WORDS.has(lower)) {
      unknown.push(rawToken);
    }
  }

  return unknown;
}

/**
 * Splits a spoken or typed description into ordered landmark cards.
 * @param {string} text
 * @returns {{ cards: Array<object>, wordCount: number, isShort: boolean, unknownWords: string[] }}
 */
function parseDescription(text) {
  if (!text || typeof text !== 'string' || !text.trim()) {
    throw new Error('Description text is required');
  }

  const normalized = text.trim().replace(/\s+/g, ' ');
  const words = normalized.split(/\s+/).filter(Boolean);

  // Split on sequence connectors ("and then", "after that", "then", "next" not followed by "to")
  // and punctuation (, ; .) plus regional connectors.
  const sequenceSplitter = /(?:\s*(?:,|;|\.)\s*|\b(?:and\s+then|after\s+that|then|phir|uske\s+baad|athukku\s+apram|apram|tarvata|aamele)\b|\bnext(?!\s+to)\b)/gi;

  const rawSegments = normalized
    .split(sequenceSplitter)
    .map((s) => s.trim())
    .filter(Boolean);

  const clauses = [];
  for (const seg of rawSegments) {
    for (const part of splitSecondaryRelations(seg)) {
      if (part) clauses.push(part);
    }
  }

  const allUnknown = new Set();
  const cards = clauses.map((clause) => {
    const relation = detectRelation(clause);
    const matches = matchCanonicalLandmarks(clause);
    const primary = matches[0] || null;
    const type = primary ? primary.type : 'other';
    const icon = primary ? primary.icon : TYPE_ICONS.other;
    const canonicalIds = [...new Set(matches.map((m) => m.canonical))];
    const ephemeralWarning = matches.find((m) => m.ephemeralWarning)?.ephemeralWarning || null;
    const unknownWords = findUnknownWords(clause);
    unknownWords.forEach((w) => allUnknown.add(w));

    return {
      text: clause,
      type,
      relation,
      icon,
      canonical: primary ? primary.canonical : null,
      canonicalIds,
      ephemeralWarning,
      unknownWords
    };
  });

  return {
    cards,
    wordCount: words.length,
    isShort: words.length < 5,
    unknownWords: Array.from(allUnknown)
  };
}

module.exports = {
  parseDescription,
  detectRelation,
  TYPE_ICONS
};
