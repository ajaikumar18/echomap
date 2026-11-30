/**
 * Canonical landmark dictionary and domain lexicon mapping regional English,
 * Hindi, Tamil, Kannada, and Telugu variants to normalized IDs, native scripts,
 * phonetic Romanized pronunciations, and time-of-day fragility warnings.
 */

const CANONICAL_LANDMARKS = {
  hanuman_temple: {
    id: 'hanuman_temple',
    type: 'temple',
    icon: '🛕',
    names: {
      en: 'Hanuman temple',
      hi: 'हनुमान मंदिर',
      ta: 'அனுமன் கோவில்',
      kn: 'ಹನುಮಾನ್ ದೇವಸ್ಥಾನ',
      te: 'హనుమాన్ గుడి'
    },
    romanNames: {
      hi: 'Hanuman mandir',
      ta: 'Anuman kovil',
      kn: 'Hanuman devasthana',
      te: 'Hanuman gudi'
    },
    variants: [
      'hanuman temple', 'anjaneya temple', 'anjaneya swamy temple',
      'anjaneyar temple', 'anjaneyar kovil', 'monkey god temple',
      'hanuman mandir', 'hanuman gudi', 'anjaneya gudi',
      'bajrangbali mandir', 'maruti mandir', 'anjaneya koil', 'anjaneya kovil',
      'anjaneyar koil', 'hanuman koil', 'hanuman kovil', 'anuman kovil'
    ]
  },
  ganesha_temple: {
    id: 'ganesha_temple',
    type: 'temple',
    icon: '🛕',
    names: {
      en: 'Ganesha temple',
      hi: 'गणेश मंदिर',
      ta: 'விநாயகர் கோவில்',
      kn: 'ಗಣೇಶ ದೇವಸ್ಥಾನ',
      te: 'వినాయక గుడి'
    },
    romanNames: {
      hi: 'Ganesh mandir',
      ta: 'Vinayagar kovil',
      kn: 'Ganesha devasthana',
      te: 'Vinayaka gudi'
    },
    variants: [
      'ganesha temple', 'ganesh temple', 'vinayagar temple',
      'vinayagar kovil', 'pillayar kovil', 'ganpati mandir',
      'ganapati temple', 'vinayaka gudi'
    ]
  },
  mariamman_temple: {
    id: 'mariamman_temple',
    type: 'temple',
    icon: '🛕',
    names: {
      en: 'Amman temple',
      hi: 'देवी मंदिर',
      ta: 'அம்மன் கோவில்',
      kn: 'ಅಮ್ಮನವರ ದೇವಸ್ಥಾನ',
      te: 'అమ్మవారి గుడి'
    },
    romanNames: {
      hi: 'Devi mandir',
      ta: 'Amman kovil',
      kn: 'Ammanavara devasthana',
      te: 'Ammavari gudi'
    },
    variants: [
      'mariamman temple', 'amman temple', 'amman kovil',
      'devi mandir', 'amma gudi', 'durga temple'
    ]
  },
  shiva_temple: {
    id: 'shiva_temple',
    type: 'temple',
    icon: '🛕',
    names: {
      en: 'Shiva temple',
      hi: 'शिव मंदिर',
      ta: 'சிவன் கோவில்',
      kn: 'ಶಿವ ದೇವಸ್ಥಾನ',
      te: 'శివాలయం'
    },
    romanNames: {
      hi: 'Shiv mandir',
      ta: 'Sivan kovil',
      kn: 'Shiva devasthana',
      te: 'Shivalayam'
    },
    variants: [
      'shiva temple', 'shiva mandir', 'sivan kovil',
      'shivalaya', 'eshwara temple', 'mahadev mandir'
    ]
  },
  temple: {
    id: 'temple',
    type: 'temple',
    icon: '🛕',
    names: {
      en: 'temple',
      hi: 'मंदिर',
      ta: 'கோவில்',
      kn: 'ದೇವಸ್ಥಾನ',
      te: 'గుడి'
    },
    romanNames: {
      hi: 'mandir',
      ta: 'kovil',
      kn: 'devasthana',
      te: 'gudi'
    },
    variants: [
      'temple', 'mandir', 'kovil', 'koil', 'gudi', 'devasthanam', 'devalaya'
    ]
  },
  tea_stall: {
    id: 'tea_stall',
    type: 'tea stall',
    icon: '☕',
    ephemeralWarning: 'Daytime landmark — tea stall may be closed after 9 PM',
    names: {
      en: 'tea stall',
      hi: 'चाय की दुकान',
      ta: 'டீ கடை',
      kn: 'ಚಹಾ ಅಂಗಡಿ',
      te: 'టీ కొట్టు'
    },
    romanNames: {
      hi: 'chai ki dukan',
      ta: 'tea kadai',
      kn: 'chaha angadi',
      te: 'tea kottu'
    },
    variants: [
      'tea stall', 'tea shop', 'chai shop', 'chai stall', 'chai tapri',
      'chaiwala', 'chai adda', 'tea kadai', 'chaya kadai', 'chaha angadi',
      'chai angadi', 'tea angadi', 'coffee kadai', 'irani chai', 'tea kottu',
      'chai kadai', 'chai dukan', 'chai ki dukan', 'tea ki dukan', 'chaya angadi'
    ]
  },
  medical_shop: {
    id: 'medical_shop',
    type: 'shop',
    icon: '💊',
    names: {
      en: 'medical shop',
      hi: 'दवाई की दुकान',
      ta: 'மருந்து கடை',
      kn: 'ಮೆಡಿಕಲ್ ಶಾಪ್',
      te: 'మెడికల్ షాప్'
    },
    romanNames: {
      hi: 'dawai ki dukan',
      ta: 'marundhu kadai',
      kn: 'medical shop',
      te: 'medical shop'
    },
    variants: [
      'medical shop', 'medical store', 'pharmacy', 'chemist',
      'dawai dukan', 'dawa khana', 'marundhu kadai', 'maruntu kadai',
      'aushadha angadi', 'mandula shop'
    ]
  },
  closed_shop: {
    id: 'closed_shop',
    type: 'shop',
    icon: '🔒',
    ephemeralWarning: 'Shutters may look similar to adjacent shops at night',
    names: {
      en: 'closed shop',
      hi: 'बंद दुकान',
      ta: 'மூடிய கடை',
      kn: 'ಮುಚ್ಚಿದ ಅಂಗಡಿ',
      te: 'మూసిన దుకాణం'
    },
    romanNames: {
      hi: 'bandh dukan',
      ta: 'moodiya kadai',
      kn: 'muchida angadi',
      te: 'moosina dukaanam'
    },
    variants: [
      'closed shop', 'shut shop', 'closed store', 'shut store',
      'bandh dukan', 'moodiya kadai'
    ]
  },
  bakery: {
    id: 'bakery',
    type: 'shop',
    icon: '🥐',
    ephemeralWarning: 'May close after 10 PM',
    names: {
      en: 'bakery',
      hi: 'बेकरी',
      ta: 'பேக்கரி',
      kn: 'ಬೇಕರಿ',
      te: 'బేకరీ'
    },
    romanNames: {
      hi: 'bakery',
      ta: 'bakery',
      kn: 'bakery',
      te: 'bakery'
    },
    variants: ['bakery', 'iyengar bakery', 'cake shop']
  },
  grocery_shop: {
    id: 'grocery_shop',
    type: 'shop',
    icon: '🏪',
    ephemeralWarning: 'Shop shutters may close late at night',
    names: {
      en: 'shop',
      hi: 'दुकान',
      ta: 'கடை',
      kn: 'ಅಂಗಡಿ',
      te: 'దుకాణం'
    },
    romanNames: {
      hi: 'dukan',
      ta: 'kadai',
      kn: 'angadi',
      te: 'dukaanam'
    },
    variants: [
      'kirana store', 'kirana shop', 'kirana', 'provision store',
      'maligai kadai', 'malige angadi', 'kiranam', 'supermarket',
      'dukan', 'kadai', 'angadi', 'shop', 'store'
    ]
  },
  gate: {
    id: 'gate',
    type: 'gate',
    icon: '🚧',
    names: {
      en: 'gate',
      hi: 'गेट',
      ta: 'கேட்',
      kn: 'ಗೇಟ್',
      te: 'గేటు'
    },
    romanNames: {
      hi: 'gate',
      ta: 'gate',
      kn: 'gate',
      te: 'gate'
    },
    variants: [
      'main gate', 'iron gate', 'society gate', 'compound gate',
      'blue gate', 'green gate', 'red gate', 'black gate',
      'mukhya dwar', 'phatak', 'darwaza', 'vasal', 'gate'
    ]
  },
  water_tank: {
    id: 'water_tank',
    type: 'other',
    icon: '💧',
    names: {
      en: 'water tank',
      hi: 'पानी की टंकी',
      ta: 'தண்ணீர் தொட்டி',
      kn: 'ನೀರಿನ ಟ್ಯಾಂಕ್',
      te: 'నీళ్ల ట్యాంక్'
    },
    romanNames: {
      hi: 'pani ki tanki',
      ta: 'thanni thotti',
      kn: 'neerina tank',
      te: 'neella tank'
    },
    variants: [
      'water tank', 'overhead tank', 'sintex tank', 'pani ki tanki',
      'pani tanki', 'thanni tank', 'neeru tanki', 'neella tanki', 'oht'
    ]
  },
  banyan_tree: {
    id: 'banyan_tree',
    type: 'other',
    icon: '🌳',
    ephemeralWarning: 'Tree landmark may be dark at night — check near streetlight',
    names: {
      en: 'banyan tree',
      hi: 'बरगद का पेड़',
      ta: 'ஆலமரம்',
      kn: 'ಆಲದ ಮರ',
      te: 'మర్రి చెట్టు'
    },
    romanNames: {
      hi: 'bargad ka ped',
      ta: 'aalamaram',
      kn: 'alada mara',
      te: 'marri chettu'
    },
    variants: [
      'banyan tree', 'bargad ped', 'bargad tree', 'bargad',
      'aalamaram', 'alada mara', 'marri chettu', 'peepal tree', 'neem tree'
    ]
  },
  bus_stop: {
    id: 'bus_stop',
    type: 'other',
    icon: '🚌',
    names: {
      en: 'bus stop',
      hi: 'बस स्टॉप',
      ta: 'பேருந்து நிறுத்தம்',
      kn: 'ಬಸ್ ನಿಲ್ದಾಣ',
      te: 'బస్ స్టాప్'
    },
    romanNames: {
      hi: 'bus stop',
      ta: 'bus nirutham',
      kn: 'bus nildana',
      te: 'bus stop'
    },
    variants: [
      'bus stop', 'bus stand', 'bus shelter', 'bus adda',
      'bus nilayam', 'bus nildana'
    ]
  },
  staircase: {
    id: 'staircase',
    type: 'staircase',
    icon: '🪜',
    names: {
      en: 'staircase',
      hi: 'सीढ़ियाँ',
      ta: 'படிக்கட்டு',
      kn: 'ಮೆಟ್ಟಿಲು',
      te: 'మెట్లు'
    },
    romanNames: {
      hi: 'seedhiyan',
      ta: 'padikattu',
      kn: 'mettilu',
      te: 'metlu'
    },
    variants: [
      'staircase', 'outside stairs', 'iron stairs', 'stairs', 'steps',
      'sidiyan', 'sidi', 'seedi', 'padikattu', 'padi', 'metlu', 'mettilu', 'sopana'
    ]
  },
  house: {
    id: 'house',
    type: 'house',
    icon: '🏠',
    names: {
      en: 'house',
      hi: 'घर',
      ta: 'வீடு',
      kn: 'ಮನೆ',
      te: 'ఇల్లు'
    },
    romanNames: {
      hi: 'ghar',
      ta: 'veedu',
      kn: 'mane',
      te: 'illu'
    },
    variants: [
      'apartment', 'building', 'compound', 'house', 'home', 'flat',
      'ghar', 'makaan', 'veedu', 'mane', 'illu', 'niwas'
    ]
  },
  school: {
    id: 'school',
    type: 'other',
    icon: '🏫',
    names: {
      en: 'school',
      hi: 'स्कूल',
      ta: 'பள்ளி',
      kn: 'ಶಾಲೆ',
      te: 'బడి'
    },
    romanNames: {
      hi: 'school',
      ta: 'palli',
      kn: 'shaale',
      te: 'badi'
    },
    variants: ['school', 'vidyalaya', 'palli', 'badi', 'shaale', 'anganwadi']
  },
  atm: {
    id: 'atm',
    type: 'other',
    icon: '🏧',
    names: {
      en: 'ATM',
      hi: 'एटीएम',
      ta: 'ஏடிஎம்',
      kn: 'ಎಟಿಎಂ',
      te: 'ఏటీఎం'
    },
    romanNames: {
      hi: 'ATM',
      ta: 'ATM',
      kn: 'ATM',
      te: 'ATM'
    },
    variants: ['atm', 'sbi atm', 'bank']
  }
};

