const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');

const { parseDescription } = require('../src/parser');
const { resolveCanonical, matchCanonicalLandmarks, getVariantCount } = require('../src/dictionary');
const { ChainStore, distanceMeters } = require('../src/chains');
const { translateChain } = require('../src/translate');
const { createApp } = require('../server');

test('parser splits sentence on sequence connectors and detects types and relations', () => {
  const input = 'The closed shop opposite the gate, then the staircase with the green railing.';
  const result = parseDescription(input);

  assert.equal(result.cards.length, 2);
  assert.equal(result.isShort, false);

  assert.equal(result.cards[0].text, 'The closed shop opposite the gate');
  assert.equal(result.cards[0].type, 'shop');
  assert.equal(result.cards[0].relation, 'opposite');
  assert.ok(result.cards[0].icon);

  assert.equal(result.cards[1].text, 'the staircase with the green railing');
  assert.equal(result.cards[1].type, 'staircase');
  assert.equal(result.cards[1].relation, 'none');
});

test('parser splits on "after that", "next", "and then", and multi-relation chains', () => {
  const input = 'Hanuman temple after that tea stall beside water tank behind bus stop';
  const result = parseDescription(input);

  assert.equal(result.cards.length, 3);
  assert.equal(result.cards[0].type, 'temple');
  assert.equal(result.cards[1].type, 'tea stall');
  assert.equal(result.cards[1].relation, 'beside');
  assert.equal(result.cards[2].relation, 'behind');
});

test('parser flags short input (< 5 words)', () => {
  const result = parseDescription('tea stall near gate');
  assert.equal(result.isShort, true);
  assert.equal(result.wordCount, 4);
});

test('dictionary maps regional variants to canonical landmarks (25+ variants)', () => {
  assert.ok(getVariantCount() >= 25, 'Expected at least 25 dictionary variants');

  assert.equal(resolveCanonical('Hanuman temple'), 'hanuman_temple');
  assert.equal(resolveCanonical('Anjaneya temple'), 'hanuman_temple');
  assert.equal(resolveCanonical('Anjaneya swamy temple'), 'hanuman_temple');
  assert.equal(resolveCanonical('monkey god temple'), 'hanuman_temple');

  assert.equal(resolveCanonical('chai tapri'), 'tea_stall');
  assert.equal(resolveCanonical('tea kadai'), 'tea_stall');
  assert.equal(resolveCanonical('chaha angadi'), 'tea_stall');

  assert.equal(resolveCanonical('marundhu kadai'), 'medical_shop');
  assert.equal(resolveCanonical('pani ki tanki'), 'water_tank');
  assert.equal(resolveCanonical('aalamaram'), 'banyan_tree');
  assert.equal(resolveCanonical('bus nilayam'), 'bus_stop');

  const multi = matchCanonicalLandmarks('the shut medical store across from the gate');
  assert.deepEqual(
    multi.map((m) => m.canonical),
    ['medical_shop', 'gate']
  );
});

test('chains merge within 150 metres when sharing a canonical landmark', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'echomap-test-'));
  const storePath = path.join(tmpDir, 'store.json');
  const seedPath = path.join(__dirname, '..', 'data', 'seed.json');

  const store = new ChainStore({ seedPath, storePath });

  const pin1 = { lat: 13.0500, lng: 80.2500 };
  const pin2Near = { lat: 13.0504, lng: 80.2503 }; // ~55m from pin1
  const pin3Far = { lat: 13.0600, lng: 80.2600 };  // >1km from pin1

  assert.ok(distanceMeters(pin1, pin2Near) < 150);
  assert.ok(distanceMeters(pin1, pin3Far) > 150);

  const parsed1 = parseDescription('The closed shop opposite the gate, then the staircase with the green railing.');
  const first = store.saveChain({
    orderLabel: 'Order #2001',
    neighbourhood: 'Adyar, Chennai',
    city: 'Chennai',
    pin: pin1,
    landmarks: parsed1.cards
  });
  assert.equal(first.merged, false);
  assert.equal(first.chain.confidence, 50);
  assert.equal(first.chain.customerCount, 1);

  const parsed2 = parseDescription('the shut medical store across from the gate, the stairs with green railing');
  const second = store.saveChain({
    orderLabel: 'Order #2002',
    neighbourhood: 'Adyar, Chennai',
    city: 'Chennai',
    pin: pin2Near,
    landmarks: parsed2.cards
  });
  assert.equal(second.merged, true);
  assert.equal(second.chain.id, first.chain.id);
  assert.equal(second.chain.customerCount, 2);
  assert.equal(second.chain.landmarks.length, 4);
  assert.ok(second.sharedLandmarks.includes('gate'));

  // Far pin (>150m) must NOT merge even if sharing canonical landmarks
  const third = store.saveChain({
    orderLabel: 'Order #2003',
    neighbourhood: 'Thiruvanmiyur, Chennai',
    city: 'Chennai',
    pin: pin3Far,
    landmarks: parsed2.cards
  });
  assert.equal(third.merged, false);
  assert.equal(third.chain.customerCount, 1);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('confidence updates on rider feedback (+10 capped at 100, -15 floored at 0)', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'echomap-conf-'));
  const storePath = path.join(tmpDir, 'store.json');
  const seedPath = path.join(__dirname, '..', 'data', 'seed.json');
  const store = new ChainStore({ seedPath, storePath });

  const created = store.saveChain({
    orderLabel: 'Order #3001',
    pin: { lat: 12.9000, lng: 77.6000 },
    landmarks: parseDescription('Hanuman temple opposite the main gate').cards
  });
  const id = created.chain.id;
  assert.equal(created.chain.confidence, 50);

  // Found -> +10 and confirmedDeliveries + 1
  const foundRes = store.applyFeedback(id, { found: true });
  assert.equal(foundRes.chain.confidence, 60);
  assert.equal(foundRes.chain.confirmedDeliveries, 1);
  assert.equal(foundRes.reply, 'Great, thank you');

  // Wrong -> -15
  const wrongRes = store.applyFeedback(id, { found: false, wrongStep: 1 });
  assert.equal(wrongRes.chain.confidence, 45);
  assert.equal(wrongRes.reply, 'Which step was wrong?');

  // Cap at 100 and floor at 0
  for (let i = 0; i < 10; i++) store.applyFeedback(id, { found: true });
  assert.equal(store.getById(id).confidence, 100);

  for (let i = 0; i < 10; i++) store.applyFeedback(id, { found: false });
  assert.equal(store.getById(id).confidence, 0);

  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('translateChain uses compositional offline phrases and phonetic fallback without an API key', async () => {
  const parsed = parseDescription('The closed shop opposite the gate, then the staircase with the green railing.');
  const chain = { id: 'test-1', landmarks: parsed.cards };
  const result = await translateChain(chain, 'ta', '');

  assert.equal(result.usingApiKey, false);
  assert.equal(result.notice, 'Translation key not set, using built-in phrases');
  assert.equal(result.steps.length, 2);
  // Translates BOTH gate and closed shop + opposite relation in Tamil
  assert.ok(result.steps[0].translatedStepText.includes('படி'));
  assert.ok(result.steps[0].translatedStepText.includes('கேட்'));
  assert.ok(result.steps[0].translatedStepText.includes('மூடிய கடை'));
  assert.ok(result.steps[0].translatedStepText.includes('எதிரே'));
  assert.ok(result.steps[0].phoneticPrompt.includes('Padi'));
  // Translates color modifier "green" + "railing" + "staircase"
  assert.ok(result.steps[1].translatedStepText.includes('பச்சை'));
  assert.ok(result.steps[1].translatedStepText.includes('படிக்கட்டு'));
});

