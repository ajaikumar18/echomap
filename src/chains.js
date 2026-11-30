const fs = require('fs');
const path = require('path');
const { matchCanonicalLandmarks } = require('./dictionary');

const DEFAULT_SEED_PATH = path.join(__dirname, '..', 'data', 'seed.json');
const DEFAULT_STORE_PATH = path.join(__dirname, '..', 'data', 'store.json');

const MERGE_DISTANCE_METERS = 150;

function distanceMeters(pinA, pinB) {
  if (
    !pinA || !pinB ||
    typeof pinA.lat !== 'number' || typeof pinA.lng !== 'number' ||
    typeof pinB.lat !== 'number' || typeof pinB.lng !== 'number'
  ) {
    return Infinity;
  }
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(pinB.lat - pinA.lat);
  const dLng = toRad(pinB.lng - pinA.lng);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(pinA.lat)) * Math.cos(toRad(pinB.lat)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function getLandmarkCanonicals(lm) {
  const set = new Set();
  if (lm.canonical) set.add(lm.canonical);
  if (Array.isArray(lm.canonicalIds)) {
    for (const id of lm.canonicalIds) {
      if (id) set.add(id);
    }
  }
  if (set.size === 0 && lm.text) {
    for (const m of matchCanonicalLandmarks(lm.text)) {
      set.add(m.canonical);
    }
  }
  return set;
}

function getChainCanonicals(landmarks) {
  const set = new Set();
  for (const lm of landmarks || []) {
    for (const id of getLandmarkCanonicals(lm)) {
      set.add(id);
    }
  }
  return set;
}

/**
 * Aligns merged landmarks that share canonical anchors into concise consensus
 * steps so riders hear non-redundant directions with agreement counts and aliases.
 */
function buildConsensusSteps(landmarks) {
  const groups = [];
  for (const lm of landmarks || []) {
    const lmCanonicals = getLandmarkCanonicals(lm);
    const matches = matchCanonicalLandmarks(lm.text || '');
    const ephemeralWarning = lm.ephemeralWarning || matches.find((m) => m.ephemeralWarning)?.ephemeralWarning || null;

    let matchedGroup = null;
    for (const g of groups) {
      const shared = [...lmCanonicals].filter((id) => g.canonicalSet.has(id));
      if (shared.length > 0 && (lm.type === g.type || lmCanonicals.has(g.canonical) || g.canonicalSet.has(lm.canonical))) {
        matchedGroup = g;
        break;
      }
      // Also group if both share the exact primary anchor (e.g. gate + staircase)
      if (shared.length > 0 && !groups.some((other) => other !== g && [...lmCanonicals].some((id) => other.canonicalSet.has(id)))) {
        matchedGroup = g;
        break;
      }
    }

    if (matchedGroup) {
      matchedGroup.agreementCount += 1;
      for (const id of lmCanonicals) matchedGroup.canonicalSet.add(id);
      const cleanText = String(lm.text || '').trim();
      if (cleanText && cleanText.toLowerCase() !== matchedGroup.text.toLowerCase() && !matchedGroup.aliases.includes(cleanText)) {
        matchedGroup.aliases.push(cleanText);
      }
      if (!matchedGroup.ephemeralWarning && ephemeralWarning) {
        matchedGroup.ephemeralWarning = ephemeralWarning;
      }
    } else {
      groups.push({
        text: lm.text,
        type: lm.type || 'other',
        relation: lm.relation || 'none',
        icon: lm.icon || '📍',
        canonical: lm.canonical || null,
        canonicalIds: Array.from(lmCanonicals),
        canonicalSet: lmCanonicals,
        agreementCount: 1,
        aliases: [],
        ephemeralWarning
      });
    }
  }

  return groups.map(({ canonicalSet, ...rest }) => rest);
}

class ChainStore {
  constructor(options = {}) {
    this.seedPath = options.seedPath || DEFAULT_SEED_PATH;
    this.storePath = options.storePath || DEFAULT_STORE_PATH;
    this.chains = [];
    this.load();
  }

  load() {
    let loaded = null;
    if (fs.existsSync(this.storePath)) {
      try {
        const raw = fs.readFileSync(this.storePath, 'utf8');
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) loaded = parsed;
      } catch (_err) {
        // Ignore corrupt/unreadable store and fall back to seed
      }
    }

    if (!loaded && fs.existsSync(this.seedPath)) {
      const raw = fs.readFileSync(this.seedPath, 'utf8');
      loaded = JSON.parse(raw);
    }

    this.chains = Array.isArray(loaded) ? loaded.map((c) => this._normalizeChain(c)) : [];
  }

  _normalizeChain(c) {
    const landmarks = Array.isArray(c.landmarks) ? c.landmarks : [];
    const confidence = typeof c.confidence === 'number' ? Math.max(0, Math.min(100, c.confidence)) : 50;
    return {
      id: String(c.id),
      orderLabel: c.orderLabel || `Order #${c.id}`,
      neighbourhood: c.neighbourhood || 'Unmapped Area',
      city: c.city || 'Chennai',
      language: c.language || 'en-IN',
      pin: c.pin && typeof c.pin.lat === 'number' && typeof c.pin.lng === 'number'
        ? { lat: c.pin.lat, lng: c.pin.lng }
        : { lat: 13.0827, lng: 80.2707 },
      landmarks,
      consensusSteps: buildConsensusSteps(landmarks),
      confidence,
      needsVerification: confidence < 40,
      confirmedDeliveries: typeof c.confirmedDeliveries === 'number' ? c.confirmedDeliveries : 0,
      customerCount: typeof c.customerCount === 'number' ? c.customerCount : 1,
      firstAttemptSucceeded: typeof c.firstAttemptSucceeded === 'boolean' ? c.firstAttemptSucceeded : null,
      createdAt: c.createdAt || new Date().toISOString(),
      updatedAt: c.updatedAt || new Date().toISOString()
    };
  }

  persist() {
    try {
      fs.writeFileSync(this.storePath, JSON.stringify(this.chains, null, 2), 'utf8');
      return true;
    } catch (_err) {
      return false;
    }
  }

  getAll() {
    return this.chains;
  }

  getById(id) {
    return this.chains.find((c) => c.id === String(id)) || null;
  }

  saveChain({ orderLabel, neighbourhood, city, language, pin, landmarks }) {
    if (!Array.isArray(landmarks) || landmarks.length === 0) {
      throw new Error('At least one landmark card is required');
    }

    const incomingPin = pin && typeof pin.lat === 'number' && typeof pin.lng === 'number'
      ? { lat: pin.lat, lng: pin.lng }
      : null;

    if (!incomingPin) {
      throw new Error('A valid pin with numeric lat and lng is required');
    }

    const incomingCanonicals = getChainCanonicals(landmarks);

    let mergeTarget = null;
    let sharedCanonicals = [];

    for (const existing of this.chains) {
      const dist = distanceMeters(existing.pin, incomingPin);
      if (dist <= MERGE_DISTANCE_METERS) {
        const existingCanonicals = getChainCanonicals(existing.landmarks);
        const shared = [...incomingCanonicals].filter((id) => existingCanonicals.has(id));
        if (shared.length > 0) {
          mergeTarget = existing;
          sharedCanonicals = shared;
          break;
        }
      }
    }

    if (mergeTarget) {
      const existingTexts = new Set(
        mergeTarget.landmarks.map((l) => String(l.text || '').trim().toLowerCase())
      );
      for (const lm of landmarks) {
        const normalizedText = String(lm.text || '').trim().toLowerCase();
        if (normalizedText && !existingTexts.has(normalizedText)) {
          mergeTarget.landmarks.push(lm);
          existingTexts.add(normalizedText);
        }
      }
      mergeTarget.customerCount = (mergeTarget.customerCount || 1) + 1;
      mergeTarget.consensusSteps = buildConsensusSteps(mergeTarget.landmarks);
      mergeTarget.updatedAt = new Date().toISOString();
      this.persist();

      return {
        chain: mergeTarget,
        merged: true,
        sharedLandmarks: sharedCanonicals,
        message: `${mergeTarget.customerCount} customers agree`
      };
    }

    const nextId = `chain-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
    const newChain = this._normalizeChain({
      id: nextId,
      orderLabel: orderLabel || `Order #${1040 + this.chains.length + 1}`,
      neighbourhood: neighbourhood || 'Customer Neighbourhood',
      city: city || 'Chennai',
      language: language || 'en-IN',
      pin: incomingPin,
      landmarks,
      confidence: 50,
      confirmedDeliveries: 0,
      customerCount: 1
    });

    this.chains.unshift(newChain);
    this.persist();

    return {
      chain: newChain,
      merged: false,
      sharedLandmarks: [],
      message: 'Saved new landmark chain'
    };
  }

  applyFeedback(id, { found, wrongStep, replacementLandmark }) {
    const chain = this.getById(id);
    if (!chain) {
      return null;
    }
    if (typeof found !== 'boolean') {
      throw new Error('feedback requires boolean "found"');
    }

    if (found) {
      chain.confidence = Math.min(100, chain.confidence + 10);
      chain.confirmedDeliveries += 1;
      // Record first-attempt outcome (only the very first feedback counts)
      if (chain.firstAttemptSucceeded === null) chain.firstAttemptSucceeded = true;
    } else {
      chain.confidence = Math.max(0, chain.confidence - 15);
      if (chain.firstAttemptSucceeded === null) chain.firstAttemptSucceeded = false;
      if (
        replacementLandmark &&
        typeof wrongStep === 'number' &&
        wrongStep >= 1 &&
        wrongStep <= chain.landmarks.length
      ) {
        chain.landmarks[wrongStep - 1] = replacementLandmark;
      }
    }

    chain.needsVerification = chain.confidence < 40;
    chain.consensusSteps = buildConsensusSteps(chain.landmarks);
    chain.updatedAt = new Date().toISOString();
    this.persist();

    return {
      chain,
      reply: found ? 'Great, thank you' : 'Which step was wrong?'
    };
  }
}

module.exports = {
  ChainStore,
  distanceMeters,
  buildConsensusSteps,
  MERGE_DISTANCE_METERS
};
