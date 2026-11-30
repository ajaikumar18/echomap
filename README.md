# EchoMap

**EchoMap** is a voice-first, last-mile delivery tool built for unmapped neighbourhoods in Chennai, Bengaluru, and Hyderabad. Customers describe how to reach their home by voice — in English, Hindi, Tamil, Kannada, or Telugu — and delivery riders hear a translated, step-by-step spoken landmark chain, hands-free, in their own language.

No GPS address. No map API. No API keys required.

---

## Why it exists

Many homes in informal and unmapped neighbourhoods have no address a map app can use. Riders navigate by verbal landmark chains ("past the blue gate, left at the Anjaneya temple, staircase with the green railing"). EchoMap turns those spoken descriptions into structured, translatable, crowd-verified routes.

---

## Quick Start

### Docker (recommended — mirrors production)

```bash
docker compose up --build
```

Open **http://localhost:3000**. No `.env` file or API keys required.

### Local dev

```bash
npm install
npm start       # starts on http://localhost:3000
npm test        # runs the full test suite (9 tests)
```

---

## Feature Overview

### Customer View
- **Live mic recording** with 24-bar animated waveform (Web Audio API)
- **Text fallback** for browsers without speech recognition
- **5-language support**: `en-IN`, `hi-IN`, `ta-IN`, `kn-IN`, `te-IN`
- Localized native-script prompts with Roman transliteration fallback
- Landmark cards with relation tags (`opposite`, `beside`, `behind`, `near`)
- **Ephemeral warnings** on time-sensitive landmarks (tea stalls, bakeries, closed shops)
- Voice/tap confirmation before saving — the app reads the chain back in the customer's language
- Fix mode: customer can tap a step, re-record it, and re-save

### Rider View
- **Bilingual route player** — steps delivered in rider's chosen language
- **Offline compositional translator** — no API key required. Translates canonical landmarks (bus stop, temple, school, hospital…) into native script + Romanized phonetic text, in correct SOV word order for each language
- **Phonetic TTS fallback** — if Windows/Android has no native Indian TTS voice installed, the phonetic Roman text is spoken through `en-IN`, so riders hear something regional on any device
- **Hands-Free Auto-Listen toggle** — after each step spoken, the mic reopens automatically. Voice commands: *Repeat, Next step, Slower, Faster, Found it, Can't find it* — plus Hindi, Tamil, Kannada, and Telugu equivalents
- **Consensus deduplication** — when multiple customers have described the same location, duplicate landmarks are merged by canonical anchor and displayed as "Step 02: closed shop opposite gate | Also described as: 'shut medical store across from gate'"
- **Web Audio earcons** — distinct tones (pure sine waves, no audio files) for mic-open, success, and warning events

### Dashboard View
- **5 KPI tiles**: Active Chains · Healthy (80%+) · Est. Call Time Saved · First-Attempt Success Rate · Needs Re-verification
- **150 m Pin & Merge Radar** — SVG spatial plot of all chain pins; pins with 2+ customers show a blue consensus halo; click any pin to highlight its route card
- **City filter**: All Cities / Chennai / Bengaluru / Hyderabad
- Confidence bar with health tier (`Healthy` ≥ 80%, `Medium` 50–79%, `Weak` < 50%)
- `N customers agree` badge when chains have been merged

### Cross-Language Demo Mode
Click **Demo Mode** (no microphone required) to run a 4-step walkthrough:
1. Customer 1 speaks in English → chain saved
2. Tamil rider navigates using offline translation → marks "Found it" (confidence rises)
3. Customer 2 describes the same address in English → chains merge ("2 customers agree")
4. Dashboard updates with consensus KPIs and radar

---

## Translation Architecture

EchoMap's offline translator lives in `src/translate.js`. It does **not** call any external API.

```
Input English clause
  → matchCanonicalLandmarks()   (src/dictionary.js)
  → extract canonical IDs + modifiers (colors, states, building parts)
  → composeOfflinePhrase(lang)
  → SOV composition: Anchor + Relation + Modifiers + Primary (HI/TA/KN/TE word order)
  → returns { nativeScript, phoneticRoman }
```

If `OPTIONAL_TRANSLATE_API_KEY` is set in `.env`, that key is used instead. The built-in translator covers all 17 canonical landmark types and 20+ modifier words (colours, adjectives, building parts).

---

## API Reference

| Method | Path | Description |
|---|---|---|
| `GET` | `/api/health` | Server status, chain count, translate key flag |
| `POST` | `/api/parse` | Parse a voice description into landmark cards |
| `GET` | `/api/chains` | List all saved chains |
| `POST` | `/api/chains` | Save a new chain (auto-merges if within 150 m) |
| `POST` | `/api/chains/:id/feedback` | Rider feedback (found / not found + step fix) |
| `GET` | `/api/translate?chainId=&lang=` | Translate a chain into `en/hi/ta/kn/te` |

---

## Project Layout

```
EchoMap/
├── src/
│   ├── dictionary.js     # 17 canonical landmarks, modifier lexicon, ephemeral warnings
│   ├── parser.js         # Splits voice input into ordered landmark cards
│   ├── chains.js         # ChainStore: save, merge (150 m), feedback, consensus dedup
│   └── translate.js      # Offline SOV compositional translator + Roman phrase table
├── public/
│   ├── index.html        # Semantic markup, all three views, aria roles
│   ├── styles.css        # Editorial dotted-canvas design system
│   ├── app.js            # Main controller: Customer, Rider, Dashboard logic
│   ├── voice.js          # Web Speech API wrapper, earcons, phonetic TTS fallback
│   ├── demo.js           # 4-step cross-language demo mode
│   ├── manifest.json     # PWA manifest
│   └── favicon.svg       # SVG favicon
├── data/
│   ├── seed.json         # Initial sample chains loaded on first start
│   └── store.json        # Written at runtime (gitignored)
├── tests/
│   └── parser.test.js    # 9 unit + integration tests (Node built-in test runner)
├── server.js             # Express app factory
├── Dockerfile
├── docker-compose.yml
├── .env.example          # Template — copy to .env if you have a translate API key
└── README.md
```

---

## Environment Variables

Copy `.env.example` to `.env` to add an optional translate API key. The app works fully without it.

```
OPTIONAL_TRANSLATE_API_KEY=   # leave blank for built-in offline translator
PORT=3000
```

---

## Tests

```bash
npm test
```

9 tests covering: parser splitting, regional variant dictionary mapping, 150 m merge logic, confidence feedback, offline translation + phonetic fallback, ephemeral warnings, consensus deduplication, and the full Express API flow.

---

## Supported Languages

| Code | Language | Native Script | Phonetic fallback |
|---|---|---|---|
| `en-IN` | English (India) | — | — |
| `hi-IN` | Hindi | हिन्दी | Devanagari → Roman |
| `ta-IN` | Tamil | தமிழ் | Tamil → Roman |
| `kn-IN` | Kannada | ಕನ್ನಡ | Kannada → Roman |
| `te-IN` | Telugu | తెలుగు | Telugu → Roman |