// Domain modifier lexicon for zero-API-key compositional translation
const MODIFIER_LEXICON = {
  green: {
    native: { hi: 'हरी', ta: 'பச்சை', kn: 'ಹಸಿರು', te: 'ఆకుపచ్చ' },
    roman: { hi: 'hari', ta: 'pachai', kn: 'hasiru', te: 'aakupacha' }
  },
  blue: {
    native: { hi: 'नीली', ta: 'நீல', kn: 'ನೀಲಿ', te: 'నీలం' },
    roman: { hi: 'neeli', ta: 'neela', kn: 'neeli', te: 'neelam' }
  },
  red: {
    native: { hi: 'लाल', ta: 'சிவப்பு', kn: 'ಕೆಂಪು', te: 'ఎరుపు' },
    roman: { hi: 'laal', ta: 'sivappu', kn: 'kempu', te: 'erupu' }
  },
  yellow: {
    native: { hi: 'पीली', ta: 'மஞ்சள்', kn: 'ಹಳದಿ', te: 'పసుపు' },
    roman: { hi: 'peeli', ta: 'manjal', kn: 'haladi', te: 'pasupu' }
  },
  white: {
    native: { hi: 'सफेद', ta: 'வெள்ளை', kn: 'ಬಿಳಿ', te: 'తెలుపు' },
    roman: { hi: 'safed', ta: 'vellai', kn: 'bili', te: 'telupu' }
  },
  black: {
    native: { hi: 'काली', ta: 'கருப்பு', kn: 'ಕಪ್ಪು', te: 'నలుపు' },
    roman: { hi: 'kaali', ta: 'karuppu', kn: 'kappu', te: 'nalupu' }
  },
  closed: {
    native: { hi: 'बंद', ta: 'மூடிய', kn: 'ಮುಚ್ಚಿದ', te: 'మూసిన' },
    roman: { hi: 'bandh', ta: 'moodiya', kn: 'muchida', te: 'moosina' }
  },
  shut: {
    native: { hi: 'बंद', ta: 'மூடிய', kn: 'ಮುಚ್ಚಿದ', te: 'మూసిన' },
    roman: { hi: 'bandh', ta: 'moodiya', kn: 'muchida', te: 'moosina' }
  },
  open: {
    native: { hi: 'खुली', ta: 'திறந்த', kn: 'ತೆರೆದ', te: 'తెరిచిన' },
    roman: { hi: 'khuli', ta: 'thirandha', kn: 'tereda', te: 'terichina' }
  },
  big: {
    native: { hi: 'बड़ा', ta: 'பெரிய', kn: 'ದೊಡ್ಡ', te: 'పెద్ద' },
    roman: { hi: 'bada', ta: 'periya', kn: 'dodda', te: 'pedda' }
  },
  small: {
    native: { hi: 'छोटा', ta: 'சிறிய', kn: 'ಚಿಕ್ಕ', te: 'చిన్న' },
    roman: { hi: 'chhota', ta: 'siriya', kn: 'chikka', te: 'chinna' }
  },
  old: {
    native: { hi: 'पुराना', ta: 'பழைய', kn: 'ಹಳೆಯ', te: 'పాత' },
    roman: { hi: 'purana', ta: 'pazhaya', kn: 'haleya', te: 'paata' }
  },
  iron: {
    native: { hi: 'लोहे की', ta: 'இரும்பு', kn: 'ಕಬ್ಬಿಣದ', te: 'ఇనుప' },
    roman: { hi: 'lohe ki', ta: 'irumbu', kn: 'kabbinada', te: 'inupa' }
  },
  railing: {
    native: { hi: 'रेलिंग वाली', ta: 'ரெயிலிங் உள்ள', kn: 'ರೇಲಿಂಗ್ ಇರುವ', te: 'రెయిలింగ్ ఉన్న' },
    roman: { hi: 'railing wali', ta: 'railing ulla', kn: 'railing iruva', te: 'railing unna' }
  },
  door: {
    native: { hi: 'दरवाज़े वाली', ta: 'கதவு உள்ள', kn: 'ಬಾಗಿಲು ಇರುವ', te: 'తలుపు ఉన్న' },
    roman: { hi: 'darwaze wali', ta: 'kadhavu ulla', kn: 'baagilu iruva', te: 'talupu unna' }
  },
  wall: {
    native: { hi: 'दीवार', ta: 'சுவர்', kn: 'ಗೋಡೆ', te: 'గోడ' },
    roman: { hi: 'deewar', ta: 'suvar', kn: 'gode', te: 'goda' }
  },
  corner: {
    native: { hi: 'कोने पर', ta: 'மூலையில்', kn: 'ಮೂಲೆಯಲ್ಲಿ', te: 'మూలలో' },
    roman: { hi: 'kone par', ta: 'moolaiyil', kn: 'mooleyalli', te: 'moolalo' }
  },
  left: {
    native: { hi: 'बाएँ', ta: 'இடது', kn: 'ಎಡ', te: 'ఎడమ' },
    roman: { hi: 'baayein', ta: 'idathu', kn: 'eda', te: 'edama' }
  },
  right: {
    native: { hi: 'दाएँ', ta: 'வலது', kn: 'ಬಲ', te: 'కుడి' },
    roman: { hi: 'daayein', ta: 'valathu', kn: 'bala', te: 'kudi' }
  },
  outside: {
    native: { hi: 'बाहरी', ta: 'வெளிப்புற', kn: 'ಹೊರಗಿನ', te: 'బయటి' },
    roman: { hi: 'bahari', ta: 'velippura', kn: 'horagina', te: 'bayati' }
  }
};