test('dictionary flags time-of-day ephemeral warnings and consensus deduplicates merged steps', () => {
  const parsed = parseDescription('tea kadai beside the main gate');
  assert.ok(parsed.cards[0].ephemeralWarning);

  const c1 = parseDescription('The closed shop opposite the gate, then the staircase with the green railing.').cards;
  const c2 = parseDescription('the shut medical store across from the gate, the stairs with green railing').cards;
  const { buildConsensusSteps } = require('../src/chains');
  const consensus = buildConsensusSteps([...c1, ...c2]);

  assert.equal(consensus.length, 2);
  assert.equal(consensus[0].agreementCount, 2);
  assert.equal(consensus[1].agreementCount, 2);
  assert.equal(consensus[0].aliases.length, 1);
});

test('Express API validates inputs and executes full parse -> save -> feedback -> translate flow', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'echomap-api-'));
  const storePath = path.join(tmpDir, 'store.json');
  const seedPath = path.join(__dirname, '..', 'data', 'seed.json');
  const store = new ChainStore({ seedPath, storePath });
  const app = createApp({ store, translateApiKey: '' });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.status, 'ok');
    assert.equal(health.translateKeySet, false);

    // Invalid parse returns 400 JSON
    const badParse = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: '   ' })
    });
    assert.equal(badParse.status, 400);

    // Valid parse
    const parsed = await fetch(`${baseUrl}/api/parse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'The closed shop opposite the gate, then the staircase with the green railing.' })
    }).then((r) => r.json());
    assert.equal(parsed.cards.length, 2);

    // Save chain
    const saved = await fetch(`${baseUrl}/api/chains`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderLabel: 'Order #9001',
        neighbourhood: 'Adyar',
        city: 'Chennai',
        pin: { lat: 13.001, lng: 80.255 },
        landmarks: parsed.cards
      })
    }).then((r) => r.json());
    assert.equal(saved.merged, false);
    assert.equal(saved.chain.confidence, 50);

    // Feedback found=true
    const fb = await fetch(`${baseUrl}/api/chains/${saved.chain.id}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ found: true })
    }).then((r) => r.json());
    assert.equal(fb.chain.confidence, 60);
    assert.equal(fb.chain.confirmedDeliveries, 1);

    // Translate endpoint
    const tr = await fetch(`${baseUrl}/api/translate?lang=hi&chainId=${saved.chain.id}`).then((r) => r.json());
    assert.equal(tr.notice, 'Translation key not set, using built-in phrases');
    assert.equal(tr.steps.length, 2);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});


test('code-mixed Hindi/English input keeps relations and recognises regional landmark variants', () => {
  const { parseDescription } = require('../src/parser');
  const result = parseDescription('Anjaneya koil ke samne, phir chai kadai ke baju mein, then green gate');
  assert.equal(result.cards.length, 3);
  assert.equal(result.cards[0].canonical, 'hanuman_temple');
  assert.equal(result.cards[0].relation, 'opposite');
  assert.equal(result.cards[1].canonical, 'tea_stall');
  assert.equal(result.cards[1].relation, 'beside');
  assert.deepEqual(result.unknownWords, []);
});
