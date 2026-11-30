const path = require('path');
const express = require('express');
const { parseDescription } = require('./src/parser');
const { ChainStore } = require('./src/chains');
const { SUPPORTED_LANGS, isApiKeyConfigured, translateChain } = require('./src/translate');

const PORT = Number(process.env.PORT) || 3000;
const OPTIONAL_TRANSLATE_API_KEY = process.env.OPTIONAL_TRANSLATE_API_KEY || '';

function createApp(options = {}) {
  const app = express();
  const store = options.store || new ChainStore();
  const translateApiKey = options.translateApiKey !== undefined
    ? options.translateApiKey
    : OPTIONAL_TRANSLATE_API_KEY;

  app.use(express.json({ limit: '100kb' }));
  app.use(express.static(path.join(__dirname, 'public')));

  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'EchoMap',
      chainsCount: store.getAll().length,
      translateKeySet: isApiKeyConfigured(translateApiKey),
      timestamp: new Date().toISOString()
    });
  });

  app.post('/api/parse', (req, res) => {
    const { text } = req.body || {};
    if (typeof text !== 'string' || !text.trim()) {
      return res.status(400).json({ error: 'Request body must include non-empty "text" string.' });
    }
    if (text.length > 2000) {
      return res.status(400).json({ error: '"text" exceeds 2000 character limit.' });
    }

    try {
      const result = parseDescription(text);
      return res.json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/chains', (_req, res) => {
    res.json({ chains: store.getAll() });
  });

  app.post('/api/chains', (req, res) => {
    const { orderLabel, neighbourhood, city, language, pin, landmarks } = req.body || {};

    if (!Array.isArray(landmarks) || landmarks.length === 0) {
      return res.status(400).json({ error: '"landmarks" must be a non-empty array.' });
    }
    for (const lm of landmarks) {
      if (!lm || typeof lm.text !== 'string' || !lm.text.trim()) {
        return res.status(400).json({ error: 'Each landmark must have a non-empty "text" field.' });
      }
    }

    if (
      !pin ||
      typeof pin.lat !== 'number' ||
      typeof pin.lng !== 'number' ||
      !Number.isFinite(pin.lat) ||
      !Number.isFinite(pin.lng) ||
      pin.lat < -90 || pin.lat > 90 ||
      pin.lng < -180 || pin.lng > 180
    ) {
      return res.status(400).json({ error: '"pin" must include valid numeric "lat" and "lng".' });
    }

    try {
      const result = store.saveChain({
        orderLabel: typeof orderLabel === 'string' ? orderLabel.trim() : undefined,
        neighbourhood: typeof neighbourhood === 'string' ? neighbourhood.trim() : undefined,
        city: typeof city === 'string' ? city.trim() : undefined,
        language: typeof language === 'string' ? language.trim() : undefined,
        pin,
        landmarks
      });
      return res.status(result.merged ? 200 : 201).json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  app.post('/api/chains/:id/feedback', (req, res) => {
    const { id } = req.params;
    const { found, wrongStep, replacementText, replacementLandmark } = req.body || {};

    if (typeof found !== 'boolean') {
      return res.status(400).json({ error: 'Request body must include boolean "found".' });
    }

    if (wrongStep !== undefined && (!Number.isInteger(wrongStep) || wrongStep < 1)) {
      return res.status(400).json({ error: '"wrongStep" must be a positive integer.' });
    }

    let resolvedReplacement = replacementLandmark;
    if (!resolvedReplacement && typeof replacementText === 'string' && replacementText.trim()) {
      const parsed = parseDescription(replacementText);
      resolvedReplacement = parsed.cards[0];
    }

    try {
      const result = store.applyFeedback(id, {
        found,
        wrongStep,
        replacementLandmark: resolvedReplacement
      });
      if (!result) {
        return res.status(404).json({ error: `Chain "${id}" not found.` });
      }
      return res.json(result);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  });

  app.get('/api/translate', async (req, res) => {
    const { lang, chainId } = req.query;
    if (!chainId || typeof chainId !== 'string') {
      return res.status(400).json({ error: 'Query parameter "chainId" is required.' });
    }

    const rawLang = typeof lang === 'string' ? lang.toLowerCase().split('-')[0] : 'en';
    if (!SUPPORTED_LANGS.includes(rawLang)) {
      return res.status(400).json({
        error: `Unsupported language "${lang}". Supported: ${SUPPORTED_LANGS.join(', ')}.`
      });
    }

    const chain = store.getById(chainId);
    if (!chain) {
      return res.status(404).json({ error: `Chain "${chainId}" not found.` });
    }

    try {
      const translated = await translateChain(chain, rawLang, translateApiKey);
      return res.json(translated);
    } catch (err) {
      return res.status(500).json({ error: 'Translation failed.' });
    }
  });

  // JSON 404 for unknown API routes
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  // JSON error handler (e.g. malformed JSON body)
  app.use((err, _req, res, _next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Invalid JSON payload.' });
    }
    return res.status(500).json({ error: 'Internal server error.' });
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EchoMap listening on http://localhost:${PORT}`);
    if (!isApiKeyConfigured(OPTIONAL_TRANSLATE_API_KEY)) {
      console.log('OPTIONAL_TRANSLATE_API_KEY not set — using built-in phrase translation.');
    }
  });
}

module.exports = { createApp };
