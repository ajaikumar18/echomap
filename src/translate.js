const {
  lookupCanonical,
  matchCanonicalLandmarks,
  MODIFIER_LEXICON
} = require('./dictionary');

const SUPPORTED_LANGS = ['en', 'hi', 'ta', 'kn', 'te'];

const PHRASE_TABLE = {
  en: {
    step: 'Step',
    stepOrdinals: ['one', 'two', 'three', 'four', 'five', 'six'],
    find: 'find',
    lookFor: 'look for',
    opposite: 'opposite',
    beside: 'beside',
    behind: 'behind',
    near: 'near',
    none: '',
    isThisRight: 'Is this right?',
    greatThankYou: 'Great, thank you.',
    whichStepWrong: 'Which step was wrong?'
  },
  hi: {
    step: 'कदम',
    stepOrdinals: ['एक', 'दो', 'तीन', 'चार', 'पाँच', 'छह'],
    find: 'ढूंढें',
    lookFor: 'देखें',
    opposite: 'के सामने',
    beside: 'के बगल में',
    behind: 'के पीछे',
    near: 'के पास',
    none: '',
    isThisRight: 'क्या यह सही है?',
    greatThankYou: 'बढ़िया, धन्यवाद।',
    whichStepWrong: 'कौन सा कदम गलत था?'
  },
  ta: {
    step: 'படி',
    stepOrdinals: ['ஒன்று', 'இரண்டு', 'மூன்று', 'நான்கு', 'ஐந்து', 'ஆறு'],
    find: 'தேடுங்கள்',
    lookFor: 'பாருங்கள்',
    opposite: 'எதிரே',
    beside: 'பக்கத்தில்',
    behind: 'பின்னால்',
    near: 'அருகில்',
    none: '',
    isThisRight: 'இது சரியா?',
    greatThankYou: 'நன்றி, அருமை.',
    whichStepWrong: 'எந்த படி தவறாக இருந்தது?'
  },
  kn: {
    step: 'ಹಂತ',
    stepOrdinals: ['ಒಂದು', 'ಎರಡು', 'ಮೂರು', 'ನಾಲ್ಕು', 'ಐದು', 'ಆರು'],
    find: 'ಹುಡುಕಿ',
    lookFor: 'ನೋಡಿ',
    opposite: 'ಎದುರು',
    beside: 'ಪಕ್ಕದಲ್ಲಿ',
    behind: 'ಹಿಂದೆ',
    near: 'ಹತ್ತಿರ',
    none: '',
    isThisRight: 'ಇದು ಸರಿಯೇ?',
    greatThankYou: 'ಧನ್ಯವಾದಗಳು, ತುಂಬಾ ಒಳ್ಳೆಯದು.',
    whichStepWrong: 'ಯಾವ ಹಂತ ತಪ್ಪಾಗಿತ್ತು?'
  },
  te: {
    step: 'దశ',
    stepOrdinals: ['ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'అయిదు', 'ఆరు'],
    find: 'వెతకండి',
    lookFor: 'చూడండి',
    opposite: 'ఎదురుగా',
    beside: 'పక్కన',
    behind: 'వెనుక',
    near: 'దగ్గర',
    none: '',
    isThisRight: 'ఇది సరైనదేనా?',
    greatThankYou: 'ధన్యవాదాలు.',
    whichStepWrong: 'ఏ దశ తప్పుగా ఉంది?'
  }
};

// Phonetic Romanized equivalents so browsers without native Indian TTS voices
// can still pronounce regional steps aloud using an en-IN voice.
const ROMAN_PHRASE_TABLE = {
  hi: {
    step: 'Kadam',
    stepOrdinals: ['ek', 'do', 'teen', 'chaar', 'paanch', 'chhe'],
    find: 'dhoondhein',
    lookFor: 'dekhein',
    opposite: 'ke saamne',
    beside: 'ke bagal mein',
    behind: 'ke peeche',
    near: 'ke paas',
    none: '',
    greatThankYou: 'Badhiya, dhanyavaad.',
    whichStepWrong: 'Kaun sa kadam galat tha?'
  },
  ta: {
    step: 'Padi',
    stepOrdinals: ['ondru', 'irandu', 'moondru', 'naangu', 'aindhu', 'aaru'],
    find: 'thedungal',
    lookFor: 'paarungal',
    opposite: 'edhire',
    beside: 'pakkathil',
    behind: 'pinnaal',
    near: 'arugil',
    none: '',
    greatThankYou: 'Nandri, arumai.',
    whichStepWrong: 'Endha padi thavaraga irundhadhu?'
  },
  kn: {
    step: 'Hanta',
    stepOrdinals: ['ondu', 'eradu', 'mooru', 'naalku', 'aidu', 'aaru'],
    find: 'huduki',
    lookFor: 'nodi',
    opposite: 'eduru',
    beside: 'pakkadalli',
    behind: 'hinde',
    near: 'hattira',
    none: '',
    greatThankYou: 'Dhanyavaadagalu, tumba olleyadu.',
    whichStepWrong: 'Yaava hanta tappagittu?'
  },
  te: {
    step: 'Dasha',
    stepOrdinals: ['okati', 'rendu', 'moodu', 'naalugu', 'aidu', 'aaru'],
    find: 'vetakandi',
    lookFor: 'choodandi',
    opposite: 'eduruga',
    beside: 'pakkana',
    behind: 'venuka',
    near: 'daggara',
    none: '',
    greatThankYou: 'Dhanyavaadaalu.',
    whichStepWrong: 'Ye dasha tappuga undi?'
  }
};

function normalizeLangCode(lang) {
  if (!lang || typeof lang !== 'string') return 'en';
  const short = lang.toLowerCase().split('-')[0];
  return SUPPORTED_LANGS.includes(short) ? short : 'en';
}

function isApiKeyConfigured(apiKey) {
  return Boolean(apiKey && apiKey.trim() && apiKey.trim() !== 'your_key_here');
}

async function translateWithOptionalKey(text, targetLang, apiKey) {
  if (!isApiKeyConfigured(apiKey) || targetLang === 'en') {
    return null;
  }
  try {
    const url = `https://translation.googleapis.com/language/translate/v2?key=${encodeURIComponent(apiKey)}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ q: text, target: targetLang, format: 'text' }),
      signal: controller.signal
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const data = await res.json();
    return data?.data?.translations?.[0]?.translatedText || null;
  } catch (_err) {
    return null;
  }
}

/**
 * Extracts modifiers (colors, states, building parts) from a clause for offline
 * compositional translation in both native script and Romanized phonetics.
 */
function extractModifiers(text, lang) {
  const lower = (text || '').toLowerCase();
  const nativeMods = [];
  const romanMods = [];
  for (const [eng, forms] of Object.entries(MODIFIER_LEXICON)) {
    const re = new RegExp(`\\b${eng}\\b`, 'i');
    if (re.test(lower)) {
      if (forms.native[lang]) nativeMods.push(forms.native[lang]);
      if (forms.roman[lang]) romanMods.push(forms.roman[lang]);
    }
  }
  return { nativeMods, romanMods };
}

/**
 * Composes an offline SOV translation using all matched landmarks in the clause
 * plus domain modifiers and relation markers.
 */
function composeOfflinePhrase(lm, lang) {
  const matches = matchCanonicalLandmarks(lm.text || '');
  const phrases = PHRASE_TABLE[lang];
  const romanPhrases = ROMAN_PHRASE_TABLE[lang];
  const relKey = lm.relation && phrases[lm.relation] !== undefined ? lm.relation : 'none';
  const relNative = phrases[relKey] || '';
  const relRoman = romanPhrases ? romanPhrases[relKey] || '' : '';

  const { nativeMods, romanMods } = extractModifiers(lm.text || '', lang);

  // Deduplicate modifiers already baked into a canonical landmark (e.g. "closed shop" + "closed")
  const primaryMatch = matches[0] || (lm.canonical ? { canonical: lm.canonical, ...lookupCanonical(lm.canonical) } : null);
  const anchorMatch = matches.length > 1 ? matches[1] : null;

  const primaryNative = primaryMatch ? primaryMatch.names?.[lang] : null;
  const primaryRoman = primaryMatch ? primaryMatch.romanNames?.[lang] : null;
  const anchorNative = anchorMatch ? anchorMatch.names?.[lang] : null;
  const anchorRoman = anchorMatch ? anchorMatch.romanNames?.[lang] : null;

  // Filter out redundant "closed"/"shut" modifier if primary landmark is already closed_shop
  const filteredIndices = nativeMods
    .map((m, i) => ({ m, r: romanMods[i] }))
    .filter(({ r }) => !(primaryMatch?.canonical === 'closed_shop' && r === (MODIFIER_LEXICON.closed.roman[lang])));

  const modNativeStr = filteredIndices.map((x) => x.m).join(' ');
  const modRomanStr = filteredIndices.map((x) => x.r).join(' ');

  let nativeBody;
  let romanBody;

  if (anchorNative && relNative && primaryNative) {
    // SOV: [Anchor] [Relation] [Modifiers] [Primary]
    nativeBody = `${anchorNative} ${relNative} ${modNativeStr ? `${modNativeStr} ` : ''}${primaryNative}`.trim();
    romanBody = `${anchorRoman} ${relRoman} ${modRomanStr ? `${modRomanStr} ` : ''}${primaryRoman}`.trim();
  } else if (primaryNative) {
    nativeBody = `${relNative ? `${relNative} ` : ''}${modNativeStr ? `${modNativeStr} ` : ''}${primaryNative}`.trim();
    romanBody = `${relRoman ? `${relRoman} ` : ''}${modRomanStr ? `${modRomanStr} ` : ''}${primaryRoman}`.trim();
  } else {
    nativeBody = `${modNativeStr ? `${modNativeStr} ` : ''}${relNative ? `${relNative} ` : ''}"${lm.text}"`.trim();
    romanBody = `${modRomanStr ? `${modRomanStr} ` : ''}${relRoman ? `${relRoman} ` : ''}${lm.text}`.trim();
  }

  return {
    nativeBody,
    romanBody,
    canonicalTranslated: primaryNative || null,
    relationTranslated: relNative,
    ephemeralWarning: matches.find((m) => m.ephemeralWarning)?.ephemeralWarning || null
  };
}

/**
 * Translates a landmark chain (or its consensus steps) into the requested language.
 */
async function translateChain(chain, rawLang, apiKey = process.env.OPTIONAL_TRANSLATE_API_KEY) {
  const lang = normalizeLangCode(rawLang);
  const phrases = PHRASE_TABLE[lang];
  const romanPhrases = ROMAN_PHRASE_TABLE[lang];
  const usingApiKey = isApiKeyConfigured(apiKey);

  // Prefer aligned consensus steps if available so riders don't hear duplicate merged landmarks
  const sourceSteps =
    Array.isArray(chain.consensusSteps) && chain.consensusSteps.length > 0
      ? chain.consensusSteps
      : chain.landmarks || [];

  const steps = await Promise.all(
    sourceSteps.map(async (lm, idx) => {
      const stepNumWord = phrases.stepOrdinals[idx] || String(idx + 1);
      const romanStepWord = romanPhrases ? romanPhrases.stepOrdinals[idx] || String(idx + 1) : stepNumWord;
      const verb = idx % 2 === 0 ? phrases.find : phrases.lookFor;
      const romanVerb = romanPhrases ? (idx % 2 === 0 ? romanPhrases.find : romanPhrases.lookFor) : verb;

      let ephemeralWarning = lm.ephemeralWarning || null;
      if (!ephemeralWarning) {
        const matched = matchCanonicalLandmarks(lm.text || '');
        ephemeralWarning = matched.find((m) => m.ephemeralWarning)?.ephemeralWarning || null;
      }

      if (lang === 'en') {
        return {
          stepNumber: idx + 1,
          originalText: lm.text,
          translatedStepText: `${phrases.step} ${stepNumWord}: ${verb} ${lm.text}`,
          spokenPrompt: `${phrases.step} ${stepNumWord}, ${verb} ${lm.text}.`,
          phoneticPrompt: `${phrases.step} ${stepNumWord}, ${verb} ${lm.text}.`,
          relation: lm.relation || 'none',
          relationTranslated: phrases[lm.relation] || '',
          canonical: lm.canonical || null,
          canonicalTranslated: lm.canonical ? lookupCanonical(lm.canonical)?.names?.en || null : null,
          icon: lm.icon || '📍',
          type: lm.type || 'other',
          agreementCount: lm.agreementCount || 1,
          aliases: lm.aliases || [],
          ephemeralWarning
        };
      }

      const offline = composeOfflinePhrase(lm, lang);
      if (!ephemeralWarning && offline.ephemeralWarning) {
        ephemeralWarning = offline.ephemeralWarning;
      }

      let finalNativeBody = offline.nativeBody;
      if (usingApiKey) {
        const apiTranslated = await translateWithOptionalKey(lm.text, lang, apiKey);
        if (apiTranslated) finalNativeBody = apiTranslated;
      }

      const spokenPrompt = `${phrases.step} ${stepNumWord}, ${finalNativeBody} ${verb}.`;
      const phoneticPrompt = romanPhrases
        ? `${romanPhrases.step} ${romanStepWord}, ${offline.romanBody} ${romanVerb}.`
        : spokenPrompt;

      return {
        stepNumber: idx + 1,
        originalText: lm.text,
        translatedStepText: `${phrases.step} ${stepNumWord}: ${finalNativeBody} ${verb}`,
        spokenPrompt,
        phoneticPrompt,
        relation: lm.relation || 'none',
        relationTranslated: offline.relationTranslated,
        canonical: lm.canonical || null,
        canonicalTranslated: offline.canonicalTranslated,
        icon: lm.icon || '📍',
        type: lm.type || 'other',
        agreementCount: lm.agreementCount || 1,
        aliases: lm.aliases || [],
        ephemeralWarning
      };
    })
  );

  return {
    chainId: chain.id,
    lang,
    usingApiKey,
    notice: usingApiKey
      ? 'Using configured translation API key'
      : 'Translation key not set, using built-in phrases',
    phrases: {
      isThisRight: phrases.isThisRight,
      greatThankYou: phrases.greatThankYou,
      whichStepWrong: phrases.whichStepWrong
    },
    romanPhrases: romanPhrases
      ? {
          greatThankYou: romanPhrases.greatThankYou,
          whichStepWrong: romanPhrases.whichStepWrong
        }
      : null,
    steps
  };
}

module.exports = {
  SUPPORTED_LANGS,
  PHRASE_TABLE,
  ROMAN_PHRASE_TABLE,
  normalizeLangCode,
  isApiKeyConfigured,
  translateChain
};
