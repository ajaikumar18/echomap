/**
 * EchoMap main frontend controller.
 * Coordinates Customer, Rider, and Dashboard views, 24-bar audio waveform,
 * localized customer prompts, bilingual rider playback, hands-free loop,
 * and interactive 150 m consensus radar.
 */

window.EchoApp = (() => {
  const BAR_COUNT = 24;

  const CUSTOMER_LOCALE = {
    en: {
      intro: 'Tell us how to find your home, as you would tell a friend. Take 20 seconds.',
      understoodPrefix: 'I understood:',
      ordinals: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'],
      isThisRight: 'Is this right?',
      whichStep: 'Which step should I fix?'
    },
    hi: {
      intro: 'अपने घर का रास्ता बताएं, जैसे किसी दोस्त को बताते हैं। बीस सेकंड लें।',
      romanIntro: 'Apne ghar ka rasta batayein, jaise kisi dost ko batate hain. Bees second lein.',
      understoodPrefix: 'मैंने समझा:',
      romanPrefix: 'Maine samjha:',
      ordinals: ['पहला', 'दूसरा', 'तीसरा', 'चौथा', 'पाँचवाँ', 'छठा'],
      romanOrdinals: ['pehla', 'doosra', 'teesra', 'chautha', 'paanchva', 'chhatha'],
      isThisRight: 'क्या यह सही है?',
      romanRight: 'Kya yeh sahi hai?',
      whichStep: 'कौन सा कदम ठीक करना है?',
      romanWhich: 'Kaun sa kadam theek karna hai?'
    },
    ta: {
      intro: 'நண்பருக்கு சொல்வது போல் உங்கள் வீட்டு வழியை சொல்லுங்கள். இருபது வினாடிகள் எடுத்துக்கொள்ளுங்கள்.',
      romanIntro: 'Nanbarukku solvadhu pol ungal veettu vazhiyai sollungal. Irubadhu vinaadigal eduthukollungal.',
      understoodPrefix: 'நான் புரிந்துகொண்டது:',
      romanPrefix: 'Naan purindhukondadhu:',
      ordinals: ['முதலில்', 'இரண்டாவது', 'மூன்றாவது', 'நான்காவது', 'ஐந்தாவது', 'ஆறாவது'],
      romanOrdinals: ['mudhalil', 'irandavadhu', 'moondravadhu', 'naangavadhu', 'aindhavadhu', 'aaravadhu'],
      isThisRight: 'இது சரியா?',
      romanRight: 'Idhu sariya?',
      whichStep: 'எந்த படியை மாற்ற வேண்டும்?',
      romanWhich: 'Endha padiyai maatra vendum?'
    },
    kn: {
      intro: 'ಸ್ನೇಹಿತರಿಗೆ ಹೇಳುವಂತೆ ನಿಮ್ಮ ಮನೆಯ ದಾರಿಯನ್ನು ಹೇಳಿ. ಇಪ್ಪತ್ತು ಸೆಕೆಂಡು ತೆಗೆದುಕೊಳ್ಳಿ.',
      romanIntro: 'Snehitarige heluvante nimma maneya daariyannu heli. Ippattu second tegedukolli.',
      understoodPrefix: 'ನಾನು ಅರ್ಥಮಾಡಿಕೊಂಡದ್ದು:',
      romanPrefix: 'Naanu arthamaadikondaddu:',
      ordinals: ['ಮೊದಲು', 'ಎರಡನೇ', 'ಮೂರನೇ', 'ನಾಲ್ಕನೇ', 'ಐದನೇ', 'ಆರನೇ'],
      romanOrdinals: ['modalu', 'eradane', 'moorane', 'naalkane', 'aidane', 'aarane'],
      isThisRight: 'ಇದು ಸರಿಯೇ?',
      romanRight: 'Idu sariye?',
      whichStep: 'ಯಾವ ಹಂತವನ್ನು ಸರಿಪಡಿಸಬೇಕು?',
      romanWhich: 'Yaava hantavannu saripadisabeku?'
    },
    te: {
      intro: 'స్నేహితుడికి చెప్పినట్లు మీ ఇంటి దారి చెప్పండి. ఇరవై సెకన్లు తీసుకోండి.',
      romanIntro: 'Snehitudiki cheppinatlu mee inti daari cheppandi. Iravai secondlu teesukondi.',
      understoodPrefix: 'నేను అర్థం చేసుకున్నది:',
      romanPrefix: 'Nenu ardham chesukunnadi:',
      ordinals: ['మొదటగా', 'రెండవది', 'మూడవది', 'నాలుగవది', 'అయిదవది', 'ఆరవది'],
      romanOrdinals: ['modataga', 'rendavadi', 'moodavadi', 'naalugavadi', 'ayidavadi', 'aaravadi'],
      isThisRight: 'ఇది సరైనదేనా?',
      romanRight: 'Idi sarainadena?',
      whichStep: 'ఏ దశను మార్చాలి?',
      romanWhich: 'Ye dashanu maarchali?'
    }
  };

  const state = {
    activeView: 'customer',
    chains: [],
    customerLang: 'en-IN',
    customerPin: { lat: 12.9815, lng: 80.2180, neighbourhood: 'Velachery, Chennai', city: 'Chennai' },
    customerCards: [],
    customerFailures: 0,
    fixingStepIndex: null,
    isListeningCustomer: false,

    riderLang: 'en-IN',
    riderRate: 0.92,
    riderActiveChainId: null,
    riderTranslated: null,
    riderStepIndex: 0,
    riderFailures: 0,
    isListeningRider: false,
    riderWrongStep: 1,
    handsFree: false,

    cityFilter: 'all',
    selectedDashboardId: null
  };

  const el = {};

  function cacheElements() {
    const ids = [
      'demoBtn', 'demoBtnLabel', 'demoPanel', 'demoLogList', 'closeDemoPanel',
      'browserSupportBanner', 'serverStatusText',
      'tab-customer', 'tab-rider', 'tab-dashboard',
      'view-customer', 'view-rider', 'view-dashboard',
      'customerLangSelect', 'neighbourhoodSelect', 'gpsStatus', 'useGpsBtn',
      'replayCustomerIntroBtn', 'fixingStepBanner', 'customerMicBtn', 'customerMicLabel',
      'customerNoiseStatus', 'customerNoiseBars', 'customerCaptions', 'customerAltChips',
      'customerAlert', 'unknownWordsBox', 'unknownWordsText', 'acceptUnknownBtn',
      'toggleCustomerTextBtn', 'customerFallbackBox', 'customerTextInput', 'customerTextSubmitBtn',
      'customerEmptyState', 'customerChainCard', 'customerReadbackText', 'customerCards',
      'confirmChainBtn', 'fixStepPromptBtn', 'readbackBtn', 'stepFixPicker', 'stepFixButtons',
      'customerSaveBanner',
      'riderLangSelect', 'handsFreeToggle', 'riderSpeedLabel', 'ttsModeBadge', 'translateNotice',
      'refreshOrdersBtn', 'riderOrderList', 'riderEmptyState', 'riderPlayerCard',
      'riderActiveTitle', 'riderStepCounter', 'riderOriginalSteps', 'riderTranslatedSteps',
      'riderMicBtn', 'riderMicLabel', 'riderNoiseStatus', 'riderNoiseBars', 'riderCaptions',
      'riderAltChips', 'riderAlert',
      'btnRepeat', 'btnNextStep', 'btnSlower', 'btnFaster', 'btnFoundIt', 'btnWrongStep',
      'riderWrongBox', 'riderWrongStepBtns', 'riderRecordFixBtn', 'riderFixInput', 'riderFixSubmitBtn',
      'riderFallbackBox', 'riderTextCmdInput', 'riderTextCmdBtn',
      'dashboardKpis', 'dashboardCityFilter', 'refreshDashboardBtn', 'dashboardList', 'mergeRadarSvg'
    ];
    for (const id of ids) {
      el[id] = document.getElementById(id);
    }
  }

  function initEqualizer(container) {
    if (!container) return;
    container.innerHTML = '';
    for (let i = 0; i < BAR_COUNT; i++) {
      const bar = document.createElement('div');
      bar.className = 'noise-bar';
      container.appendChild(bar);
    }
  }

  function updateNoiseMeter(barsEl, statusEl, level) {
    const bars = barsEl ? barsEl.children : [];
    const activeBars = Math.round((level / 100) * BAR_COUNT);
    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i];
      if (i < activeBars) {
        const wave = 8 + Math.round(Math.sin((i + level) * 0.55) * 6 + (i / BAR_COUNT) * 10);
        bar.style.height = `${Math.min(24, Math.max(5, wave))}px`;
        bar.className =
          level >= 62 ? 'noise-bar active-loud' :
          level >= 38 ? 'noise-bar active-warn' :
          'noise-bar active-ok';
      } else {
        bar.style.height = '3px';
        bar.className = 'noise-bar';
      }
    }
    if (level >= 62) {
      statusEl.textContent = `Noisy (${level}%)`;
    } else if (level > 8) {
      statusEl.textContent = `Clear (${level}%)`;
    } else {
      statusEl.textContent = 'Quiet';
    }
  }

  function updateTtsBadge() {
    if (!el.ttsModeBadge) return;
    const isNative = EchoVoice.hasNativeVoice(state.riderLang);
    el.ttsModeBadge.textContent = isNative ? 'TTS: Native voice' : 'TTS: Phonetic fallback';
    el.ttsModeBadge.className = isNative ? 'tag tag-agree' : 'tag tag-fragile';
  }

  function switchView(viewName) {
    state.activeView = viewName;
    EchoVoice.stopListening();
    EchoVoice.stopSpeaking();

    for (const v of ['customer', 'rider', 'dashboard']) {
      const tab = el[`tab-${v}`];
      const panel = el[`view-${v}`];
      const active = v === viewName;
      tab.setAttribute('aria-selected', String(active));
      panel.hidden = !active;
    }

    if (viewName === 'rider') {
      updateTtsBadge();
      renderRiderOrders();
    } else if (viewName === 'dashboard') {
      renderDashboard();
    }
  }

  async function checkHealthAndLoadChains() {
    try {
      const [healthRes, chainsRes] = await Promise.all([
        fetch('/api/health'),
        fetch('/api/chains')
      ]);
      const health = await healthRes.json();
      const data = await chainsRes.json();

      if (healthRes.ok && el.serverStatusText) {
        el.serverStatusText.textContent = `Live · ${health.chainsCount ?? 0} chains`;
      }
      if (Array.isArray(data.chains)) {
        state.chains = data.chains;
        renderRiderOrders();
        renderDashboard();
      }
    } catch (_err) {
      if (el.serverStatusText) el.serverStatusText.textContent = 'Offline';
      showCustomerAlert('Could not connect to EchoMap API. Start server with npm start or docker compose up.', 'danger');
    }
  }

  async function fetchChains() {
    try {
      const res = await fetch('/api/chains');
      const data = await res.json();
      if (Array.isArray(data.chains)) {
        state.chains = data.chains;
        if (el.serverStatusText) {
          el.serverStatusText.textContent = `Live · ${state.chains.length} chains`;
        }
        renderRiderOrders();
        renderDashboard();
      }
    } catch (_err) {
      showCustomerAlert('Could not refresh chains from server.', 'danger');
    }
  }

  function showCustomerAlert(msg, type = 'warn') {
    if (!msg) {
      el.customerAlert.hidden = true;
      return;
    }
    el.customerAlert.className = `banner banner-${type}`;
    el.customerAlert.textContent = msg;
    el.customerAlert.hidden = false;
  }

  function showRiderAlert(msg, type = 'info') {
    if (!msg) {
      el.riderAlert.hidden = true;
      return;
    }
    el.riderAlert.className = `banner banner-${type}`;
    el.riderAlert.textContent = msg;
    el.riderAlert.hidden = false;
  }

  function buildReadback(cards) {
    if (!cards.length) return { native: '', phonetic: '' };
    const short = state.customerLang.split('-')[0];
    const loc = CUSTOMER_LOCALE[short] || CUSTOMER_LOCALE.en;

    const nativeParts = cards.map((card, i) => `${loc.ordinals[i] || `step ${i + 1}`}, ${card.text}`);
    const native = `${loc.understoodPrefix} ${nativeParts.join('. ')}. ${loc.isThisRight}`;

    if (short === 'en' || !loc.romanPrefix) {
      return { native, phonetic: native };
    }
    const romanParts = cards.map((card, i) => `${loc.romanOrdinals[i] || `step ${i + 1}`}, ${card.text}`);
    const phonetic = `${loc.romanPrefix} ${romanParts.join('. ')}. ${loc.romanRight}`;
    return { native, phonetic };
  }

  function renderCustomerCards() {
    const cards = state.customerCards;
    if (!cards.length) {
      el.customerChainCard.hidden = true;
      el.customerEmptyState.hidden = false;
      return;
    }

    el.customerEmptyState.hidden = true;
    el.customerChainCard.hidden = false;
    const rb = buildReadback(cards);
    el.customerReadbackText.textContent = rb.native;

    el.customerCards.innerHTML = '';
    el.stepFixButtons.innerHTML = '';

    cards.forEach((card, idx) => {
      const div = document.createElement('div');
      div.className = 'step-node';
      div.innerHTML = `
        <div class="step-left">
          <span class="step-index mono">${String(idx + 1).padStart(2, '0')}</span>
          <span class="landmark-emoji" aria-hidden="true">${card.icon || '📍'}</span>
          <div>
            <div class="step-text">${escapeHtml(card.text)}</div>
            <div class="tag-row">
              <span class="tag">${escapeHtml(card.type || 'other')}</span>
              ${card.relation && card.relation !== 'none' ? `<span class="tag tag-rel">${escapeHtml(card.relation)}</span>` : ''}
              ${card.canonical ? `<span class="tag tag-agree">${escapeHtml(card.canonical)}</span>` : ''}
              ${card.ephemeralWarning ? `<span class="tag tag-fragile">${escapeHtml(card.ephemeralWarning)}</span>` : ''}
            </div>
          </div>
        </div>
        <button class="btn btn-sm" type="button" data-fix-idx="${idx}" aria-label="Fix step ${idx + 1}">Fix</button>
      `;
      div.querySelector('[data-fix-idx]').addEventListener('click', () => startFixingStep(idx));
      el.customerCards.appendChild(div);

      const fixBtn = document.createElement('button');
      fixBtn.type = 'button';
      fixBtn.className = 'chip-btn';
      fixBtn.textContent = `Step ${idx + 1}: ${card.text.slice(0, 26)}`;
      fixBtn.addEventListener('click', () => startFixingStep(idx));
      el.stepFixButtons.appendChild(fixBtn);
    });
  }

  function startFixingStep(idx) {
    state.fixingStepIndex = idx;
    el.stepFixPicker.hidden = true;
    el.fixingStepBanner.textContent = `Fixing Step ${idx + 1}: tap the mic (or type below) to re-record only this step.`;
    el.fixingStepBanner.hidden = false;
    EchoVoice.speak(`Please speak step ${idx + 1} again.`, { lang: state.customerLang });
  }

  async function parseCustomerText(text, { speakReadback = true } = {}) {
    const trimmed = (text || '').trim();
    if (!trimmed) return null;

    if (state.customerCards.length > 0 && state.fixingStepIndex === null) {
      const cmd = EchoVoice.matchCommand(trimmed);
      const stepNum = EchoVoice.extractStepNumber(trimmed);
      if (cmd === 'yes' && trimmed.split(/\s+/).length <= 3) {
        await confirmAndSaveCustomerChain();
        return null;
      }
      if (cmd === 'no' && trimmed.split(/\s+/).length <= 4) {
        if (stepNum && stepNum <= state.customerCards.length) {
          startFixingStep(stepNum - 1);
        } else {
          el.stepFixPicker.hidden = false;
          const short = state.customerLang.split('-')[0];
          const loc = CUSTOMER_LOCALE[short] || CUSTOMER_LOCALE.en;
          await EchoVoice.speak(loc.whichStep, { lang: state.customerLang, phoneticText: loc.romanWhich });
        }
        return null;
      }
      if (!el.stepFixPicker.hidden && stepNum && stepNum <= state.customerCards.length) {
        startFixingStep(stepNum - 1);
        return null;
      }
    }

    const res = await fetch('/api/parse', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed, lang: state.customerLang })
    });
    const data = await res.json();
    if (!res.ok) {
      showCustomerAlert(data.error || 'Could not parse description.', 'danger');
      return null;
    }

    if (state.fixingStepIndex !== null) {
      if (data.cards && data.cards.length > 0) {
        state.customerCards[state.fixingStepIndex] = data.cards[0];
      }
      const fixedNum = state.fixingStepIndex + 1;
      state.fixingStepIndex = null;
      el.fixingStepBanner.hidden = true;
      showCustomerAlert(`Updated Step ${fixedNum}. Review and tap Yes, Save Chain to save.`, 'ok');
      renderCustomerCards();
      const rb = buildReadback(state.customerCards);
      if (speakReadback) await EchoVoice.speak(rb.native, { lang: state.customerLang, phoneticText: rb.phonetic });
      return data;
    }

    if (data.isShort) {
      showCustomerAlert('Description has fewer than 5 words. Can you add one more landmark?', 'warn');
      if (speakReadback) {
        await EchoVoice.speak('Can you add one more landmark?', { lang: state.customerLang });
      }
    } else {
      showCustomerAlert('');
    }

    if (Array.isArray(data.unknownWords) && data.unknownWords.length > 0) {
      const quoted = data.unknownWords.map((w) => `"${w}"`).join(', ');
      el.unknownWordsText.textContent = `Did you mean ${quoted} as written? Kept as quoted landmark.`;
      el.unknownWordsBox.hidden = false;
    } else {
      el.unknownWordsBox.hidden = true;
    }

    state.customerCards = data.cards || [];
    el.customerSaveBanner.hidden = true;
    renderCustomerCards();

    if (speakReadback && state.customerCards.length > 0) {
      const rb = buildReadback(state.customerCards);
      await EchoVoice.speak(rb.native, { lang: state.customerLang, phoneticText: rb.phonetic });
    }
    return data;
  }

  function renderAlternatives(container, alternatives, onSelect) {
    container.innerHTML = '';
    if (!alternatives || alternatives.length <= 1) return;
    alternatives.slice(0, 3).forEach((alt, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn';
      btn.textContent = `${idx + 1}. "${alt.transcript}"`;
      btn.addEventListener('click', () => onSelect(alt.transcript));
      container.appendChild(btn);
    });
  }

  async function confirmAndSaveCustomerChain({ pinOverride, orderLabelOverride } = {}) {
    if (!state.customerCards.length) return null;

    const pin = pinOverride || {
      lat: state.customerPin.lat,
      lng: state.customerPin.lng
    };

    const res = await fetch('/api/chains', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderLabel: orderLabelOverride || 'Order #1042 (2 items)',
        neighbourhood: state.customerPin.neighbourhood,
        city: state.customerPin.city,
        language: state.customerLang,
        pin,
        landmarks: state.customerCards
      })
    });
    const data = await res.json();
    if (!res.ok) {
      showCustomerAlert(data.error || 'Failed to save landmark chain.', 'danger');
      return null;
    }

    EchoVoice.playEarcon('success');
    el.customerSaveBanner.hidden = false;
    el.customerSaveBanner.textContent = data.merged
      ? `Merged with nearby chain! ${data.chain.customerCount} customers agree (Confidence: ${data.chain.confidence}%).`
      : `Saved "${data.chain.orderLabel}" with starting confidence ${data.chain.confidence}%.`;

    await fetchChains();
    return data;
  }

  function handleCustomerVoiceError(code) {
    state.customerFailures += 1;
    EchoVoice.playEarcon('warn');
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      el.customerFallbackBox.hidden = false;
      showCustomerAlert(
        'Microphone permission denied. Enable mic access in site settings, type below, or run Demo Mode.',
        'danger'
      );
    } else if (code === 'audio-capture') {
      el.customerFallbackBox.hidden = false;
      showCustomerAlert('No microphone detected. Type your landmark description below or try Demo Mode.', 'warn');
    } else if (code === 'network') {
      el.customerFallbackBox.hidden = false;
      showCustomerAlert(
        'Browser speech recognition service is unreachable. Type below or try Demo Mode.',
        'warn'
      );
    } else if (code === 'not-supported') {
      el.customerFallbackBox.hidden = false;
      showCustomerAlert('Speech recognition not supported in this browser. Type below or run Demo Mode.', 'warn');
    } else {
      if (state.customerFailures >= 2) el.customerFallbackBox.hidden = false;
      showCustomerAlert(`Voice error (${code}). Tap mic again or type below.`, 'warn');
    }
  }

  function toggleCustomerMic() {
    if (state.isListeningCustomer) {
      EchoVoice.stopListening();
      state.isListeningCustomer = false;
      el.customerMicBtn.classList.remove('listening');
      el.customerMicLabel.textContent = 'TAP TO SPEAK';
      return;
    }

    if (!EchoVoice.isSpeechRecognitionSupported()) {
      handleCustomerVoiceError('not-supported');
      return;
    }

    state.isListeningCustomer = true;
    el.customerMicBtn.classList.add('listening');
    el.customerMicLabel.textContent = 'LISTENING...';
    el.customerCaptions.textContent = 'Listening... speak now';
    el.customerAltChips.innerHTML = '';
    showCustomerAlert('');

    EchoVoice.startListening({
      lang: state.customerLang,
      silenceTimeoutMs: 4000,
      onLevel: (lvl) => updateNoiseMeter(el.customerNoiseBars, el.customerNoiseStatus, lvl),
      onInterim: (text) => {
        el.customerCaptions.textContent = text;
      },
      onResult: async (res) => {
        state.customerFailures = 0;
        el.customerCaptions.textContent = res.transcript;
        renderAlternatives(el.customerAltChips, res.alternatives, (chosen) => {
          el.customerCaptions.textContent = chosen;
          parseCustomerText(chosen);
        });
        await parseCustomerText(res.transcript);
      },
      onSilence: async () => {
        state.customerFailures += 1;
        const msg = "I didn't hear anything. Tap and speak again.";
        el.customerCaptions.textContent = msg;
        showCustomerAlert(msg, 'warn');
        if (state.customerFailures >= 2) el.customerFallbackBox.hidden = false;
        await EchoVoice.speak(msg, { lang: state.customerLang });
      },
      onNoisy: async (_reason, res) => {
        state.customerFailures += 1;
        const msg = "It's noisy. Please move somewhere quieter and try again.";
        if (res?.transcript) {
          el.customerCaptions.textContent = res.transcript;
          renderAlternatives(el.customerAltChips, res.alternatives, (chosen) => {
            el.customerCaptions.textContent = chosen;
            parseCustomerText(chosen);
          });
        }
        showCustomerAlert(msg, 'warn');
        if (state.customerFailures >= 2) el.customerFallbackBox.hidden = false;
        await EchoVoice.speak(msg, { lang: state.customerLang });
      },
      onError: handleCustomerVoiceError,
      onEnd: () => {
        state.isListeningCustomer = false;
        el.customerMicBtn.classList.remove('listening');
        el.customerMicLabel.textContent = 'TAP TO SPEAK';
        updateNoiseMeter(el.customerNoiseBars, el.customerNoiseStatus, 0);
      }
    });
  }

  // ==================== RIDER FLOW ====================

  function renderRiderOrders() {
    el.riderOrderList.innerHTML = '';
    if (!state.chains.length) {
      el.riderOrderList.innerHTML = '<p class="muted">No delivery chains yet.</p>';
      return;
    }

    state.chains.forEach((chain) => {
      const stepsCount = chain.consensusSteps ? chain.consensusSteps.length : chain.landmarks.length;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `order-row ${chain.id === state.riderActiveChainId ? 'selected' : ''}`;
      btn.innerHTML = `
        <div>
          <strong style="font-size: 0.94rem;">${escapeHtml(chain.orderLabel)}</strong>
          <div class="muted" style="font-size: 0.8rem;">${escapeHtml(chain.neighbourhood)} · ${stepsCount} steps</div>
        </div>
        <div style="text-align: right;">
          <span class="tag mono">${chain.confidence}%</span>
          <div class="muted tabular" style="font-size: 0.76rem; margin-top: 2px;">${chain.customerCount} ${chain.customerCount === 1 ? 'cust.' : 'agree'}</div>
        </div>
      `;
      btn.addEventListener('click', () => selectRiderOrder(chain.id, true));
      el.riderOrderList.appendChild(btn);
    });
  }

  async function selectRiderOrder(chainId, autoSpeak = true) {
    state.riderActiveChainId = chainId;
    state.riderStepIndex = 0;
    el.riderWrongBox.hidden = true;
    renderRiderOrders();
    updateTtsBadge();

    const shortLang = state.riderLang.split('-')[0];
    const res = await fetch(`/api/translate?lang=${encodeURIComponent(shortLang)}&chainId=${encodeURIComponent(chainId)}`);
    const data = await res.json();
    if (!res.ok) {
      showRiderAlert(data.error || 'Could not load translation.', 'danger');
      return null;
    }

    state.riderTranslated = data;
    el.translateNotice.textContent = data.notice;
    el.riderEmptyState.hidden = true;
    el.riderPlayerCard.hidden = false;

    const chain = state.chains.find((c) => c.id === chainId);
    el.riderActiveTitle.textContent = chain ? `${chain.orderLabel} · ${chain.neighbourhood}` : 'Spoken Landmark Guide';

    renderRiderSteps();

    if (autoSpeak && data.steps.length > 0) {
      await speakFullRiderChain();
    }
    return data;
  }

  function renderRiderSteps() {
    const tr = state.riderTranslated;
    if (!tr || !tr.steps.length) return;

    el.riderStepCounter.textContent = `Step ${state.riderStepIndex + 1} / ${tr.steps.length}`;
    el.riderOriginalSteps.innerHTML = '';
    el.riderTranslatedSteps.innerHTML = '';
    el.riderWrongStepBtns.innerHTML = '';

    tr.steps.forEach((step, idx) => {
      const isCurrent = idx === state.riderStepIndex;

      const origDiv = document.createElement('div');
      origDiv.className = `step-node ${isCurrent ? 'active-step' : ''}`;
      origDiv.innerHTML = `
        <div class="step-left">
          <span class="step-index mono">${String(step.stepNumber).padStart(2, '0')}</span>
          <span class="landmark-emoji" aria-hidden="true">${step.icon}</span>
          <div>
            <div class="step-text">${escapeHtml(step.originalText)}</div>
            ${step.aliases && step.aliases.length ? `<div class="step-subtext">Also described as: "${escapeHtml(step.aliases[0])}"</div>` : ''}
            <div class="tag-row">
              <span class="tag">${escapeHtml(step.type)}</span>
              ${step.relation !== 'none' ? `<span class="tag tag-rel">${escapeHtml(step.relation)}</span>` : ''}
              ${step.agreementCount >= 2 ? `<span class="tag tag-agree">${step.agreementCount} agree</span>` : ''}
              ${step.ephemeralWarning ? `<span class="tag tag-fragile">${escapeHtml(step.ephemeralWarning)}</span>` : ''}
            </div>
          </div>
        </div>
      `;
      origDiv.addEventListener('click', () => {
        state.riderStepIndex = idx;
        speakCurrentRiderStep();
      });
      el.riderOriginalSteps.appendChild(origDiv);

      const trDiv = document.createElement('div');
      trDiv.className = `step-node ${isCurrent ? 'active-step' : ''}`;
      trDiv.innerHTML = `
        <div class="step-left">
          <span class="step-index mono">${String(step.stepNumber).padStart(2, '0')}</span>
          <span class="landmark-emoji" aria-hidden="true">${step.icon}</span>
          <div>
            <div class="step-text">${escapeHtml(step.translatedStepText)}</div>
            ${step.phoneticPrompt && tr.lang !== 'en' ? `<div class="step-subtext mono">${escapeHtml(step.phoneticPrompt)}</div>` : ''}
            <div class="tag-row">
              ${step.canonicalTranslated ? `<span class="tag tag-agree">${escapeHtml(step.canonicalTranslated)}</span>` : ''}
              ${step.relationTranslated ? `<span class="tag tag-rel">${escapeHtml(step.relationTranslated)}</span>` : ''}
            </div>
          </div>
        </div>
      `;
      trDiv.addEventListener('click', () => {
        state.riderStepIndex = idx;
        speakCurrentRiderStep();
      });
      el.riderTranslatedSteps.appendChild(trDiv);

      const wrongBtn = document.createElement('button');
      wrongBtn.type = 'button';
      wrongBtn.className = 'chip-btn';
      wrongBtn.textContent = `Step ${step.stepNumber}`;
      wrongBtn.addEventListener('click', () => {
        state.riderWrongStep = step.stepNumber;
        showRiderAlert(`Selected Step ${step.stepNumber}. Record or type a better landmark below.`, 'warn');
      });
      el.riderWrongStepBtns.appendChild(wrongBtn);
    });
  }

  async function speakCurrentRiderStep() {
    const tr = state.riderTranslated;
    if (!tr || !tr.steps.length) return;
    const step = tr.steps[state.riderStepIndex];
    if (!step) return;
    renderRiderSteps();
    await EchoVoice.speak(step.spokenPrompt, {
      lang: state.riderLang,
      rate: state.riderRate,
      phoneticText: step.phoneticPrompt
    });
    if (state.handsFree && state.activeView === 'rider' && !state.isListeningRider) {
      setTimeout(() => toggleRiderMic(), 300);
    }
  }

  async function speakFullRiderChain() {
    const tr = state.riderTranslated;
    if (!tr || !tr.steps.length) return;
    const res = await EchoVoice.speakSequence(tr.steps, {
      lang: state.riderLang,
      rate: state.riderRate,
      onStepStart: (idx) => {
        state.riderStepIndex = idx;
        renderRiderSteps();
      }
    });
    if (!res.cancelled && state.handsFree && state.activeView === 'rider' && !state.isListeningRider) {
      setTimeout(() => toggleRiderMic(), 300);
    }
  }

  async function executeRiderCommand(cmdOrText) {
    if (!state.riderActiveChainId) return;
    const cmd = EchoVoice.matchCommand(cmdOrText) || cmdOrText;

    if (cmd === 'repeat') {
      showRiderAlert(`Repeating Step ${state.riderStepIndex + 1}...`, 'info');
      await speakCurrentRiderStep();
    } else if (cmd === 'next') {
      const total = state.riderTranslated?.steps?.length || 1;
      state.riderStepIndex = Math.min(total - 1, state.riderStepIndex + 1);
      showRiderAlert(`Step ${state.riderStepIndex + 1} of ${total}.`, 'info');
      await speakCurrentRiderStep();
    } else if (cmd === 'slower') {
      state.riderRate = Math.max(0.5, Number((state.riderRate * 0.75).toFixed(2)));
      el.riderSpeedLabel.textContent = `${state.riderRate.toFixed(2)}x`;
      showRiderAlert(`Speech speed lowered to ${state.riderRate.toFixed(2)}x.`, 'info');
      await speakCurrentRiderStep();
    } else if (cmd === 'faster') {
      state.riderRate = Math.min(2.0, Number((state.riderRate * 1.25).toFixed(2)));
      el.riderSpeedLabel.textContent = `${state.riderRate.toFixed(2)}x`;
      showRiderAlert(`Speech speed raised to ${state.riderRate.toFixed(2)}x.`, 'info');
      await speakCurrentRiderStep();
    } else if (cmd === 'found') {
      await submitRiderFeedback(true);
    } else if (cmd === 'wrong') {
      const stepNum = EchoVoice.extractStepNumber(cmdOrText);
      if (stepNum) state.riderWrongStep = stepNum;
      await submitRiderFeedback(false);
    } else {
      showRiderAlert(`Command "${cmdOrText}" not recognized. Say Repeat, Next step, Slower, Faster, Found it, or Can't find it.`, 'warn');
    }
  }

  async function submitRiderFeedback(found, replacementText = null) {
    if (!state.riderActiveChainId) return null;
    const body = { found };
    if (!found) {
      body.wrongStep = state.riderWrongStep || state.riderStepIndex + 1;
      if (replacementText) body.replacementText = replacementText;
    }

    const res = await fetch(`/api/chains/${encodeURIComponent(state.riderActiveChainId)}/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) {
      showRiderAlert(data.error || 'Feedback failed.', 'danger');
      return null;
    }

    await fetchChains();

    if (found) {
      EchoVoice.playEarcon('success');
      el.riderWrongBox.hidden = true;
      const reply = state.riderTranslated?.phrases?.greatThankYou || 'Great, thank you';
      const romanReply = state.riderTranslated?.romanPhrases?.greatThankYou || null;
      showRiderAlert(`Great, thank you! Confidence rose to ${data.chain.confidence}% (${data.chain.confirmedDeliveries} confirmed deliveries).`, 'ok');
      await EchoVoice.speak(reply, { lang: state.riderLang, rate: state.riderRate, phoneticText: romanReply });
    } else {
      EchoVoice.playEarcon('warn');
      el.riderWrongBox.hidden = false;
      state.riderWrongStep = body.wrongStep;
      const prompt = state.riderTranslated?.phrases?.whichStepWrong || 'Which step was wrong?';
      const romanPrompt = state.riderTranslated?.romanPhrases?.whichStepWrong || null;
      if (replacementText) {
        await selectRiderOrder(state.riderActiveChainId, false);
        showRiderAlert(`Updated Step ${body.wrongStep} with "${replacementText}" (confidence ${data.chain.confidence}%).`, 'ok');
        el.riderWrongBox.hidden = true;
      } else {
        showRiderAlert(`Confidence lowered to ${data.chain.confidence}%. Which step was wrong? Record or type a better landmark.`, 'danger');
        await EchoVoice.speak(prompt, { lang: state.riderLang, rate: state.riderRate, phoneticText: romanPrompt });
      }
    }
    return data;
  }

  function handleRiderVoiceError(code) {
    state.riderFailures += 1;
    el.riderFallbackBox.hidden = false;
    EchoVoice.playEarcon('warn');
    if (code === 'not-allowed' || code === 'service-not-allowed') {
      showRiderAlert('Microphone permission denied. Enable mic in browser settings or use the buttons / text box below.', 'danger');
    } else if (code === 'network') {
      showRiderAlert('Browser speech service unreachable. Use the backup buttons or type command below.', 'warn');
    } else {
      showRiderAlert(`Voice error (${code}). Use the backup buttons or type command below.`, 'warn');
    }
  }

  function toggleRiderMic() {
    if (state.isListeningRider) {
      EchoVoice.stopListening();
      state.isListeningRider = false;
      el.riderMicBtn.classList.remove('listening');
      el.riderMicLabel.textContent = 'VOICE COMMAND';
      return;
    }

    if (!EchoVoice.isSpeechRecognitionSupported()) {
      handleRiderVoiceError('not-supported');
      return;
    }

    state.isListeningRider = true;
    el.riderMicBtn.classList.add('listening');
    el.riderMicLabel.textContent = 'LISTENING...';
    el.riderCaptions.textContent = 'Listening for command...';
    el.riderAltChips.innerHTML = '';

    EchoVoice.startListening({
      lang: state.riderLang,
      silenceTimeoutMs: 4000,
      onLevel: (lvl) => updateNoiseMeter(el.riderNoiseBars, el.riderNoiseStatus, lvl),
      onInterim: (text) => {
        el.riderCaptions.textContent = text;
      },
      onResult: async (res) => {
        state.riderFailures = 0;
        el.riderCaptions.textContent = res.transcript;
        renderAlternatives(el.riderAltChips, res.alternatives, (chosen) => {
          el.riderCaptions.textContent = chosen;
          executeRiderCommand(chosen);
        });
        await executeRiderCommand(res.transcript);
      },
      onSilence: async () => {
        state.riderFailures += 1;
        const msg = "I didn't hear anything. Tap and speak again.";
        el.riderCaptions.textContent = msg;
        showRiderAlert(msg, 'warn');
        if (state.riderFailures >= 2) el.riderFallbackBox.hidden = false;
        await EchoVoice.speak(msg, { lang: state.riderLang });
      },
      onNoisy: async () => {
        state.riderFailures += 1;
        const msg = "It's noisy. Please move somewhere quieter and try again.";
        showRiderAlert(msg, 'warn');
        if (state.riderFailures >= 2) el.riderFallbackBox.hidden = false;
        await EchoVoice.speak(msg, { lang: state.riderLang });
      },
      onError: handleRiderVoiceError,
      onEnd: () => {
        state.isListeningRider = false;
        el.riderMicBtn.classList.remove('listening');
        el.riderMicLabel.textContent = 'VOICE COMMAND';
        updateNoiseMeter(el.riderNoiseBars, el.riderNoiseStatus, 0);
      }
    });
  }

  // ==================== DASHBOARD & SPATIAL RADAR ====================

  function getConfidenceTier(conf) {
    if (conf >= 80) return { label: 'Healthy', cls: 'conf-healthy', tagClass: 'tag-agree', dot: '#0f766e' };
    if (conf >= 50) return { label: 'Medium', cls: 'conf-medium', tagClass: 'tag-fragile', dot: '#d97706' };
    return { label: 'Weak', cls: 'conf-weak', tagClass: 'tag', dot: '#be123c' };
  }

  function renderMergeRadar(chains) {
    const svg = el.mergeRadarSvg;
    if (!svg) return;
    const W = 360;
    const H = 230;

    if (!chains.length) {
      svg.innerHTML = `<text x="180" y="115" text-anchor="middle" fill="#a8a29e" font-size="13">No pins to display</text>`;
      return;
    }

    const lats = chains.map((c) => c.pin.lat);
    const lngs = chains.map((c) => c.pin.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const spanLat = Math.max(0.01, maxLat - minLat);
    const spanLng = Math.max(0.01, maxLng - minLng);

    const pad = 38;
    const project = (pin) => ({
      x: pad + ((pin.lng - minLng) / spanLng) * (W - pad * 2),
      y: H - pad - ((pin.lat - minLat) / spanLat) * (H - pad * 2)
    });

    const grid = [
      `<circle cx="180" cy="115" r="38" fill="none" stroke="#292524" stroke-dasharray="4 4"/>`,
      `<circle cx="180" cy="115" r="80" fill="none" stroke="#292524" stroke-dasharray="4 4"/>`,
      `<line x1="0" y1="115" x2="${W}" y2="115" stroke="#292524" stroke-width="1"/>`,
      `<line x1="180" y1="0" x2="180" y2="${H}" stroke="#292524" stroke-width="1"/>`
    ].join('');

    const pins = chains
      .map((c) => {
        const pt = project(c.pin);
        const tier = getConfidenceTier(c.confidence);
        const isSel = c.id === state.selectedDashboardId;
        const halo = c.customerCount >= 2
          ? `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="17" fill="rgba(59,130,246,0.22)" stroke="#60a5fa" stroke-width="1.5" stroke-dasharray="3 2"/>`
          : '';
        const label = escapeHtml(c.orderLabel.replace('Order ', '').replace('Demo ', ''));
        return `
          <g class="radar-pin" data-chain-id="${escapeHtml(c.id)}" style="cursor: pointer;">
            ${halo}
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${isSel ? 8 : 6}" fill="${tier.dot}" stroke="#ffffff" stroke-width="${isSel ? 2.5 : 1.5}"/>
            <text x="${pt.x.toFixed(1)}" y="${(pt.y - 11).toFixed(1)}" text-anchor="middle" fill="#e7e5e4" font-size="10" font-weight="700">${label}</text>
          </g>
        `;
      })
      .join('');

    svg.innerHTML = `${grid}${pins}`;
    svg.querySelectorAll('.radar-pin').forEach((node) => {
      node.addEventListener('click', () => {
        state.selectedDashboardId = node.getAttribute('data-chain-id');
        renderDashboard();
      });
    });
  }

  function renderDashboard() {
    const filtered = state.cityFilter === 'all'
      ? state.chains
      : state.chains.filter((c) => (c.city || '').toLowerCase() === state.cityFilter.toLowerCase());

    const totalChains = filtered.length;
    const healthyCount = filtered.filter((c) => c.confidence >= 80).length;
    const totalDeliveries = filtered.reduce((acc, c) => acc + (c.confirmedDeliveries || 0), 0);
    const callMinsSaved = (totalDeliveries * 3.5).toFixed(1);
    const flaggedCount = filtered.filter((c) => c.confidence < 40).length;

    // First-Attempt Success Rate — only chains with actual feedback
    const feedbackChains = filtered.filter((c) => typeof c.firstAttemptSucceeded === 'boolean');
    const successCount = feedbackChains.filter((c) => c.firstAttemptSucceeded).length;
    const fasr = feedbackChains.length
      ? Math.round((successCount / feedbackChains.length) * 100)
      : null;
    const fasrDisplay = fasr !== null ? `${fasr}%` : '—';
    const fasrColor = fasr === null ? 'var(--ink)' : fasr >= 70 ? 'var(--teal)' : fasr >= 40 ? 'var(--amber)' : 'var(--crimson)';

    el.dashboardKpis.innerHTML = `
      <div class="kpi-tile"><div class="kicker">Active Chains</div><div class="kpi-num tabular">${totalChains}</div></div>
      <div class="kpi-tile"><div class="kicker">Healthy (80%+)</div><div class="kpi-num tabular" style="color: var(--teal);">${healthyCount}</div></div>
      <div class="kpi-tile"><div class="kicker">Est. Call Time Saved</div><div class="kpi-num tabular" style="color: var(--cobalt);">${callMinsSaved} min</div></div>
      <div class="kpi-tile"><div class="kicker">First-Attempt Success</div><div class="kpi-num tabular" style="color: ${fasrColor};">${fasrDisplay}</div></div>
      <div class="kpi-tile"><div class="kicker">Needs Re-verification</div><div class="kpi-num tabular" style="color: ${flaggedCount ? 'var(--crimson)' : 'var(--ink)'};">${flaggedCount}</div></div>
    `;

    renderMergeRadar(filtered);
    el.dashboardList.innerHTML = '';

    if (!filtered.length) {
      el.dashboardList.innerHTML = '<p class="muted">No landmark chains match this city filter.</p>';
      return;
    }

    filtered.forEach((chain) => {
      const tier = getConfidenceTier(chain.confidence);
      const isSelected = chain.id === state.selectedDashboardId;
      const stepsToShow = chain.consensusSteps && chain.consensusSteps.length
        ? chain.consensusSteps
        : chain.landmarks || [];

      const card = document.createElement('article');
      card.className = 'sheet';
      card.style.padding = '16px';
      if (isSelected) card.style.borderColor = 'var(--cobalt)';
      const customerLabel = chain.customerCount >= 2 ? `${chain.customerCount} customers agree` : '1 customer';

      card.innerHTML = `
        <div class="row-between">
          <div>
            <h3 class="sheet-title" style="font-size: 1rem;">${escapeHtml(chain.orderLabel)}</h3>
            <div class="muted mono" style="font-size: 0.78rem;">${escapeHtml(chain.neighbourhood)} · ${chain.pin.lat.toFixed(4)}, ${chain.pin.lng.toFixed(4)}</div>
          </div>
          <div style="display: flex; gap: 5px; align-items: center; flex-wrap: wrap;">
            <span class="tag ${tier.tagClass}">${tier.label} · ${chain.confidence}%</span>
            <span class="tag tag-rel">${customerLabel}</span>
            <span class="tag tabular">${chain.confirmedDeliveries} delivered</span>
            ${chain.confidence < 40 ? '<span class="tag tag-fragile">Re-verify</span>' : ''}
          </div>
        </div>
        <div class="conf-track" aria-label="Confidence ${chain.confidence}%">
          <div class="conf-fill ${tier.cls}" style="width: ${chain.confidence}%"></div>
        </div>
        <div class="route-timeline">
          ${stepsToShow
            .map(
              (lm, idx) => `
              <div class="step-node" style="padding: 9px 12px;">
                <div class="step-left">
                  <span class="step-index mono">${String(idx + 1).padStart(2, '0')}</span>
                  <span class="landmark-emoji" style="font-size: 1.3rem;" aria-hidden="true">${lm.icon || '📍'}</span>
                  <div>
                    <div class="step-text" style="font-size: 0.92rem;">${escapeHtml(lm.text)}</div>
                    ${lm.aliases && lm.aliases.length ? `<div class="step-subtext">Also: "${escapeHtml(lm.aliases[0])}"</div>` : ''}
                    <div class="tag-row">
                      <span class="tag">${escapeHtml(lm.type || 'other')}</span>
                      ${lm.relation && lm.relation !== 'none' ? `<span class="tag tag-rel">${escapeHtml(lm.relation)}</span>` : ''}
                      ${lm.agreementCount >= 2 ? `<span class="tag tag-agree">${lm.agreementCount} agree</span>` : ''}
                      ${lm.ephemeralWarning ? `<span class="tag tag-fragile">${escapeHtml(lm.ephemeralWarning)}</span>` : ''}
                    </div>
                  </div>
                </div>
              </div>`
            )
            .join('')}
        </div>
      `;
      el.dashboardList.appendChild(card);
    });
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function bindEvents() {
    el['tab-customer'].addEventListener('click', () => switchView('customer'));
    el['tab-rider'].addEventListener('click', () => switchView('rider'));
    el['tab-dashboard'].addEventListener('click', () => switchView('dashboard'));

    el.customerLangSelect.addEventListener('change', (e) => {
      state.customerLang = e.target.value;
    });

    el.neighbourhoodSelect.addEventListener('change', (e) => {
      const [latStr, lngStr, ...rest] = e.target.value.split(',');
      const neighbourhood = rest.join(',').trim();
      const city = neighbourhood.split(',').pop().trim();
      state.customerPin = {
        lat: Number(latStr),
        lng: Number(lngStr),
        neighbourhood,
        city
      };
      el.gpsStatus.textContent = `${latStr}, ${lngStr}`;
    });

    el.useGpsBtn.addEventListener('click', () => {
      if (!navigator.geolocation) {
        el.gpsStatus.textContent = 'GPS unavailable';
        return;
      }
      el.gpsStatus.textContent = 'Locating...';
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          state.customerPin = {
            lat: Number(pos.coords.latitude.toFixed(5)),
            lng: Number(pos.coords.longitude.toFixed(5)),
            neighbourhood: 'GPS Pin',
            city: 'Local'
          };
          el.gpsStatus.textContent = `${state.customerPin.lat}, ${state.customerPin.lng}`;
        },
        () => {
          el.gpsStatus.textContent = 'GPS blocked (using pin)';
        },
        { timeout: 5000 }
      );
    });

    el.replayCustomerIntroBtn.addEventListener('click', () => {
      const short = state.customerLang.split('-')[0];
      const loc = CUSTOMER_LOCALE[short] || CUSTOMER_LOCALE.en;
      EchoVoice.speak(loc.intro, { lang: state.customerLang, phoneticText: loc.romanIntro });
    });

    el.customerMicBtn.addEventListener('click', toggleCustomerMic);
    el.toggleCustomerTextBtn.addEventListener('click', () => {
      el.customerFallbackBox.hidden = !el.customerFallbackBox.hidden;
    });
    el.customerTextSubmitBtn.addEventListener('click', () => {
      const val = el.customerTextInput.value;
      el.customerCaptions.textContent = val;
      parseCustomerText(val);
    });
    el.customerTextInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') el.customerTextSubmitBtn.click();
    });

    document.querySelectorAll('.sample-chip[data-sample]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sample = btn.getAttribute('data-sample');
        el.customerTextInput.value = sample;
        el.customerCaptions.textContent = sample;
        parseCustomerText(sample);
      });
    });

    el.acceptUnknownBtn.addEventListener('click', () => {
      el.unknownWordsBox.hidden = true;
    });

    el.confirmChainBtn.addEventListener('click', () => confirmAndSaveCustomerChain());
    el.fixStepPromptBtn.addEventListener('click', () => {
      el.stepFixPicker.hidden = !el.stepFixPicker.hidden;
      const short = state.customerLang.split('-')[0];
      const loc = CUSTOMER_LOCALE[short] || CUSTOMER_LOCALE.en;
      EchoVoice.speak(loc.whichStep, { lang: state.customerLang, phoneticText: loc.romanWhich });
    });
    el.readbackBtn.addEventListener('click', () => {
      const rb = buildReadback(state.customerCards);
      if (rb.native) EchoVoice.speak(rb.native, { lang: state.customerLang, phoneticText: rb.phonetic });
    });

    el.riderLangSelect.addEventListener('change', (e) => {
      state.riderLang = e.target.value;
      updateTtsBadge();
      if (state.riderActiveChainId) {
        selectRiderOrder(state.riderActiveChainId, true);
      }
    });
    el.handsFreeToggle.addEventListener('change', (e) => {
      state.handsFree = e.target.checked;
    });
    el.refreshOrdersBtn.addEventListener('click', fetchChains);
    el.riderMicBtn.addEventListener('click', toggleRiderMic);
    el.btnRepeat.addEventListener('click', () => executeRiderCommand('repeat'));
    el.btnNextStep.addEventListener('click', () => executeRiderCommand('next'));
    el.btnSlower.addEventListener('click', () => executeRiderCommand('slower'));
    el.btnFaster.addEventListener('click', () => executeRiderCommand('faster'));
    el.btnFoundIt.addEventListener('click', () => executeRiderCommand('found'));
    el.btnWrongStep.addEventListener('click', () => executeRiderCommand('wrong'));

    el.riderRecordFixBtn.addEventListener('click', () => {
      if (!EchoVoice.isSpeechRecognitionSupported()) {
        showRiderAlert('Type the better landmark in the box next to the button.', 'info');
        return;
      }
      EchoVoice.startListening({
        lang: state.riderLang,
        onInterim: (t) => { el.riderFixInput.value = t; },
        onResult: (res) => { el.riderFixInput.value = res.transcript; }
      });
    });

    el.riderFixSubmitBtn.addEventListener('click', () => {
      const replacement = el.riderFixInput.value.trim();
      if (!replacement) return;
      submitRiderFeedback(false, replacement);
      el.riderFixInput.value = '';
    });

    el.riderTextCmdBtn.addEventListener('click', () => {
      const val = el.riderTextCmdInput.value.trim();
      if (!val) return;
      el.riderCaptions.textContent = val;
      executeRiderCommand(val);
      el.riderTextCmdInput.value = '';
    });

    el.dashboardCityFilter.addEventListener('change', (e) => {
      state.cityFilter = e.target.value;
      renderDashboard();
    });
    el.refreshDashboardBtn.addEventListener('click', fetchChains);

    el.demoBtn.addEventListener('click', () => {
      if (window.EchoDemo) {
        window.EchoDemo.toggle();
      }
    });
    el.closeDemoPanel.addEventListener('click', () => {
      el.demoPanel.hidden = true;
    });
  }

  async function init() {
    cacheElements();
    initEqualizer(el.customerNoiseBars);
    initEqualizer(el.riderNoiseBars);
    bindEvents();
    updateTtsBadge();

    if (window.speechSynthesis && window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = updateTtsBadge;
    }

    if (!EchoVoice.isSpeechRecognitionSupported()) {
      el.browserSupportBanner.hidden = false;
      el.browserSupportBanner.textContent =
        'Web Speech Recognition is not supported in this browser (Chrome or Edge recommended for live mic). Text input and Demo Mode are ready below.';
      el.customerFallbackBox.hidden = false;
      el.riderFallbackBox.hidden = false;
    }

    await checkHealthAndLoadChains();
  }

  document.addEventListener('DOMContentLoaded', init);

  return {
    state,
    el,
    switchView,
    fetchChains,
    parseCustomerText,
    confirmAndSaveCustomerChain,
    selectRiderOrder,
    submitRiderFeedback,
    showCustomerAlert,
    showRiderAlert
  };
})();
