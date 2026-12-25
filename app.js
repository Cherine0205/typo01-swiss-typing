/* =========================================================
   TYPO/01 — Swiss International Style Typing Engine
   Supports EN / ZH switching, full Chinese IME composition,
   Time / Length modes, Web Audio SFX, SVG chart & localStorage.
   ========================================================= */
(function () {
  "use strict";

  const CORPUS = window.TYPO_CORPUS || { en: { words: [], quotes: [], code: [] }, zh: { words: [], quotes: [], poems: [] } };
  const STORAGE_HISTORY = "typo01_history_v1";
  const STORAGE_BEST = "typo01_best_v1";
  const STORAGE_PREFS = "typo01_prefs_v2";

  const CORPUS_MODES = {
    en: [
      { key: "words", index: "01", label: "WORDS" },
      { key: "quotes", index: "02", label: "QUOTES" },
      { key: "code", index: "03", label: "CODE" }
    ],
    zh: [
      { key: "words", index: "01", label: "WORDS" },
      { key: "quotes", index: "02", label: "QUOTES" },
      { key: "poems", index: "03", label: "POEMS" }
    ]
  };

  const TIME_OPTIONS = [15, 30, 60, 120];
  const LENGTH_OPTIONS = {
    en: [25, 50, 100],
    zh: [30, 60, 100]
  };

  const PUNCT_MAP = {
    ",": "，",
    ".": "。",
    ";": "；",
    ":": "：",
    "?": "？",
    "!": "！",
    "(": "（",
    ")": "）",
    '"': "”",
    "'": "’"
  };

  const QUOTE_OPEN_CLOSE_PAIRS = [
    ['"', "“", "”"],
    ["'", "‘", "’"]
  ];

  // =========================================================
  // State (Default: Chinese!)
  // =========================================================
  const state = {
    lang: "zh",
    corpusKey: "words",
    modeType: "time", // "time" | "length"
    timeLimit: 30,
    lengthLimit: 60,
    punctAuto: true,
    soundOn: false,

    // Rhythm sparkline ring buffer (32 bars)
    rhythmSlots: new Array(32).fill(0),
    rhythmPeak: 0,
    lastKeystrokeAt: 0,

    // Runtime
    phase: "idle", // "idle" | "running" | "finished"
    targetText: "",
    charStates: [], // 0=pending, 1=ok, -1=err
    charEls: [],
    cursor: 0,
    startTime: 0,
    elapsedSec: 0,
    timerId: null,
    sampleTimerId: null,
    lastSampleSecond: 0,
    speedSeries: [], // { sec, wpm, raw }

    totalTyped: 0,
    totalErrors: 0,
    currentStreak: 0,
    maxStreak: 0,
    isComposing: false,
    focused: true
  };

  // =========================================================
  // DOM References
  // =========================================================
  const $ = (id) => document.getElementById(id);

  const el = {
    brandBtn: $("brandBtn"),
    modeValuesGroup: $("modeValuesGroup"),
    langGroup: $("langGroup"),
    corpusBtn: $("corpusBtn"),
    corpusIndex: $("corpusIndex"),
    corpusLabel: $("corpusLabel"),
    restartBtn: $("restartBtn"),

    speedLabel: $("speedLabel"),
    bestBadge: $("bestBadge"),
    wpmValue: $("wpmValue"),
    streakBadge: $("streakBadge"),
    accValue: $("accValue"),
    timerLabel: $("timerLabel"),
    progressBadge: $("progressBadge"),
    timeValue: $("timeValue"),

    typingView: $("typingView"),
    resultView: $("resultView"),
    statusDot: $("statusDot"),
    statusText: $("statusText"),
    punctBtn: $("punctBtn"),
    soundBtn: $("soundBtn"),
    strictBtn: $("strictBtn"),

    typingBox: $("typingBox"),
    hiddenInput: $("hiddenInput"),
    textViewport: $("textViewport"),
    textFlow: $("textFlow"),
    imeBar: $("imeBar"),
    imeText: $("imeText"),
    focusOverlay: $("focusOverlay"),
    rhythmPeak: $("rhythmPeak"),
    rhythmBars: $("rhythmBars"),
    progressFill: $("progressFill"),

    resultTag: $("resultTag"),
    resultHeadline: $("resultHeadline"),
    nextTestBtn: $("nextTestBtn"),
    retryTestBtn: $("retryTestBtn"),
    copyResultBtn: $("copyResultBtn"),
    resSpeedLabel: $("resSpeedLabel"),
    resWpm: $("resWpm"),
    resAcc: $("resAcc"),
    resRawLabel: $("resRawLabel"),
    resRaw: $("resRaw"),
    resChars: $("resChars"),
    resStreak: $("resStreak"),
    resConsistency: $("resConsistency"),
    chartTitle: $("chartTitle"),
    chartMeta: $("chartMeta"),
    chartWrap: $("chartWrap"),
    historyTable: $("historyTable"),
    clearHistoryBtn: $("clearHistoryBtn"),
    corpusStats: $("corpusStats")
  };

  // =========================================================
  // Lightweight Mechanical SFX (Web Audio API)
  // =========================================================
  let audioCtx = null;

  function ensureAudio() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
  }

  function playKeySound(isError) {
    if (!state.soundOn) return;
    ensureAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    if (isError) {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(92, now + 0.06);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
    } else {
      osc.type = "square";
      const jitter = (Math.random() - 0.5) * 45;
      osc.frequency.setValueAtTime(420 + jitter, now);
      osc.frequency.exponentialRampToValueAtTime(110, now + 0.025);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + 0.032);
    }
  }

  // =========================================================
  // Storage Helpers
  // =========================================================
  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // ignore quota errors
    }
  }

  function savePrefs() {
    saveJSON(STORAGE_PREFS, {
      lang: state.lang,
      corpusKey: state.corpusKey,
      modeType: state.modeType,
      timeLimit: state.timeLimit,
      lengthLimit: state.lengthLimit,
      punctAuto: state.punctAuto,
      soundOn: state.soundOn
    });
  }

  function loadPrefs() {
    const p = loadJSON(STORAGE_PREFS, null);
    if (!p) return;
    if (p.lang === "en" || p.lang === "zh") state.lang = p.lang;
    const validModes = CORPUS_MODES[state.lang].map((m) => m.key);
    if (validModes.includes(p.corpusKey)) state.corpusKey = p.corpusKey;
    if (p.modeType === "time" || p.modeType === "length") state.modeType = p.modeType;
    if (TIME_OPTIONS.includes(p.timeLimit)) state.timeLimit = p.timeLimit;
    if (typeof p.lengthLimit === "number" && LENGTH_OPTIONS[state.lang].includes(p.lengthLimit)) {
      state.lengthLimit = p.lengthLimit;
    } else {
      state.lengthLimit = LENGTH_OPTIONS[state.lang][1];
    }
    if (typeof p.punctAuto === "boolean") state.punctAuto = p.punctAuto;
    if (typeof p.soundOn === "boolean") state.soundOn = p.soundOn;
  }

  function bestKey() {
    const val = state.modeType === "time" ? `${state.timeLimit}s` : `${state.lengthLimit}${state.lang === "zh" ? "c" : "w"}`;
    return `${state.lang}:${state.corpusKey}:${val}`;
  }

  function getBestScore() {
    const map = loadJSON(STORAGE_BEST, {});
    return map[bestKey()] || null;
  }

  function updateBestScore(speed, acc) {
    const map = loadJSON(STORAGE_BEST, {});
    const k = bestKey();
    const prev = map[k];
    if (!prev || speed > prev.speed || (speed === prev.speed && acc > prev.acc)) {
      map[k] = { speed, acc, date: Date.now() };
      saveJSON(STORAGE_BEST, map);
      return true;
    }
    return false;
  }

  function pushHistory(entry) {
    const list = loadJSON(STORAGE_HISTORY, []);
    list.unshift(entry);
    if (list.length > 20) list.length = 20;
    saveJSON(STORAGE_HISTORY, list);
  }

  // =========================================================
  // Corpus & Text Generation
  // =========================================================
  function shufflePick(arr, count, lastItem) {
    const out = [];
    if (!arr || arr.length === 0) return out;
    let pool = arr.slice();
    while (out.length < count) {
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
      }
      if (out.length === 0 && lastItem && pool[0] === lastItem && pool.length > 1) {
        [pool[0], pool[1]] = [pool[1], pool[0]];
      }
      for (let i = 0; i < pool.length && out.length < count; i++) {
        out.push(pool[i]);
      }
    }
    return out;
  }

  function generateText(targetCount) {
    const data = CORPUS[state.lang];
    const key = state.corpusKey;

    if (state.lang === "en") {
      if (key === "words") {
        const n = targetCount || (state.modeType === "length" ? state.lengthLimit : Math.max(90, state.timeLimit * 3));
        return shufflePick(data.words, n).join(" ");
      }
      if (key === "quotes") {
        const picked = shufflePick(data.quotes, state.modeType === "length" ? Math.max(1, Math.round(state.lengthLimit / 22)) : Math.max(3, Math.ceil(state.timeLimit / 18)));
        return picked.join(" ");
      }
      if (key === "code") {
        const picked = shufflePick(data.code, state.modeType === "length" ? Math.max(1, Math.round(state.lengthLimit / 15)) : Math.max(3, Math.ceil(state.timeLimit / 16)));
        return picked.join(" ");
      }
    } else {
      if (key === "words") {
        const targetChars = targetCount || (state.modeType === "length" ? state.lengthLimit : Math.max(160, state.timeLimit * 4));
        const words = shufflePick(data.words, Math.ceil(targetChars / 2.2));
        const picked = [];
        let totalLen = 0;
        for (const w of words) {
          const nextLen = totalLen + (picked.length > 0 ? 1 : 0) + w.length;
          if (nextLen > targetChars && picked.length >= 4) break;
          picked.push(w);
          totalLen = nextLen;
        }
        return picked.join(" ");
      }
      if (key === "quotes") {
        const picked = shufflePick(data.quotes, state.modeType === "length" ? Math.max(1, Math.round(state.lengthLimit / 35)) : Math.max(4, Math.ceil(state.timeLimit / 14)));
        return picked.join("");
      }
      if (key === "poems") {
        const picked = shufflePick(data.poems, state.modeType === "length" ? Math.max(2, Math.round(state.lengthLimit / 16)) : Math.max(6, Math.ceil(state.timeLimit / 10)));
        return picked.join("");
      }
    }
    return "";
  }

  function appendMoreText() {
    const sep = state.lang === "en" || state.corpusKey === "words" ? " " : "";
    const extra = generateText(state.lang === "en" ? 45 : 80);
    if (!extra) return;

    const toAdd = sep + extra;
    const startIdx = state.targetText.length;
    state.targetText += toAdd;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < toAdd.length; i++) {
      const ch = toAdd[i];
      const span = document.createElement("span");
      span.className = "ch" + (state.lang === "zh" && ch === " " ? " is-zh-space" : "");
      span.textContent = state.lang === "zh" && ch === " " ? "" : ch;
      frag.appendChild(span);
      state.charEls.push(span);
      state.charStates.push(0);
    }
    el.textFlow.appendChild(frag);

    if (state.cursor === startIdx) updateCursorVisual();
  }

  // =========================================================
  // Rendering Text & UI
  // =========================================================
  function renderTextStream(text) {
    el.textFlow.innerHTML = "";
    el.textFlow.style.transform = "translateY(0px)";
    el.textFlow.classList.toggle("is-zh", state.lang === "zh");
    el.textFlow.classList.toggle("is-code", state.lang === "en" && state.corpusKey === "code");

    state.targetText = text;
    state.charStates = new Array(text.length).fill(0);
    state.charEls = [];

    const frag = document.createDocumentFragment();
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      const span = document.createElement("span");
      span.className = "ch" + (state.lang === "zh" && ch === " " ? " is-zh-space" : "");
      span.textContent = state.lang === "zh" && ch === " " ? "" : ch;
      frag.appendChild(span);
      state.charEls.push(span);
    }
    el.textFlow.appendChild(frag);
    updateCursorVisual();
  }

  function updateCursorVisual() {
    const len = state.charEls.length;
    for (let i = 0; i < len; i++) {
      const sp = state.charEls[i];
      sp.classList.remove("is-cur", "is-cur-zh");
    }
    if (state.cursor < len) {
      const cur = state.charEls[state.cursor];
      cur.classList.add(state.lang === "zh" ? "is-cur-zh" : "is-cur");
      scrollToCursor(cur);
    }
  }

  function scrollToCursor(curEl) {
    const flowRect = el.textFlow.getBoundingClientRect();
    const curRect = curEl.getBoundingClientRect();
    const currentShift = parseFloat(el.textFlow.dataset.shift || "0") || 0;
    const relativeTop = curRect.top - flowRect.top;
    const lineHeight = parseFloat(window.getComputedStyle(el.textFlow).lineHeight) || 48;

    // Keep active line near the second visible line
    const targetShift = relativeTop > lineHeight * 1.45 ? -(relativeTop - lineHeight * 0.9) : 0;
    if (Math.abs(targetShift - currentShift) > 2) {
      el.textFlow.dataset.shift = String(targetShift);
      el.textFlow.style.transform = `translateY(${targetShift}px)`;
    }
  }

  function renderTopControls() {
    // Language buttons
    el.langGroup.querySelectorAll(".opt-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.lang === state.lang);
    });

    // Time / Length value buttons
    const values = state.modeType === "time" ? TIME_OPTIONS : LENGTH_OPTIONS[state.lang];
    const activeVal = state.modeType === "time" ? state.timeLimit : state.lengthLimit;
    el.modeValuesGroup.innerHTML = "";
    values.forEach((v) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "opt-btn" + (v === activeVal ? " is-active" : "");
      btn.dataset.val = String(v);
      btn.textContent = state.modeType === "time" ? `${v}S` : state.lang === "zh" ? `${v}字` : `${v}W`;
      btn.addEventListener("click", () => {
        if (state.modeType === "time") {
          state.timeLimit = v;
        } else {
          state.lengthLimit = v;
        }
        savePrefs();
        restart(true);
      });
      el.modeValuesGroup.appendChild(btn);
    });

    // Corpus cycle button
    const modes = CORPUS_MODES[state.lang];
    const curMode = modes.find((m) => m.key === state.corpusKey) || modes[0];
    state.corpusKey = curMode.key;
    el.corpusIndex.textContent = curMode.index;
    el.corpusLabel.textContent = curMode.label;

    // Labels & toggles
    const isZh = state.lang === "zh";
    el.speedLabel.textContent = isZh ? "CPM" : "WPM";
    el.timerLabel.textContent = state.modeType === "time" ? "TIME" : "PROGRESS";
    el.punctBtn.classList.toggle("is-hidden", !isZh);
    el.punctBtn.textContent = state.punctAuto ? "PUNCT: AUTO" : "PUNCT: EXACT";
    el.punctBtn.classList.toggle("is-on", state.punctAuto);

    el.soundBtn.textContent = state.soundOn ? "SFX: ON" : "SFX: OFF";
    el.soundBtn.classList.toggle("is-on", state.soundOn);

    el.strictBtn.textContent = state.modeType === "time" ? "MODE: TIME" : "MODE: LENGTH";
    el.strictBtn.classList.toggle("is-on", state.modeType === "length");

    // Corpus stats footer
    const enData = CORPUS.en || { words: [], quotes: [], code: [] };
    const zhData = CORPUS.zh || { words: [], quotes: [], poems: [] };
    if (isZh) {
      el.corpusStats.textContent = `ZH CORPUS: ${zhData.words.length} WORDS · ${zhData.quotes.length} QUOTES · ${zhData.poems.length} POEMS`;
    } else {
      el.corpusStats.textContent = `EN CORPUS: ${enData.words.length} WORDS · ${enData.quotes.length} QUOTES · ${enData.code.length} CODE`;
    }

    // Best badge
    const best = getBestScore();
    el.bestBadge.textContent = best ? `BEST ${best.speed}` : "BEST —";
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
  }

  function computeMetrics() {
    const nowElapsed = state.phase === "running"
      ? (performance.now() - state.startTime) / 1000
      : state.elapsedSec;
    const mins = Math.max(nowElapsed / 60, 1 / 600);

    let okCount = 0;
    let errCount = 0;
    for (let i = 0; i < state.cursor; i++) {
      if (state.charStates[i] === 1) okCount++;
      else if (state.charStates[i] === -1) errCount++;
    }

    const netSpeed = state.lang === "zh"
      ? Math.round(okCount / mins)
      : Math.round(okCount / 5 / mins);
    const rawSpeed = state.lang === "zh"
      ? Math.round(state.totalTyped / mins)
      : Math.round(state.totalTyped / 5 / mins);
    const acc = state.totalTyped > 0
      ? Math.max(0, Math.min(100, ((state.totalTyped - state.totalErrors) / state.totalTyped) * 100))
      : 100;

    return { nowElapsed, okCount, errCount, netSpeed, rawSpeed, acc };
  }

  function updateKPIs() {
    const { nowElapsed, netSpeed, acc } = computeMetrics();
    el.wpmValue.textContent = state.phase === "idle" ? "0" : String(netSpeed);
    el.accValue.textContent = `${acc.toFixed(1)}%`;
    el.streakBadge.textContent = `STREAK ${state.currentStreak}`;

    let pct = 0;
    if (state.modeType === "time") {
      const rem = Math.max(0, state.timeLimit - nowElapsed);
      el.timeValue.textContent = state.phase === "idle" ? formatTime(state.timeLimit) : formatTime(Math.ceil(rem));
      pct = Math.min(100, (nowElapsed / state.timeLimit) * 100);
    } else {
      const total = Math.max(1, state.targetText.length);
      pct = Math.min(100, (state.cursor / total) * 100);
      el.timeValue.textContent = `${state.cursor}/${total}`;
    }

    el.progressBadge.textContent = `${String(Math.round(pct)).padStart(2, "0")}%`;
    el.progressFill.style.width = `${pct.toFixed(2)}%`;
  }

  // =========================================================
  // Matching Logic (with smart Chinese punctuation tolerance)
  // =========================================================
  function isCharMatch(inputChar, targetChar) {
    if (inputChar === targetChar) return true;
    if (state.lang === "zh" && state.punctAuto) {
      if (PUNCT_MAP[inputChar] === targetChar) return true;
      for (const [ascii, openZh, closeZh] of QUOTE_OPEN_CLOSE_PAIRS) {
        if (inputChar === ascii && (targetChar === openZh || targetChar === closeZh)) {
          return true;
        }
      }
    }
    return false;
  }

  function startSession() {
    if (state.phase !== "idle") return;
    state.phase = "running";
    state.startTime = performance.now();
    state.lastSampleSecond = 0;
    el.statusDot.classList.add("is-running");
    el.statusText.textContent = state.lang === "zh" ? "RUNNING — 正在输入" : "RUNNING — IN PROGRESS";

    state.timerId = window.setInterval(() => {
      const elapsed = (performance.now() - state.startTime) / 1000;
      state.elapsedSec = elapsed;

      const secInt = Math.floor(elapsed);
      if (secInt > state.lastSampleSecond) {
        state.lastSampleSecond = secInt;
        const m = computeMetrics();
        state.speedSeries.push({ sec: secInt, wpm: m.netSpeed, raw: m.rawSpeed });
      }

      updateKPIs();

      if (state.modeType === "time" && elapsed >= state.timeLimit) {
        state.elapsedSec = state.timeLimit;
        finishSession();
      }
    }, 100);
  }

  function commitText(str) {
    if (!str || state.phase === "finished") return;

    if (state.phase === "idle") {
      startSession();
    }

    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (ch === "\n" || ch === "\r") continue;

      // Ensure infinite stream in time mode
      if (state.modeType === "time" && state.cursor >= state.targetText.length - 18) {
        appendMoreText();
      }

      if (state.cursor >= state.targetText.length) {
        break;
      }

      const targetChar = state.targetText[state.cursor];
      const sp = state.charEls[state.cursor];
      const matched = isCharMatch(ch, targetChar);

      state.totalTyped++;
      if (matched) {
        state.charStates[state.cursor] = 1;
        sp.classList.remove("is-err", "is-err-space");
        sp.classList.add("is-ok");
        state.currentStreak++;
        if (state.currentStreak > state.maxStreak) state.maxStreak = state.currentStreak;
        playKeySound(false);
        recordRhythmPulse(false);
      } else {
        state.charStates[state.cursor] = -1;
        state.totalErrors++;
        state.currentStreak = 0;
        sp.classList.remove("is-ok");
        sp.classList.add(targetChar === " " ? "is-err-space" : "is-err");
        playKeySound(true);
        recordRhythmPulse(true);
      }

      state.cursor++;
    }

    updateCursorVisual();
    updateKPIs();

    if (state.modeType === "length" && state.cursor >= state.targetText.length) {
      state.elapsedSec = (performance.now() - state.startTime) / 1000;
      finishSession();
    }
  }

  // =========================================================
  // Rhythm Sparkline Helpers
  // =========================================================
  function buildRhythmBars() {
    if (!el.rhythmBars) return;
    el.rhythmBars.innerHTML = "";
    for (let i = 0; i < 32; i++) {
      const b = document.createElement("div");
      b.className = "rhythm-bar";
      el.rhythmBars.appendChild(b);
    }
  }

  function resetRhythm() {
    state.rhythmSlots.fill(0);
    state.rhythmPeak = 0;
    state.lastKeystrokeAt = 0;
    renderRhythm();
  }

  function recordRhythmPulse(isError) {
    const now = performance.now();
    const delta = state.lastKeystrokeAt > 0 ? Math.max(40, now - state.lastKeystrokeAt) : 260;
    state.lastKeystrokeAt = now;
    // Map inter-key latency to 0..100 bar height
    const speedNorm = Math.max(12, Math.min(100, Math.round(14000 / delta)));
    state.rhythmSlots.shift();
    state.rhythmSlots.push(isError ? -speedNorm : speedNorm);
    renderRhythm();
  }

  function renderRhythm() {
    if (!el.rhythmBars) return;
    const bars = el.rhythmBars.children;
    const m = state.phase === "running" ? computeMetrics() : { netSpeed: 0 };
    if (m.netSpeed > state.rhythmPeak) state.rhythmPeak = m.netSpeed;
    if (el.rhythmPeak) {
      const unit = state.lang === "zh" ? "CPM" : "WPM";
      el.rhythmPeak.textContent = state.phase === "idle" ? "PEAK 0" : `PEAK ${state.rhythmPeak} ${unit}`;
    }
    for (let i = 0; i < bars.length; i++) {
      const v = state.rhythmSlots[i] || 0;
      const absV = Math.abs(v);
      const px = absV === 0 ? 3 : Math.max(4, Math.round((absV / 100) * 26));
      const bar = bars[i];
      bar.style.height = `${px}px`;
      bar.classList.toggle("is-live", v > 0);
      bar.classList.toggle("is-peak", v < 0);
    }
  }

  function handleBackspace() {
    if (state.phase !== "running" || state.cursor <= 0) return;
    state.cursor--;
    const sp = state.charEls[state.cursor];
    state.charStates[state.cursor] = 0;
    sp.classList.remove("is-ok", "is-err", "is-err-space");
    updateCursorVisual();
    updateKPIs();
  }

  // =========================================================
  // Session Lifecycle
  // =========================================================
  function stopTimers() {
    if (state.timerId) {
      clearInterval(state.timerId);
      state.timerId = null;
    }
  }

  function focusInput() {
    el.hiddenInput.focus({ preventScroll: true });
    state.focused = true;
    el.focusOverlay.classList.add("is-hidden");
  }

  function restart(regenerate = true) {
    stopTimers();
    state.phase = "idle";
    state.cursor = 0;
    state.startTime = 0;
    state.elapsedSec = 0;
    state.lastSampleSecond = 0;
    state.speedSeries = [];
    state.totalTyped = 0;
    state.totalErrors = 0;
    state.currentStreak = 0;
    state.maxStreak = 0;
    state.isComposing = false;

    el.hiddenInput.value = "";
    el.imeBar.classList.add("is-hidden");
    el.imeText.textContent = "";
    el.statusDot.classList.remove("is-running");
    el.statusText.textContent = state.lang === "zh" ? "READY — 开始输入（支持拼音）" : "READY — START TYPING";
    el.textFlow.dataset.shift = "0";

    el.resultView.classList.add("is-hidden");
    el.typingView.classList.remove("is-hidden");

    renderTopControls();
    const nextText = regenerate ? generateText() : state.targetText;
    renderTextStream(nextText);
    resetRhythm();
    updateKPIs();
    focusInput();
  }

  function calcConsistency(series) {
    if (!series || series.length < 2) return null;
    const vals = series.map((d) => d.wpm).filter((v) => v > 0);
    if (vals.length < 2) return null;
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    if (mean === 0) return null;
    const variance = vals.reduce((acc, v) => acc + Math.pow(v - mean, 2), 0) / vals.length;
    const cv = Math.sqrt(variance) / mean;
    return Math.max(0, Math.min(100, Math.round((1 - cv) * 100)));
  }

  function finishSession() {
    stopTimers();
    state.phase = "finished";
    el.imeBar.classList.add("is-hidden");
    el.statusDot.classList.remove("is-running");

    const { okCount, errCount, netSpeed, rawSpeed, acc } = computeMetrics();
    if (state.speedSeries.length === 0) {
      state.speedSeries.push({ sec: Math.max(1, Math.round(state.elapsedSec)), wpm: netSpeed, raw: rawSpeed });
    } else if (state.speedSeries[state.speedSeries.length - 1].sec < Math.round(state.elapsedSec)) {
      state.speedSeries.push({ sec: Math.round(state.elapsedSec), wpm: netSpeed, raw: rawSpeed });
    }

    const consistency = calcConsistency(state.speedSeries);
    const isNewBest = updateBestScore(netSpeed, Number(acc.toFixed(1)));

    const unit = state.lang === "zh" ? "CPM" : "WPM";
    const modeLabel = state.modeType === "time"
      ? `${state.timeLimit}S`
      : state.lang === "zh" ? `${state.lengthLimit}字` : `${state.lengthLimit}W`;

    pushHistory({
      ts: Date.now(),
      lang: state.lang.toUpperCase(),
      corpus: state.corpusKey.toUpperCase(),
      mode: modeLabel,
      speed: netSpeed,
      unit,
      acc: Number(acc.toFixed(1)),
      streak: state.maxStreak
    });

    // Render result ticket
    el.resultTag.textContent = `SESSION REPORT / ${state.lang.toUpperCase()} · ${state.corpusKey.toUpperCase()} · ${modeLabel}${isNewBest ? " · NEW BEST" : ""}`;
    el.resultHeadline.textContent = isNewBest ? "NEW RECORD" : "TEST COMPLETE";
    el.resSpeedLabel.textContent = `NET ${unit}`;
    el.resWpm.textContent = String(netSpeed);
    el.resAcc.textContent = `${acc.toFixed(1)}%`;
    el.resRawLabel.textContent = `RAW ${unit}`;
    el.resRaw.textContent = String(rawSpeed);
    el.resChars.textContent = `${okCount} / ${errCount}`;
    el.resStreak.textContent = String(state.maxStreak);
    el.resConsistency.textContent = consistency === null ? "—" : `${consistency}%`;
    el.chartTitle.textContent = `SPEED TIMELINE (${unit} / SEC)`;

    renderChart(state.speedSeries, unit);
    renderHistory();

    el.bestBadge.textContent = `BEST ${getBestScore()?.speed ?? netSpeed}`;
    el.typingView.classList.add("is-hidden");
    el.resultView.classList.remove("is-hidden");
  }

  function renderChart(series, unit) {
    const w = 960;
    const h = 156;
    const padL = 42;
    const padR = 18;
    const padT = 16;
    const padB = 26;
    const iw = w - padL - padR;
    const ih = h - padT - padB;

    const maxVal = Math.max(20, ...series.map((d) => Math.max(d.wpm, d.raw)));
    const yMax = Math.ceil(maxVal / 10) * 10;
    const peak = Math.max(...series.map((d) => d.wpm));
    el.chartMeta.textContent = `PEAK ${peak} ${unit}`;

    const xOf = (idx) => (series.length <= 1 ? padL + iw / 2 : padL + (idx / (series.length - 1)) * iw);
    const yOf = (val) => padT + ih - (val / yMax) * ih;

    let gridSvg = "";
    for (let i = 0; i <= 4; i++) {
      const y = padT + (i / 4) * ih;
      const v = Math.round(yMax * (1 - i / 4));
      gridSvg += `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#d7d5ce" stroke-width="1" />`;
      gridSvg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" fill="#9e9c95" font-family="IBM Plex Mono, monospace" font-size="10">${v}</text>`;
    }

    const rawPts = series.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d.raw).toFixed(1)}`).join(" ");
    const netPts = series.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d.wpm).toFixed(1)}`).join(" ");

    let peakIdx = 0;
    series.forEach((d, i) => {
      if (d.wpm >= series[peakIdx].wpm) peakIdx = i;
    });

    const xLabels = series.length <= 8
      ? series.map((d, i) => `<text x="${xOf(i)}" y="${h - 6}" text-anchor="middle" fill="#9e9c95" font-family="IBM Plex Mono, monospace" font-size="10">${d.sec}s</text>`).join("")
      : [0, Math.floor((series.length - 1) / 2), series.length - 1]
          .map((i) => `<text x="${xOf(i)}" y="${h - 6}" text-anchor="middle" fill="#9e9c95" font-family="IBM Plex Mono, monospace" font-size="10">${series[i].sec}s</text>`)
          .join("");

    el.chartWrap.innerHTML = `
      <svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Speed chart">
        ${gridSvg}
        <polyline fill="none" stroke="#b9b7b0" stroke-width="1.2" stroke-dasharray="3,3" points="${rawPts}" />
        <polyline fill="none" stroke="#111111" stroke-width="2" points="${netPts}" />
        <circle cx="${xOf(peakIdx)}" cy="${yOf(series[peakIdx].wpm)}" r="4" fill="#e63926" />
        ${xLabels}
      </svg>
    `;
  }

  function renderHistory() {
    const list = loadJSON(STORAGE_HISTORY, []);
    if (list.length === 0) {
      el.historyTable.innerHTML = `<div class="history-empty">NO SESSIONS RECORDED YET.</div>`;
      return;
    }

    const head = `
      <div class="history-row is-head">
        <span>DATE</span>
        <span>LANG</span>
        <span>CORPUS</span>
        <span>MODE</span>
        <span>SPEED</span>
        <span>ACC</span>
      </div>
    `;

    const rows = list.slice(0, 6).map((r) => {
      const dt = new Date(r.ts);
      const stamp = `${String(dt.getMonth() + 1).padStart(2, "0")}/${String(dt.getDate()).padStart(2, "0")} ${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
      return `
        <div class="history-row">
          <span>${stamp}</span>
          <span>${r.lang}</span>
          <span>${r.corpus}</span>
          <span>${r.mode}</span>
          <span>${r.speed} ${r.unit}</span>
          <span>${Number(r.acc).toFixed(1)}%</span>
        </div>
      `;
    }).join("");

    el.historyTable.innerHTML = head + rows;
  }

  // =========================================================
  // Event Binding
  // =========================================================
  function switchLang(nextLang) {
    if (state.lang === nextLang) return;
    state.lang = nextLang;
    const validModes = CORPUS_MODES[state.lang].map((m) => m.key);
    if (!validModes.includes(state.corpusKey)) state.corpusKey = validModes[0];
    state.lengthLimit = LENGTH_OPTIONS[state.lang][1];
    savePrefs();
    restart(true);
  }

  function cycleCorpus() {
    const modes = CORPUS_MODES[state.lang];
    const idx = modes.findIndex((m) => m.key === state.corpusKey);
    const next = modes[(idx + 1) % modes.length];
    state.corpusKey = next.key;
    savePrefs();
    restart(true);
  }

  function bindEvents() {
    // Language buttons
    el.langGroup.querySelectorAll(".opt-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchLang(btn.dataset.lang));
    });

    el.corpusBtn.addEventListener("click", cycleCorpus);
    el.brandBtn.addEventListener("click", () => restart(true));
    el.restartBtn.addEventListener("click", () => restart(true));
    el.nextTestBtn.addEventListener("click", () => restart(true));
    el.retryTestBtn.addEventListener("click", () => restart(false));

    el.copyResultBtn.addEventListener("click", () => {
      const unit = state.lang === "zh" ? "CPM" : "WPM";
      const text = `TYPO/01 — ${state.lang.toUpperCase()} · ${state.corpusKey.toUpperCase()} | ${el.resWpm.textContent} ${unit} | ACC ${el.resAcc.textContent} | STREAK ${el.resStreak.textContent}`;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          el.copyResultBtn.textContent = "COPIED";
          setTimeout(() => (el.copyResultBtn.textContent = "COPY"), 1400);
        }).catch(() => {});
      }
    });

    el.punctBtn.addEventListener("click", () => {
      state.punctAuto = !state.punctAuto;
      savePrefs();
      renderTopControls();
      focusInput();
    });

    el.soundBtn.addEventListener("click", () => {
      state.soundOn = !state.soundOn;
      if (state.soundOn) ensureAudio();
      savePrefs();
      renderTopControls();
      focusInput();
    });

    el.strictBtn.addEventListener("click", () => {
      state.modeType = state.modeType === "time" ? "length" : "time";
      savePrefs();
      restart(true);
    });

    el.clearHistoryBtn.addEventListener("click", () => {
      localStorage.removeItem(STORAGE_HISTORY);
      renderHistory();
    });

    // Typing box click -> focus
    el.typingBox.addEventListener("click", () => {
      if (state.phase !== "finished") focusInput();
    });

    // IME composition handling
    el.hiddenInput.addEventListener("compositionstart", () => {
      state.isComposing = true;
      el.imeBar.classList.remove("is-hidden");
      el.imeText.textContent = "";
    });

    el.hiddenInput.addEventListener("compositionupdate", (e) => {
      el.imeText.textContent = e.data || "";
    });

    el.hiddenInput.addEventListener("compositionend", (e) => {
      state.isComposing = false;
      el.imeBar.classList.add("is-hidden");
      el.imeText.textContent = "";
      const committed = e.data || el.hiddenInput.value;
      el.hiddenInput.value = "";
      if (committed) commitText(committed);
    });

    el.hiddenInput.addEventListener("input", () => {
      if (state.isComposing) return;
      const val = el.hiddenInput.value;
      if (val) {
        el.hiddenInput.value = "";
        commitText(val);
      }
    });

    el.hiddenInput.addEventListener("keydown", (e) => {
      if (state.isComposing || e.isComposing) return;

      if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      }
    });

    el.hiddenInput.addEventListener("blur", () => {
      state.focused = false;
      if (state.phase !== "finished") {
        el.focusOverlay.classList.remove("is-hidden");
      }
    });

    el.hiddenInput.addEventListener("focus", () => {
      state.focused = true;
      el.focusOverlay.classList.add("is-hidden");
    });

    // Global keyboard shortcuts
    window.addEventListener("keydown", (e) => {
      if (e.key === "Tab") {
        e.preventDefault();
        restart(true);
        return;
      }

      if (e.key === "Escape") {
        if (state.phase !== "finished") focusInput();
        return;
      }

      if (e.altKey && e.key.toLowerCase() === "l") {
        e.preventDefault();
        switchLang(state.lang === "en" ? "zh" : "en");
        return;
      }

      if (e.altKey && e.key.toLowerCase() === "m") {
        e.preventDefault();
        cycleCorpus();
        return;
      }

      // Auto-focus hidden input when typing directly on the page
      if (
        state.phase !== "finished" &&
        document.activeElement !== el.hiddenInput &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        e.key.length === 1
      ) {
        focusInput();
      }
    });

    window.addEventListener("resize", () => {
      if (state.phase !== "finished" && state.cursor < state.charEls.length) {
        scrollToCursor(state.charEls[state.cursor]);
      }
    });
  }

  // =========================================================
  // Boot
  // =========================================================
  function init() {
    if (CORPUS.en && Array.isArray(CORPUS.en.words)) {
      CORPUS.en.words = [...new Set(CORPUS.en.words)];
    }
    if (CORPUS.zh && Array.isArray(CORPUS.zh.words)) {
      CORPUS.zh.words = [...new Set(CORPUS.zh.words)];
    }
    buildRhythmBars();
    loadPrefs();
    bindEvents();
    restart(true);
  }

  init();
})();
