/**
 * Browser Web Speech API (SpeechRecognition + speechSynthesis), Web Audio API
 * AnalyserNode noise meter + earcon cues, and phonetic TTS fallback when native
 * regional voices are not installed on the user's OS.
 */

window.EchoVoice = (() => {
  const SpeechRecognitionCtor =
    window.SpeechRecognition || window.webkitSpeechRecognition || null;

  let activeRecognition = null;
  let audioCtx = null;
  let mediaStream = null;
  let noiseRafId = null;
  let sequenceToken = 0;

  const COMMAND_PATTERNS = {
    repeat: [
      'repeat', 'say again', 'again', 'once more',
      'dobara', 'phir se', 'wapas',
      'marubadiyum', 'thirumba', 'innoru murai',
      'matte', 'innomme', 'marala', 'malli'
    ],
    next: [
      'next step', 'next', 'move on', 'go ahead',
      'agla', 'aage', 'adutha', 'aduthathu',
      'mundhe', 'mundu', 'tarvata'
    ],
    slower: [
      'slower', 'slow down', 'slow',
      'dheere', 'dhire', 'kam',
      'medhuva', 'methuva', 'medhuvaga',
      'nidhana', 'nidhanavagi', 'mellaga', 'nemmadiga'
    ],
    faster: [
      'faster', 'fast', 'speed up', 'quicker',
      'tez', 'jaldi', 'vegama', 'vegamaga',
      'bega', 'vegamga', 'twaraga'
    ],
    found: [
      'found it', 'found', 'delivered', 'reached', 'got it',
      'mil gaya', 'pahunch gaya',
      'kidaichiduchu', 'vandhutten', 'kidaithathu',
      'sikthu', 'bande', 'dorikindi', 'vachanu'
    ],
    wrong: [
      "can't find it", 'cant find it', 'cannot find', 'not found', 'wrong', 'missing',
      'galat', 'nahi mila',
      'thappu', 'kaanalai', 'kidaikala',
      'tappu', 'siglilla', 'dorakaledu', 'kaledu'
    ],
    yes: [
      'yes', 'yeah', 'yep', 'correct', 'confirm', 'right', 'save', 'okay', 'ok',
      'haan', 'ha', 'sahi', 'theek hai',
      'aama', 'aam', 'sari', 'seri',
      'houdu', 'avunu', 'sare'
    ],
    no: [
      'no', 'nope', 'change', 'fix', 'edit',
      'nahi', 'badlo', 'illai', 'illa', 'maathu',
      'beda', 'kaadu', 'marchu'
    ]
  };

  const STEP_NUMBER_WORDS = {
    1: ['1', 'one', 'first', 'ek', 'onnu', 'ondru', 'ondu', 'okati'],
    2: ['2', 'two', 'second', 'do', 'rendu', 'eradu'],
    3: ['3', 'three', 'third', 'teen', 'moonu', 'moondru', 'mooru', 'mudu'],
    4: ['4', 'four', 'fourth', 'char', 'naalu', 'naalku', 'nalugu'],
    5: ['5', 'five', 'fifth', 'paanch', 'anju', 'aidu', 'ayidu'],
    6: ['6', 'six', 'sixth', 'chhe', 'aaru']
  };

  function isSpeechRecognitionSupported() {
    return Boolean(SpeechRecognitionCtor);
  }

  function isSpeechSynthesisSupported() {
    return 'speechSynthesis' in window;
  }

  // Higher score = more natural sounding. Prefers neural / online voices and
  // penalises robotic engine voices that sound jagged.
  function scoreVoice(v, target, shortLang) {
    const vl = (v.lang || '').toLowerCase().replace('_', '-');
    let score = 0;
    if (vl === target) score += 50;
    else if (vl.startsWith(shortLang)) score += 20;
    else return -1;
    const name = v.name || '';
    if (/natural|neural/i.test(name)) score += 60;
    if (/online/i.test(name)) score += 30;
    if (/google/i.test(name)) score += 30;
    if (/microsoft/i.test(name)) score += 10;
    if (/siri|enhanced|premium/i.test(name)) score += 40;
    if (v.localService === false) score += 10;
    if (/espeak|festival|compact|flite/i.test(name)) score -= 80;
    return score;
  }

  const voiceCache = {};
  function findVoiceForLang(lang) {
    if (!isSpeechSynthesisSupported()) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const target = (lang || 'en-IN').toLowerCase();
    const shortLang = target.split('-')[0];
    const key = target + ':' + voices.length;
    if (voiceCache[key] !== undefined) return voiceCache[key];
    let best = null;
    let bestScore = -1;
    for (const v of voices) {
      const sc = scoreVoice(v, target, shortLang);
      if (sc > bestScore) {
        best = v;
        bestScore = sc;
      }
    }
    voiceCache[key] = best;
    return best;
  }

  // Browsers load voices asynchronously. Wait briefly so the first sentence
  // is not spoken with a default low-quality voice.
  function voicesReady() {
    return new Promise((resolve) => {
      if (!isSpeechSynthesisSupported()) return resolve();
      if ((window.speechSynthesis.getVoices() || []).length) return resolve();
      const t = setTimeout(resolve, 1200);
      window.speechSynthesis.addEventListener('voiceschanged', () => {
        clearTimeout(t);
        resolve();
      }, { once: true });
    });
  }

  /**
   * Returns true if the browser/OS has a native TTS voice for the language.
   */
  function hasNativeVoice(lang) {
    const shortLang = (lang || 'en').toLowerCase().split('-')[0];
    if (shortLang === 'en') return true;
    return Boolean(findVoiceForLang(lang));
  }

  /**
   * Plays short tactile Web Audio earcon tones (no external audio assets).
   */
  function playEarcon(kind = 'listen') {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const tone = (freq, startOffset, duration, type = 'sine') => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now + startOffset);
        gain.gain.setValueAtTime(0.08, now + startOffset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + startOffset);
        osc.stop(now + startOffset + duration);
      };

      if (kind === 'listen') {
        tone(587, 0, 0.11);
      } else if (kind === 'success') {
        tone(523, 0, 0.1);
        tone(784, 0.11, 0.18);
      } else if (kind === 'warn') {
        tone(330, 0, 0.14);
        tone(262, 0.14, 0.2);
      }

      setTimeout(() => ctx.close().catch(() => {}), 600);
    } catch (_err) {
      // Ignore audio context restrictions
    }
  }

  function stopSpeaking() {
    sequenceToken += 1;
    if (isSpeechSynthesisSupported()) {
      window.speechSynthesis.cancel();
    }
  }

  /**
   * Speaks text aloud. If a non-English language has no native OS voice installed
   * and phoneticText is provided, speaks phoneticText with an English-IN voice so
   * judges still hear the regional pronunciation instead of silence.
   */
  const DEFAULT_RATE = 0.92; // slightly slower than default sounds calmer and clearer
  const PAUSE_MS = 220;

  function splitIntoChunks(text) {
    return String(text)
      .split(/(?<=[.!?;:,])\s+/)
      .map((c) => c.trim())
      .filter(Boolean);
  }

  function speakChunk(chunk, { lang, rate, voice }) {
    return new Promise((resolve) => {
      try {
        const utter = new SpeechSynthesisUtterance(chunk);
        utter.lang = voice ? voice.lang : lang;
        utter.rate = Math.max(0.5, Math.min(1.6, rate));
        utter.pitch = 1.0;
        utter.volume = 1.0;
        if (voice) utter.voice = voice;
        let settled = false;
        const done = () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve();
        };
        const estMs = Math.max(1500, ((chunk.length / 11) * 1000) / utter.rate + 1500);
        const timer = setTimeout(done, estMs);
        utter.onend = done;
        utter.onerror = done;
        window.speechSynthesis.speak(utter);
      } catch (_err) {
        resolve();
      }
    });
  }

  function speak(text, { lang = 'en-IN', rate = DEFAULT_RATE, phoneticText = null, cancelPrevious = true } = {}) {
    return new Promise((resolve) => {
      if (!isSpeechSynthesisSupported() || (!text && !phoneticText)) {
        resolve({ usedPhonetic: false });
        return;
      }

      (async () => {
        try {
          await voicesReady();
          if (cancelPrevious) {
            window.speechSynthesis.cancel();
          }

          const nativeVoice = findVoiceForLang(lang);
          const usePhonetic = Boolean(!nativeVoice && phoneticText && !lang.toLowerCase().startsWith('en'));
          const spokenText = usePhonetic ? phoneticText : text;
          const voice = usePhonetic ? findVoiceForLang('en-IN') : nativeVoice;
          const speakLang = usePhonetic ? 'en-IN' : lang;
          const myToken = sequenceToken;

          const chunks = splitIntoChunks(spokenText);
          for (let i = 0; i < chunks.length; i++) {
            if (myToken !== sequenceToken) break;
            await speakChunk(chunks[i], { lang: speakLang, rate, voice });
            if (i < chunks.length - 1) {
              await new Promise((r) => setTimeout(r, PAUSE_MS));
            }
          }
          resolve({ usedPhonetic: usePhonetic, voiceName: voice ? voice.name : null });
        } catch (_err) {
          resolve({ usedPhonetic: false });
        }
      })();
    });
  }

  /**
   * Speaks an array of step items { spokenPrompt, phoneticPrompt } in sequence.
   */
  async function speakSequence(items, { lang = 'en-IN', rate = 0.92, onStepStart } = {}) {
    stopSpeaking();
    const myToken = sequenceToken;
    for (let i = 0; i < items.length; i++) {
      if (myToken !== sequenceToken) return { cancelled: true };
      if (onStepStart) onStepStart(i);
      const item = items[i];
      await speak(item.spokenPrompt, {
        lang,
        rate,
        phoneticText: item.phoneticPrompt,
        cancelPrevious: false
      });
      if (myToken !== sequenceToken) return { cancelled: true };
    }
    return { cancelled: false };
  }

  async function startNoiseMonitor({ onLevel, onSustainedNoise }) {
    stopNoiseMonitor();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      return false;
    }

    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;

      audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(mediaStream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let highSince = null;
      let triggered = false;

      const sample = () => {
        analyser.getByteTimeDomainData(dataArray);
        let sumSq = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const norm = (dataArray[i] - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / dataArray.length);
        const level = Math.min(100, Math.round(rms * 240));
        if (onLevel) onLevel(level);

        if (level >= 62) {
          if (!highSince) highSince = Date.now();
          if (!triggered && Date.now() - highSince >= 3000) {
            triggered = true;
            if (onSustainedNoise) onSustainedNoise();
          }
        } else {
          highSince = null;
        }

        noiseRafId = requestAnimationFrame(sample);
      };

      noiseRafId = requestAnimationFrame(sample);
      return true;
    } catch (_err) {
      return false;
    }
  }

  function stopNoiseMonitor() {
    if (noiseRafId) {
      cancelAnimationFrame(noiseRafId);
      noiseRafId = null;
    }
    if (mediaStream) {
      mediaStream.getTracks().forEach((t) => t.stop());
      mediaStream = null;
    }
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  }

  function stopListening() {
    if (activeRecognition) {
      try {
        activeRecognition.abort();
      } catch (_err) {
        // ignore
      }
      activeRecognition = null;
    }
    stopNoiseMonitor();
  }

  function startListening({
    lang = 'en-IN',
    silenceTimeoutMs = 4000,
    onInterim,
    onResult,
    onSilence,
    onNoisy,
    onLevel,
    onError,
    onEnd
  }) {
    if (!isSpeechRecognitionSupported()) {
      if (onError) onError('not-supported');
      if (onEnd) onEnd();
      return null;
    }

    stopListening();
    stopSpeaking();
    playEarcon('listen');

    let gotSpeech = false;
    let finished = false;
    let silenceTimer = null;

    const cleanup = () => {
      if (silenceTimer) {
        clearTimeout(silenceTimer);
        silenceTimer = null;
      }
      stopNoiseMonitor();
      activeRecognition = null;
    };

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = lang;
    recognition.interimResults = true;
    recognition.continuous = false;
    recognition.maxAlternatives = 3;
    activeRecognition = recognition;

    const resetSilenceTimer = () => {
      if (silenceTimer) clearTimeout(silenceTimer);
      silenceTimer = setTimeout(() => {
        if (!gotSpeech && !finished) {
          finished = true;
          try {
            recognition.stop();
          } catch (_err) {
            // ignore
          }
          cleanup();
          if (onSilence) onSilence();
          if (onEnd) onEnd();
        }
      }, silenceTimeoutMs);
    };

    recognition.onresult = (event) => {
      gotSpeech = true;
      if (silenceTimer) {
        clearTimeout(silenceTimer);
        silenceTimer = null;
      }

      let interim = '';
      let finalResult = null;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        if (res.isFinal) {
          const alternatives = [];
          for (let j = 0; j < Math.min(3, res.length); j++) {
            alternatives.push({
              transcript: res[j].transcript.trim(),
              confidence: typeof res[j].confidence === 'number' ? res[j].confidence : 0.85
            });
          }
          finalResult = {
            transcript: alternatives[0]?.transcript || '',
            confidence: alternatives[0]?.confidence ?? 0.85,
            alternatives
          };
        } else {
          interim += res[0].transcript;
        }
      }

      if (interim && onInterim) {
        onInterim(interim.trim());
      }

      if (finalResult && !finished) {
        finished = true;
        cleanup();
        if (finalResult.confidence > 0 && finalResult.confidence < 0.6 && onNoisy) {
          onNoisy('low-confidence', finalResult);
        } else if (onResult) {
          onResult(finalResult);
        }
        if (onEnd) onEnd();
      }
    };

    recognition.onerror = (event) => {
      if (finished) return;
      finished = true;
      cleanup();
      const code = event?.error || 'unknown';
      if (code === 'no-speech') {
        if (onSilence) onSilence();
      } else if (code !== 'aborted' && onError) {
        onError(code);
      }
      if (onEnd) onEnd();
    };

    recognition.onend = () => {
      if (!finished) {
        finished = true;
        cleanup();
        if (!gotSpeech && onSilence) {
          onSilence();
        }
        if (onEnd) onEnd();
      }
    };

    resetSilenceTimer();
    try {
      recognition.start();
    } catch (_err) {
      finished = true;
      cleanup();
      if (onError) onError('start-failed');
      if (onEnd) onEnd();
      return null;
    }

    startNoiseMonitor({
      onLevel,
      onSustainedNoise: () => {
        if (!finished) {
          finished = true;
          try {
            recognition.stop();
          } catch (_err) {
            // ignore
          }
          cleanup();
          if (onNoisy) onNoisy('sustained-noise');
          if (onEnd) onEnd();
        }
      }
    });

    return recognition;
  }

  function matchCommand(transcript) {
    if (!transcript || typeof transcript !== 'string') return null;
    const lower = transcript.trim().toLowerCase();

    for (const [cmd, phrases] of Object.entries(COMMAND_PATTERNS)) {
      for (const phrase of phrases) {
        if (lower.includes(phrase)) {
          return cmd;
        }
      }
    }
    return null;
  }

  function extractStepNumber(transcript) {
    if (!transcript) return null;
    const lower = transcript.toLowerCase();
    for (const [num, words] of Object.entries(STEP_NUMBER_WORDS)) {
      for (const w of words) {
        const re = new RegExp(`\\b${w}\\b`, 'i');
        if (re.test(lower)) return Number(num);
      }
    }
    return null;
  }

  return {
    COMMAND_PATTERNS,
    isSpeechRecognitionSupported,
    isSpeechSynthesisSupported,
    hasNativeVoice,
    playEarcon,
    speak,
    speakSequence,
    stopSpeaking,
    startListening,
    stopListening,
    matchCommand,
    extractStepNumber
  };
})();