const VARIANT_INDEX = [];
for (const entry of Object.values(CANONICAL_LANDMARKS)) {
  for (const variant of entry.variants) {
    VARIANT_INDEX.push({
      variant: variant.toLowerCase(),
      entry
    });
  }
}
VARIANT_INDEX.sort((a, b) => b.variant.length - a.variant.length);

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchCanonicalLandmarks(text) {
  if (!text || typeof text !== 'string') return [];
  const lower = text.toLowerCase();
  const occupied = new Array(lower.length).fill(false);
  const matches = [];

  for (const item of VARIANT_INDEX) {
    const pattern = new RegExp(`\\b${escapeRegex(item.variant)}\\b`, 'g');
    let m;
    while ((m = pattern.exec(lower)) !== null) {
      const start = m.index;
      const end = start + m[0].length;
      let overlaps = false;
      for (let i = start; i < end; i++) {
        if (occupied[i]) {
          overlaps = true;
          break;
        }
      }
      if (!overlaps) {
        for (let i = start; i < end; i++) occupied[i] = true;
        matches.push({
          canonical: item.entry.id,
          type: item.entry.type,
          icon: item.entry.icon,
          matchedVariant: m[0],
          names: item.entry.names,
          romanNames: item.entry.romanNames,
          ephemeralWarning: item.entry.ephemeralWarning || null,
          index: start
        });
      }
    }
  }

  matches.sort((a, b) => a.index - b.index);
  return matches;
}

function resolveCanonical(text) {
  const matches = matchCanonicalLandmarks(text);
  return matches.length > 0 ? matches[0].canonical : null;
}

function lookupCanonical(canonicalId) {
  return CANONICAL_LANDMARKS[canonicalId] || null;
}

function getVariantCount() {
  return VARIANT_INDEX.length;
}

module.exports = {
  CANONICAL_LANDMARKS,
  MODIFIER_LEXICON,
  VARIANT_INDEX,
  matchCanonicalLandmarks,
  resolveCanonical,
  lookupCanonical,
  getVariantCount
};
