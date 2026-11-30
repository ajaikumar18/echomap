/**
 * Cross-Language Guided Demo Mode for EchoMap.
 * Runs a full end-to-end flow with zero microphone and zero API keys:
 * Customer 1 (English) -> Tamil Rider hears offline translation & says "Found it"
 * (confidence 50 -> 60) -> Customer 2 merges within 150 m ("2 customers agree") -> Dashboard.
 */

window.EchoDemo = (() => {
  let running = false;
  let cancelled = false;

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  function logStep(text) {
    const { demoPanel, demoLogList } = window.EchoApp.el;
    demoPanel.hidden = false;
    const li = document.createElement('li');
    li.textContent = text;
    demoLogList.appendChild(li);
    li.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function resetDemoLog() {
    const { demoPanel, demoLogList } = window.EchoApp.el;
    demoLogList.innerHTML = '';
    demoPanel.hidden = false;
  }

  async function run() {
    if (running) return;
    running = true;
    cancelled = false;

    const app = window.EchoApp;
    const { demoBtn, demoBtnLabel, customerCaptions, riderCaptions, riderLangSelect } = app.el;
    demoBtn.classList.add('running');
    demoBtnLabel.textContent = 'Stop Demo';
    resetDemoLog();

    const jitter = (Math.random() - 0.5) * 0.01;
    const demoPin1 = { lat: Number((13.0339 + jitter).toFixed(5)), lng: Number((80.2619 + jitter).toFixed(5)) };
    const demoPin2 = { lat: Number((demoPin1.lat + 0.0003).toFixed(5)), lng: Number((demoPin1.lng + 0.0002).toFixed(5)) };

    try {
      // 1. Customer 1 describes home
      app.switchView('customer');
      app.state.customerLang = 'en-IN';
      app.el.customerLangSelect.value = 'en-IN';
      app.state.customerPin = {
        lat: demoPin1.lat,
        lng: demoPin1.lng,
        neighbourhood: 'Mylapore Demo Lane, Chennai',
        city: 'Chennai'
      };
      app.el.gpsStatus.textContent = `${demoPin1.lat}, ${demoPin1.lng}`;

      const intro = 'Tell us how to find your home, as you would tell a friend. Take 20 seconds.';
      logStep(`Step 1/4 · App prompt: "${intro}"`);
      await EchoVoice.speak(intro, { lang: 'en-IN' });
      if (cancelled) return;

      const customer1Speech = 'The closed shop opposite the gate, then the staircase with the green railing.';
      customerCaptions.textContent = customer1Speech;
      logStep(`Customer 1 says: "${customer1Speech}"`);
      await app.parseCustomerText(customer1Speech, { speakReadback: true });
      if (cancelled) return;

      await sleep(450);
      const save1 = await app.confirmAndSaveCustomerChain({
        pinOverride: demoPin1,
        orderLabelOverride: 'Demo Order #1042 (2 items)'
      });
      if (!save1 || cancelled) return;
      const chainId = save1.chain.id;
      logStep(`Confirmed & saved ${save1.chain.orderLabel} (starting confidence: ${save1.chain.confidence}%).`);
      await sleep(550);

      // 2. Tamil-speaking Rider hears offline compositional translation & confirms "Found it"
      app.switchView('rider');
      app.state.riderLang = 'ta-IN';
      riderLangSelect.value = 'ta-IN';
      logStep('Step 2/4 · Tamil-speaking Rider selects Demo Order #1042 -> hears offline Tamil translation...');
      await app.selectRiderOrder(chainId, true);
      if (cancelled) return;

      riderCaptions.textContent = 'Found it (kidaichiduchu)';
      logStep('Rider says: "Found it" -> confidence rises from 50% to 60%...');
      await app.submitRiderFeedback(true);
      if (cancelled) return;
      await sleep(550);

      // 3. Second customer nearby with similar wording merges into same chain
      app.switchView('customer');
      app.state.customerPin = {
        lat: demoPin2.lat,
        lng: demoPin2.lng,
        neighbourhood: 'Mylapore Demo Lane, Chennai',
        city: 'Chennai'
      };
      const customer2Speech = 'the shut medical store across from the gate, the stairs with green railing';
      customerCaptions.textContent = customer2Speech;
      logStep(`Step 3/4 · Customer 2 (~40 m away) says: "${customer2Speech}"`);
      await app.parseCustomerText(customer2Speech, { speakReadback: true });
      if (cancelled) return;

      await sleep(450);
      const save2 = await app.confirmAndSaveCustomerChain({
        pinOverride: demoPin2,
        orderLabelOverride: 'Demo Order #1043 (1 item)'
      });
      if (!save2 || cancelled) return;
      logStep(`Merged into existing chain -> "${save2.chain.customerCount} customers agree"!`);
      await EchoVoice.speak(`${save2.chain.customerCount} customers agree.`, { lang: 'en-IN' });
      if (cancelled) return;

      // 4. Dashboard consensus & telemetry
      await sleep(550);
      app.switchView('dashboard');
      logStep('Step 4/4 · Dashboard: showing "2 customers agree", 60% confidence, 3.5 min saved, and 150 m consensus radar.');
    } finally {
      running = false;
      demoBtn.classList.remove('running');
      demoBtnLabel.textContent = 'Demo Mode';
    }
  }

  function stop() {
    cancelled = true;
    running = false;
    EchoVoice.stopSpeaking();
    const { demoBtn, demoBtnLabel } = window.EchoApp.el;
    demoBtn.classList.remove('running');
    demoBtnLabel.textContent = 'Demo Mode';
    logStep('Demo stopped.');
  }

  function toggle() {
    if (running) {
      stop();
    } else {
      run();
    }
  }

  return { run, stop, toggle };
})();
