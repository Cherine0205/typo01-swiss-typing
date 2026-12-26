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
  const STORAGE_PREFS = "typo01_prefs_v4";

  function detectSystemLang() {
    try {
      const list = Array.isArray(navigator.languages) && navigator.languages.length > 0
        ? navigator.languages
        : [navigator.language || navigator.userLanguage || "zh"];
      const primary = String(list[0] || "").trim().toLowerCase();
      return primary.startsWith("zh") ? "zh" : "en";
    } catch {
      return "zh";
    }
  }

  function resolveLang(pref) {
    if (pref === "zh" || pref === "en") return pref;
    return detectSystemLang();
  }

  const CORPUS_MODES = {
    zh: [
      { key: "words", index: "01", label: "词语", desc: "高频词语与成语 · 词间按空格" },
      { key: "quotes", index: "02", label: "段落", desc: "精选散文与设计名言 · 自然标点" },
      { key: "poems", index: "03", label: "诗词", desc: "经典古诗词名句 · 节奏练习" }
    ],
    en: [
      { key: "words", index: "01", label: "WORDS", desc: "High-frequency vocabulary · space separated" },
      { key: "quotes", index: "02", label: "QUOTES", desc: "Design & classic prose quotes" },
      { key: "code", index: "03", label: "CODE", desc: "JS / Python / CSS / TS / Rust snippets" }
    ]
  };

  const I18N = {
    zh: {
      pageTitle: "在线打字测试与键盘测试 - 新键盘试手 · 键位检测 · 中英文拼音测速 | TYPO/01",
      langAuto: "自动",
      langAutoTitle: (sysLang) => `跟随系统语言（当前识别为${sysLang === "zh" ? "中文" : "英文"}）`,
      brandSpec: "瑞士网格 · 12栏",
      kickerMode: "时长",
      kickerModeLen: "长度",
      kickerLang: "语言",
      kickerCorpus: "类型",
      hintLead: "⇄ 切换类型",
      restartBtn: "重新开始 ↵",
      speedLabel: "字/分",
      unit: "字/分",
      accLabel: "正确率",
      timerLabelTime: "时间",
      timerLabelLen: "进度",
      bestPrefix: "最佳",
      streakPrefix: "连击",
      readyWords: "准备就绪 — 开始输入（词语间按空格）",
      readyOther: "准备就绪 — 开始输入（支持拼音）",
      running: "输入中 — 保持节奏",
      punctAuto: "标点：自动",
      punctExact: "标点：严格",
      kbOn: "键盘：开",
      kbOff: "键盘：关",
      kbHint: "新键盘试手 · 实时物理键位反馈",
      kbTraceOn: "键位检测：开",
      kbTraceOff: "键位检测：关",
      kbTraceReset: "重置",
      kbCheckStat: (tested, total, nkro) => `已测 ${tested}/${total} · 峰值无冲 ${nkro}`,
      kbKeyPrefix: "键位",
      soundOn: "音效：开",
      soundOff: "音效：关",
      modeTime: "模式：计时",
      modeLen: "模式：定长",
      imeTag: "拼音",
      focusMsg: "点击此处或按任意键继续输入",
      rhythmLabel: "实时节奏",
      peakPrefix: "峰值",
      reportPrefix: "成绩单",
      langName: "中文",
      newBestTag: " · 新纪录",
      headlineBest: "刷新纪录",
      headlineDone: "测试完成",
      nextTest: "下一轮 [TAB]",
      retrySame: "重测本篇",
      copy: "复制成绩",
      copied: "已复制",
      resSpeedLabel: "净速度 (字/分)",
      resAccLabel: "正确率",
      resRawLabel: "总速度 (字/分)",
      resCharsLabel: "字符 (对 / 错)",
      resStreakLabel: "最高连击",
      resConsistencyLabel: "稳定性",
      chartTitle: "速度曲线 (字/分 · 秒)",
      historyTitle: "最近记录",
      clearHistory: "清空记录",
      historyEmpty: "暂无历史记录。",
      historyHead: ["日期", "语言", "词库", "模式", "速度", "正确率"],
      shortcuts: [
        ["TAB", "重新开始"],
        ["ESC", "聚焦输入"],
        ["ALT+L", "切换中英"],
        ["ALT+M", "切换词库"]
      ],
      gridMeta: "12栏网格 / 1.0",
      timeSuffix: "秒",
      lenSuffix: "字",
      corpusSummary: (d) => `中文词库：${d.words.length} 词 · ${d.quotes.length} 段 · ${d.poems.length} 诗`,
      copyLine: (corpusLabel, speed, acc, streak) =>
        `TYPO/01 — 中文 · ${corpusLabel} | ${speed} 字/分 | 正确率 ${acc} | 最高连击 ${streak}`
    },
    en: {
      pageTitle: "TYPO/01 — Swiss Typing Test & Keyboard Check | WPM & Keymap",
      langAuto: "AUTO",
      langAutoTitle: (sysLang) => `Follow system language (detected: ${sysLang === "zh" ? "Chinese" : "English"})`,
      brandSpec: "SWISS · GRID 12",
      kickerMode: "TIME",
      kickerModeLen: "LEN",
      kickerLang: "LANG",
      kickerCorpus: "TYPE",
      hintLead: "⇄ SWITCH TYPE",
      restartBtn: "RESTART ↵",
      speedLabel: "WPM",
      unit: "WPM",
      accLabel: "ACC",
      timerLabelTime: "TIME",
      timerLabelLen: "PROGRESS",
      bestPrefix: "BEST",
      streakPrefix: "STREAK",
      readyWords: "READY — START TYPING",
      readyOther: "READY — START TYPING",
      running: "RUNNING — IN PROGRESS",
      punctAuto: "PUNCT: AUTO",
      punctExact: "PUNCT: EXACT",
      kbOn: "KB: ON",
      kbOff: "KB: OFF",
      kbHint: "SWITCH TEST · LIVE PHYSICAL KEYMAP",
      kbTraceOn: "KEY CHECK: ON",
      kbTraceOff: "KEY CHECK: OFF",
      kbTraceReset: "RESET",
      kbCheckStat: (tested, total, nkro) => `TESTED ${tested}/${total} · MAX NKRO ${nkro}`,
      kbKeyPrefix: "KEY",
      soundOn: "SFX: ON",
      soundOff: "SFX: OFF",
      modeTime: "MODE: TIME",
      modeLen: "MODE: LENGTH",
      imeTag: "IME",
      focusMsg: "CLICK OR PRESS ANY KEY TO RESUME",
      rhythmLabel: "LIVE RHYTHM",
      peakPrefix: "PEAK",
      reportPrefix: "SESSION REPORT",
      langName: "EN",
      newBestTag: " · NEW BEST",
      headlineBest: "NEW RECORD",
      headlineDone: "TEST COMPLETE",
      nextTest: "NEXT TEST [TAB]",
      retrySame: "RETRY SAME",
      copy: "COPY",
      copied: "COPIED",
      resSpeedLabel: "NET WPM",
      resAccLabel: "ACCURACY",
      resRawLabel: "RAW SPEED",
      resCharsLabel: "CHARS (OK / ERR)",
      resStreakLabel: "MAX STREAK",
      resConsistencyLabel: "CONSISTENCY",
      chartTitle: "SPEED TIMELINE (WPM / SEC)",
      historyTitle: "RECENT SESSIONS",
      clearHistory: "CLEAR",
      historyEmpty: "NO SESSIONS RECORDED YET.",
      historyHead: ["DATE", "LANG", "CORPUS", "MODE", "SPEED", "ACC"],
      shortcuts: [
        ["TAB", "RESTART"],
        ["ESC", "FOCUS"],
        ["ALT+L", "EN·ZH"],
        ["ALT+M", "CORPUS"]
      ],
      gridMeta: "GRID 12-COL / 1.0",
      timeSuffix: "S",
      lenSuffix: "W",
      corpusSummary: (d) => `EN CORPUS: ${d.words.length} WORDS · ${d.quotes.length} QUOTES · ${d.code.length} CODE`,
      copyLine: (corpusLabel, speed, acc, streak) =>
        `TYPO/01 — EN · ${corpusLabel} | ${speed} WPM | ACC ${acc} | STREAK ${streak}`
    }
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
  // State (Default: Auto-detect from system/browser language)
  // =========================================================
  const initialLang = resolveLang("auto");
  const state = {
    langPref: "auto", // "auto" | "zh" | "en"
    lang: initialLang,
    corpusKey: "words",
    modeType: "time", // "time" | "length"
    timeLimit: 30,
    lengthLimit: initialLang === "zh" ? 60 : 50,
    punctAuto: true,
    kbVisible: true,
    kbTraceMode: false,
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
    brandSpec: $("brandSpec"),
    kickerMode: $("kickerMode"),
    kickerLang: $("kickerLang"),
    kickerCorpus: $("kickerCorpus"),
    modeValuesGroup: $("modeValuesGroup"),
    langGroup: $("langGroup"),
    corpusGroup: $("corpusGroup"),
    restartBtn: $("restartBtn"),

    speedLabel: $("speedLabel"),
    bestBadge: $("bestBadge"),
    wpmValue: $("wpmValue"),
    accLabel: $("accLabel"),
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
    kbToggleBtn: $("kbToggleBtn"),
    kbSection: $("kbSection"),
    kbLastKey: $("kbLastKey"),
    kbCheckStat: $("kbCheckStat"),
    kbTraceBtn: $("kbTraceBtn"),
    kbTraceResetBtn: $("kbTraceResetBtn"),
    kbHint: $("kbHint"),
    evo80Plate: $("evo80Plate"),
    soundBtn: $("soundBtn"),
    strictBtn: $("strictBtn"),

    typingBox: $("typingBox"),
    hiddenInput: $("hiddenInput"),
    textViewport: $("textViewport"),
    textFlow: $("textFlow"),
    imeBar: $("imeBar"),
    imeTag: $("imeTag"),
    imeText: $("imeText"),
    focusOverlay: $("focusOverlay"),
    focusMsg: $("focusMsg"),
    hintLead: $("hintLead"),
    hintPills: $("hintPills"),
    hintDesc: $("hintDesc"),
    rhythmLabel: $("rhythmLabel"),
    rhythmPeak: $("rhythmPeak"),
    rhythmBars: $("rhythmBars"),
    progressFill: $("progressFill"),

    resultTag: $("resultTag"),
    resultHeadline: $("resultHeadline"),
    nextTestBtn: $("nextTestBtn"),
    retryTestBtn: $("retryTestBtn"),
    copyResultBtn: $("copyResultBtn"),
    resSpeedLabel: $("resSpeedLabel"),
    resAccLabel: $("resAccLabel"),
    resWpm: $("resWpm"),
    resAcc: $("resAcc"),
    resRawLabel: $("resRawLabel"),
    resRaw: $("resRaw"),
    resCharsLabel: $("resCharsLabel"),
    resChars: $("resChars"),
    resStreakLabel: $("resStreakLabel"),
    resStreak: $("resStreak"),
    resConsistencyLabel: $("resConsistencyLabel"),
    resConsistency: $("resConsistency"),
    chartTitle: $("chartTitle"),
    chartMeta: $("chartMeta"),
    chartWrap: $("chartWrap"),
    historyTitle: $("historyTitle"),
    historyTable: $("historyTable"),
    clearHistoryBtn: $("clearHistoryBtn"),
    footShortcuts: $("footShortcuts"),
    corpusStats: $("corpusStats"),
    gridMeta: $("gridMeta")
  };

  function t() {
    return I18N[state.lang] || I18N.zh;
  }

  function currentCorpusLabel() {
    const modes = CORPUS_MODES[state.lang];
    const found = modes.find((m) => m.key === state.corpusKey) || modes[0];
    return found.label;
  }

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
      langPref: state.langPref,
      lang: state.lang,
      corpusKey: state.corpusKey,
      modeType: state.modeType,
      timeLimit: state.timeLimit,
      lengthLimit: state.lengthLimit,
      punctAuto: state.punctAuto,
      kbVisible: state.kbVisible,
      soundOn: state.soundOn
    });
  }

  function loadPrefs() {
    const p = loadJSON(STORAGE_PREFS, null);
    if (!p) {
      state.langPref = "auto";
      state.lang = resolveLang("auto");
      state.lengthLimit = LENGTH_OPTIONS[state.lang][1];
      return;
    }
    if (p.langPref === "auto" || p.langPref === "zh" || p.langPref === "en") {
      state.langPref = p.langPref;
    } else if (p.lang === "zh" || p.lang === "en") {
      state.langPref = p.lang;
    } else {
      state.langPref = "auto";
    }
    state.lang = resolveLang(state.langPref);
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
    if (typeof p.kbVisible === "boolean") state.kbVisible = p.kbVisible;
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
    const tr = t();
    const isZh = state.lang === "zh";

    el.brandSpec.textContent = tr.brandSpec;
    el.kickerMode.textContent = state.modeType === "time" ? tr.kickerMode : tr.kickerModeLen;
    el.kickerLang.textContent = tr.kickerLang;
    el.kickerCorpus.textContent = tr.kickerCorpus;
    el.hintLead.textContent = tr.hintLead;
    el.restartBtn.textContent = tr.restartBtn;

    // Sync document language and tab title with resolved language
    document.documentElement.lang = isZh ? "zh-CN" : "en";
    document.title = tr.pageTitle;

    // Language preference buttons: AUTO / 中 / EN
    const sysLang = detectSystemLang();
    el.langGroup.querySelectorAll(".opt-btn").forEach((btn) => {
      const pref = btn.dataset.langPref;
      btn.classList.toggle("is-active", pref === state.langPref);
      if (pref === "auto") {
        btn.textContent = tr.langAuto;
        btn.title = tr.langAutoTitle(sysLang);
      }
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
      btn.textContent = state.modeType === "time" ? `${v}${tr.timeSuffix}` : `${v}${tr.lenSuffix}`;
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

    // Corpus flat tab buttons in topbar + contextual hint pills above stage
    const modes = CORPUS_MODES[state.lang];
    const curMode = modes.find((m) => m.key === state.corpusKey) || modes[0];
    state.corpusKey = curMode.key;

    el.corpusGroup.innerHTML = "";
    el.hintPills.innerHTML = "";
    modes.forEach((m) => {
      // Topbar tab
      const topBtn = document.createElement("button");
      topBtn.type = "button";
      topBtn.className = "opt-btn" + (m.key === state.corpusKey ? " is-active" : "");
      topBtn.dataset.corpus = m.key;
      topBtn.textContent = m.label;
      topBtn.addEventListener("click", () => selectCorpus(m.key));
      el.corpusGroup.appendChild(topBtn);

      // Stage hint pill
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = "hint-pill" + (m.key === state.corpusKey ? " is-active" : "");
      pill.innerHTML = `<span class="pill-num">${m.index}</span><span>${m.label}</span>`;
      pill.addEventListener("click", () => selectCorpus(m.key));
      el.hintPills.appendChild(pill);
    });
    el.hintDesc.textContent = curMode.desc;

    // Labels & toggles
    el.speedLabel.textContent = tr.speedLabel;
    el.accLabel.textContent = tr.accLabel;
    el.timerLabel.textContent = state.modeType === "time" ? tr.timerLabelTime : tr.timerLabelLen;
    el.imeTag.textContent = tr.imeTag;
    el.focusMsg.textContent = tr.focusMsg;
    el.rhythmLabel.textContent = tr.rhythmLabel;

    el.punctBtn.classList.toggle("is-hidden", !isZh);
    el.punctBtn.textContent = state.punctAuto ? tr.punctAuto : tr.punctExact;
    el.punctBtn.classList.toggle("is-on", state.punctAuto);

    el.kbToggleBtn.textContent = state.kbVisible ? tr.kbOn : tr.kbOff;
    el.kbToggleBtn.classList.toggle("is-on", state.kbVisible);
    el.kbSection.classList.toggle("is-hidden", !state.kbVisible);
    el.kbHint.textContent = tr.kbHint;
    if (el.kbTraceBtn) {
      el.kbTraceBtn.textContent = state.kbTraceMode ? tr.kbTraceOn : tr.kbTraceOff;
      el.kbTraceBtn.classList.toggle("is-on", state.kbTraceMode);
    }
    if (el.kbTraceResetBtn) {
      el.kbTraceResetBtn.textContent = tr.kbTraceReset;
      el.kbTraceResetBtn.classList.toggle("is-hidden", !state.kbTraceMode);
    }
    if (el.kbCheckStat) {
      el.kbCheckStat.classList.toggle("is-hidden", !state.kbTraceMode);
      updateKbCheckStat();
    }

    el.soundBtn.textContent = state.soundOn ? tr.soundOn : tr.soundOff;
    el.soundBtn.classList.toggle("is-on", state.soundOn);

    el.strictBtn.textContent = state.modeType === "time" ? tr.modeTime : tr.modeLen;
    el.strictBtn.classList.toggle("is-on", state.modeType === "length");

    // Static result labels
    el.nextTestBtn.textContent = tr.nextTest;
    el.retryTestBtn.textContent = tr.retrySame;
    el.copyResultBtn.textContent = tr.copy;
    el.resSpeedLabel.textContent = tr.resSpeedLabel;
    el.resAccLabel.textContent = tr.resAccLabel;
    el.resRawLabel.textContent = tr.resRawLabel;
    el.resCharsLabel.textContent = tr.resCharsLabel;
    el.resStreakLabel.textContent = tr.resStreakLabel;
    el.resConsistencyLabel.textContent = tr.resConsistencyLabel;
    el.historyTitle.textContent = tr.historyTitle;
    el.clearHistoryBtn.textContent = tr.clearHistory;
    el.gridMeta.textContent = tr.gridMeta;

    // Footer shortcuts
    el.footShortcuts.innerHTML = tr.shortcuts
      .map(([k, label]) => `<span><kbd>${k}</kbd> — ${label}</span>`)
      .join('<span class="foot-sep">/</span>');

    // Corpus stats footer
    const curData = CORPUS[state.lang] || { words: [], quotes: [], code: [], poems: [] };
    el.corpusStats.textContent = tr.corpusSummary(curData);

    // Best badge
    const best = getBestScore();
    el.bestBadge.textContent = best ? `${tr.bestPrefix} ${best.speed}` : `${tr.bestPrefix} —`;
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
    const tr = t();
    const { nowElapsed, netSpeed, acc } = computeMetrics();
    el.wpmValue.textContent = state.phase === "idle" ? "0" : String(netSpeed);
    el.accValue.textContent = `${acc.toFixed(1)}%`;
    el.streakBadge.textContent = `${tr.streakPrefix} ${state.currentStreak}`;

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
    el.statusText.textContent = t().running;
    if (kbLightbarEl) kbLightbarEl.classList.add("is-active");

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
        flashKeyboardError();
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
      const tr = t();
      el.rhythmPeak.textContent = state.phase === "idle"
        ? `${tr.peakPrefix} 0`
        : `${tr.peakPrefix} ${state.rhythmPeak} ${tr.unit}`;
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
    el.statusText.textContent = state.corpusKey === "words" ? t().readyWords : t().readyOther;
    if (kbLightbarEl) kbLightbarEl.classList.remove("is-active");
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
    if (kbLightbarEl) kbLightbarEl.classList.remove("is-active");

    const { okCount, errCount, netSpeed, rawSpeed, acc } = computeMetrics();
    if (state.speedSeries.length === 0) {
      state.speedSeries.push({ sec: Math.max(1, Math.round(state.elapsedSec)), wpm: netSpeed, raw: rawSpeed });
    } else if (state.speedSeries[state.speedSeries.length - 1].sec < Math.round(state.elapsedSec)) {
      state.speedSeries.push({ sec: Math.round(state.elapsedSec), wpm: netSpeed, raw: rawSpeed });
    }

    const consistency = calcConsistency(state.speedSeries);
    const isNewBest = updateBestScore(netSpeed, Number(acc.toFixed(1)));

    const tr = t();
    const unit = tr.unit;
    const modeLabel = state.modeType === "time"
      ? `${state.timeLimit}${tr.timeSuffix}`
      : `${state.lengthLimit}${tr.lenSuffix}`;
    const cLabel = currentCorpusLabel();

    pushHistory({
      ts: Date.now(),
      lang: state.lang.toUpperCase(),
      corpus: state.corpusKey.toUpperCase(),
      mode: modeLabel,
      speed: netSpeed,
      unit: state.lang === "zh" ? "CPM" : "WPM",
      acc: Number(acc.toFixed(1)),
      streak: state.maxStreak
    });

    // Render result ticket
    el.resultTag.textContent = `${tr.reportPrefix} / ${tr.langName} · ${cLabel} · ${modeLabel}${isNewBest ? tr.newBestTag : ""}`;
    el.resultHeadline.textContent = isNewBest ? tr.headlineBest : tr.headlineDone;
    el.resSpeedLabel.textContent = tr.resSpeedLabel;
    el.resWpm.textContent = String(netSpeed);
    el.resAcc.textContent = `${acc.toFixed(1)}%`;
    el.resRawLabel.textContent = tr.resRawLabel;
    el.resRaw.textContent = String(rawSpeed);
    el.resChars.textContent = `${okCount} / ${errCount}`;
    el.resStreak.textContent = String(state.maxStreak);
    el.resConsistency.textContent = consistency === null ? "—" : `${consistency}%`;
    el.chartTitle.textContent = tr.chartTitle;

    renderChart(state.speedSeries, unit);
    renderHistory();

    el.bestBadge.textContent = `${tr.bestPrefix} ${getBestScore()?.speed ?? netSpeed}`;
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
    el.chartMeta.textContent = `${t().peakPrefix} ${peak} ${unit}`;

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
    const tr = t();
    const list = loadJSON(STORAGE_HISTORY, []);
    if (list.length === 0) {
      el.historyTable.innerHTML = `<div class="history-empty">${tr.historyEmpty}</div>`;
      return;
    }

    const head = `
      <div class="history-row is-head">
        ${tr.historyHead.map((h) => `<span>${h}</span>`).join("")}
      </div>
    `;

    const corpusNameMap = {
      WORDS: state.lang === "zh" ? "词语" : "WORDS",
      QUOTES: state.lang === "zh" ? "段落" : "QUOTES",
      POEMS: state.lang === "zh" ? "诗词" : "POEMS",
      CODE: state.lang === "zh" ? "代码" : "CODE"
    };

    const rows = list.slice(0, 6).map((r) => {
      const dt = new Date(r.ts);
      const stamp = `${String(dt.getMonth() + 1).padStart(2, "0")}/${String(dt.getDate()).padStart(2, "0")} ${String(dt.getHours()).padStart(2, "0")}:${String(dt.getMinutes()).padStart(2, "0")}`;
      const langDisplay = state.lang === "zh" ? (r.lang === "ZH" ? "中文" : "英文") : r.lang;
      const unitDisplay = state.lang === "zh" ? (r.unit === "CPM" ? "字/分" : r.unit) : r.unit;
      return `
        <div class="history-row">
          <span>${stamp}</span>
          <span>${langDisplay}</span>
          <span>${corpusNameMap[r.corpus] || r.corpus}</span>
          <span>${r.mode}</span>
          <span>${r.speed} ${unitDisplay}</span>
          <span>${Number(r.acc).toFixed(1)}%</span>
        </div>
      `;
    }).join("");

    el.historyTable.innerHTML = head + rows;
  }

  // =========================================================
  // Event Binding
  // =========================================================
  function setLangPref(nextPref) {
    const resolved = resolveLang(nextPref);
    const prefChanged = state.langPref !== nextPref;
    const langChanged = state.lang !== resolved;
    if (!prefChanged && !langChanged) return;

    state.langPref = nextPref;
    state.lang = resolved;
    if (langChanged) {
      const validModes = CORPUS_MODES[state.lang].map((m) => m.key);
      if (!validModes.includes(state.corpusKey)) state.corpusKey = validModes[0];
      state.lengthLimit = LENGTH_OPTIONS[state.lang][1];
    }
    savePrefs();
    if (langChanged) {
      restart(true);
    } else {
      renderTopControls();
      focusInput();
    }
  }

  function switchLang(nextLang) {
    setLangPref(nextLang);
  }

  function selectCorpus(key) {
    if (state.corpusKey === key) return;
    state.corpusKey = key;
    savePrefs();
    restart(true);
  }

  function cycleCorpus() {
    const modes = CORPUS_MODES[state.lang];
    const idx = modes.findIndex((m) => m.key === state.corpusKey);
    const next = modes[(idx + 1) % modes.length];
    selectCorpus(next.key);
  }

  function bindEvents() {
    // Language buttons (AUTO / 中 / EN)
    el.langGroup.querySelectorAll(".opt-btn").forEach((btn) => {
      btn.addEventListener("click", () => setLangPref(btn.dataset.langPref || "auto"));
    });

    // React live when user changes browser/system language while in AUTO mode
    window.addEventListener("languagechange", () => {
      if (state.langPref === "auto") {
        const nextLang = resolveLang("auto");
        if (nextLang !== state.lang) {
          state.lang = nextLang;
          const validModes = CORPUS_MODES[state.lang].map((m) => m.key);
          if (!validModes.includes(state.corpusKey)) state.corpusKey = validModes[0];
          state.lengthLimit = LENGTH_OPTIONS[state.lang][1];
          restart(true);
        }
      }
    });

    el.brandBtn.addEventListener("click", () => restart(true));
    el.restartBtn.addEventListener("click", () => restart(true));
    el.nextTestBtn.addEventListener("click", () => restart(true));
    el.retryTestBtn.addEventListener("click", () => restart(false));

    el.copyResultBtn.addEventListener("click", () => {
      const tr = t();
      const text = tr.copyLine(currentCorpusLabel(), el.resWpm.textContent, el.resAcc.textContent, el.resStreak.textContent);
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(() => {
          el.copyResultBtn.textContent = tr.copied;
          setTimeout(() => (el.copyResultBtn.textContent = t().copy), 1400);
        }).catch(() => {});
      }
    });

    el.punctBtn.addEventListener("click", () => {
      state.punctAuto = !state.punctAuto;
      savePrefs();
      renderTopControls();
      focusInput();
    });

    el.kbToggleBtn.addEventListener("click", () => {
      state.kbVisible = !state.kbVisible;
      savePrefs();
      renderTopControls();
      focusInput();
    });

    if (el.kbTraceBtn) {
      el.kbTraceBtn.addEventListener("click", () => {
        state.kbTraceMode = !state.kbTraceMode;
        if (!state.kbTraceMode) {
          resetKbTrace();
        }
        renderTopControls();
        focusInput();
      });
    }

    if (el.kbTraceResetBtn) {
      el.kbTraceResetBtn.addEventListener("click", () => {
        resetKbTrace();
        focusInput();
      });
    }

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
  // EvO80 80% TKL Virtual Keyboard (Real-time Physical Keymap)
  // =========================================================
  const kbKeyMap = new Map();
  const kbTrailTimers = new Map();
  const kbTestedKeys = new Set();
  const kbHeldKeys = new Set();
  let kbMaxNkro = 0;
  let kbLightbarEl = null;
  let kbLastCode = null;
  let kbLightTimer = null;

  const ARROW_SVGS = {
    ArrowUp: '<svg class="kb-arrow-svg" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 10V2.5M2.5 5.8L6 2.3l3.5 3.5"/></svg>',
    ArrowDown: '<svg class="kb-arrow-svg" viewBox="0 0 12 12" aria-hidden="true"><path d="M6 2v7.5M2.5 6.2L6 9.7l3.5-3.5"/></svg>',
    ArrowLeft: '<svg class="kb-arrow-svg" viewBox="0 0 12 12" aria-hidden="true"><path d="M10 6H2.5M5.8 2.5L2.3 6l3.5 3.5"/></svg>',
    ArrowRight: '<svg class="kb-arrow-svg" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6h7.5M6.2 2.5L9.7 6 6.2 9.5"/></svg>'
  };

  function updateKbCheckStat() {
    if (!el.kbCheckStat) return;
    el.kbCheckStat.textContent = t().kbCheckStat(kbTestedKeys.size, kbKeyMap.size, kbMaxNkro);
  }

  function resetKbTrace() {
    kbTestedKeys.clear();
    kbHeldKeys.clear();
    kbMaxNkro = 0;
    kbKeyMap.forEach((node) => node.classList.remove("is-tested"));
    updateKbCheckStat();
  }

  const EVO80_ROWS = [
    {
      cls: "kb-row kb-row-f",
      main: [
        { code: "Escape", label: "ESC", w: 1, cls: "is-accent" },
        { gap: 0.72 },
        { code: "F1", label: "F1", w: 1 },
        { code: "F2", label: "F2", w: 1 },
        { code: "F3", label: "F3", w: 1 },
        { code: "F4", label: "F4", w: 1 },
        { gap: 0.5 },
        { code: "F5", label: "F5", w: 1, cls: "is-mod" },
        { code: "F6", label: "F6", w: 1, cls: "is-mod" },
        { code: "F7", label: "F7", w: 1, cls: "is-mod" },
        { code: "F8", label: "F8", w: 1, cls: "is-mod" },
        { gap: 0.5 },
        { code: "F9", label: "F9", w: 1 },
        { code: "F10", label: "F10", w: 1 },
        { code: "F11", label: "F11", w: 1 },
        { code: "F12", label: "F12", w: 1 }
      ],
      nav: [
        { code: "PrintScreen", label: "PRT", w: 1, cls: "is-mod" },
        { code: "ScrollLock", label: "SCR", w: 1, cls: "is-mod" },
        { code: "Pause", label: "PAU", w: 1, cls: "is-mod" }
      ]
    },
    {
      cls: "kb-row",
      main: [
        { code: "Backquote", label: "`", sub: "~", w: 1 },
        { code: "Digit1", label: "1", sub: "!", w: 1 },
        { code: "Digit2", label: "2", sub: "@", w: 1 },
        { code: "Digit3", label: "3", sub: "#", w: 1 },
        { code: "Digit4", label: "4", sub: "$", w: 1 },
        { code: "Digit5", label: "5", sub: "%", w: 1 },
        { code: "Digit6", label: "6", sub: "^", w: 1 },
        { code: "Digit7", label: "7", sub: "&", w: 1 },
        { code: "Digit8", label: "8", sub: "*", w: 1 },
        { code: "Digit9", label: "9", sub: "(", w: 1 },
        { code: "Digit0", label: "0", sub: ")", w: 1 },
        { code: "Minus", label: "-", sub: "_", w: 1 },
        { code: "Equal", label: "=", sub: "+", w: 1 },
        { code: "Backspace", label: "BKSP", w: 2, cls: "is-mod" }
      ],
      nav: [
        { code: "Insert", label: "INS", w: 1, cls: "is-mod" },
        { code: "Home", label: "HOME", w: 1, cls: "is-mod" },
        { code: "PageUp", label: "PGUP", w: 1, cls: "is-mod" }
      ]
    },
    {
      cls: "kb-row",
      main: [
        { code: "Tab", label: "TAB", w: 1.5, cls: "is-mod" },
        { code: "KeyQ", label: "Q", w: 1 },
        { code: "KeyW", label: "W", w: 1 },
        { code: "KeyE", label: "E", w: 1 },
        { code: "KeyR", label: "R", w: 1 },
        { code: "KeyT", label: "T", w: 1 },
        { code: "KeyY", label: "Y", w: 1 },
        { code: "KeyU", label: "U", w: 1 },
        { code: "KeyI", label: "I", w: 1 },
        { code: "KeyO", label: "O", w: 1 },
        { code: "KeyP", label: "P", w: 1 },
        { code: "BracketLeft", label: "[", sub: "{", w: 1 },
        { code: "BracketRight", label: "]", sub: "}", w: 1 },
        { code: "Backslash", label: "\\", sub: "|", w: 1.5, cls: "is-mod" }
      ],
      nav: [
        { code: "Delete", label: "DEL", w: 1, cls: "is-mod" },
        { code: "End", label: "END", w: 1, cls: "is-mod" },
        { code: "PageDown", label: "PGDN", w: 1, cls: "is-mod" }
      ]
    },
    {
      cls: "kb-row",
      main: [
        { code: "CapsLock", label: "CAPS", w: 1.75, cls: "is-mod" },
        { code: "KeyA", label: "A", w: 1 },
        { code: "KeyS", label: "S", w: 1 },
        { code: "KeyD", label: "D", w: 1 },
        { code: "KeyF", label: "F", w: 1, cls: "is-home" },
        { code: "KeyG", label: "G", w: 1 },
        { code: "KeyH", label: "H", w: 1 },
        { code: "KeyJ", label: "J", w: 1, cls: "is-home" },
        { code: "KeyK", label: "K", w: 1 },
        { code: "KeyL", label: "L", w: 1 },
        { code: "Semicolon", label: ";", sub: ":", w: 1 },
        { code: "Quote", label: "'", sub: '"', w: 1 },
        { code: "Enter", label: "ENTER", w: 2.25, cls: "is-dark" }
      ],
      badge: true
    },
    {
      cls: "kb-row",
      main: [
        { code: "ShiftLeft", label: "SHIFT", w: 2.25, cls: "is-mod" },
        { code: "KeyZ", label: "Z", w: 1 },
        { code: "KeyX", label: "X", w: 1 },
        { code: "KeyC", label: "C", w: 1 },
        { code: "KeyV", label: "V", w: 1 },
        { code: "KeyB", label: "B", w: 1 },
        { code: "KeyN", label: "N", w: 1 },
        { code: "KeyM", label: "M", w: 1 },
        { code: "Comma", label: ",", sub: "<", w: 1 },
        { code: "Period", label: ".", sub: ">", w: 1 },
        { code: "Slash", label: "/", sub: "?", w: 1 },
        { code: "ShiftRight", label: "SHIFT", w: 2.75, cls: "is-mod" }
      ],
      arrowsTop: true
    },
    {
      cls: "kb-row",
      main: [
        { code: "ControlLeft", label: "CTRL", w: 1.25, cls: "is-mod" },
        { code: "MetaLeft", label: "WIN", w: 1.25, cls: "is-mod" },
        { code: "AltLeft", label: "ALT", w: 1.25, cls: "is-mod" },
        { code: "Space", label: "SPACE", w: 6.25 },
        { code: "AltRight", label: "ALT", w: 1.25, cls: "is-mod" },
        { code: "Fn", label: "FN", w: 1.25, cls: "is-mod" },
        { code: "ContextMenu", label: "MENU", w: 1.25, cls: "is-mod" },
        { code: "ControlRight", label: "CTRL", w: 1.25, cls: "is-mod" }
      ],
      arrowsBot: true
    }
  ];

  function createKeyEl(k) {
    const div = document.createElement("div");
    div.className = "kb-key" + (k.cls ? " " + k.cls : "");
    div.style.flex = String(k.w || 1);
    if (k.code) {
      div.dataset.code = k.code;
      div.dataset.label = k.label || k.code;
      kbKeyMap.set(k.code, div);
    }
    if (k.code && ARROW_SVGS[k.code]) {
      div.innerHTML = ARROW_SVGS[k.code];
    } else if (k.sub) {
      div.innerHTML = `<span class="sub">${k.sub}</span><span class="main-lbl">${k.label}</span>`;
    } else {
      div.textContent = k.label;
    }
    return div;
  }

  function buildEvO80() {
    if (!el.evo80Plate) return;
    el.evo80Plate.innerHTML = "";
    kbKeyMap.clear();

    EVO80_ROWS.forEach((rowDef) => {
      const row = document.createElement("div");
      row.className = rowDef.cls;

      // Main 15u cluster
      const mainCluster = document.createElement("div");
      mainCluster.className = "kb-cluster";
      rowDef.main.forEach((k) => {
        if (k.gap) {
          const sp = document.createElement("div");
          sp.style.flex = String(k.gap);
          mainCluster.appendChild(sp);
        } else {
          mainCluster.appendChild(createKeyEl(k));
        }
      });
      row.appendChild(mainCluster);

      // Middle physical gap between main & nav cluster
      const midGap = document.createElement("div");
      row.appendChild(midGap);

      // Right 3u cluster
      if (rowDef.nav) {
        const navCluster = document.createElement("div");
        navCluster.className = "kb-cluster";
        rowDef.nav.forEach((k) => navCluster.appendChild(createKeyEl(k)));
        row.appendChild(navCluster);
      } else if (rowDef.badge) {
        const badge = document.createElement("div");
        badge.className = "kb-badge-slot";
        badge.innerHTML = `<span class="kb-status-led" id="kbStatusLed" aria-hidden="true"></span><span class="kb-badge-name">TYPO/01</span>`;
        row.appendChild(badge);
        kbLightbarEl = badge.querySelector("#kbStatusLed");
      } else if (rowDef.arrowsTop) {
        const aTop = document.createElement("div");
        aTop.className = "kb-arrow-top";
        aTop.appendChild(document.createElement("div"));
        const up = createKeyEl({ code: "ArrowUp", label: "↑", w: 1, cls: "is-mod kb-key-fill" });
        aTop.appendChild(up);
        aTop.appendChild(document.createElement("div"));
        row.appendChild(aTop);
      } else if (rowDef.arrowsBot) {
        const aBot = document.createElement("div");
        aBot.className = "kb-arrow-bot";
        aBot.appendChild(createKeyEl({ code: "ArrowLeft", label: "←", w: 1, cls: "is-mod kb-key-fill" }));
        aBot.appendChild(createKeyEl({ code: "ArrowDown", label: "↓", w: 1, cls: "is-mod kb-key-fill" }));
        aBot.appendChild(createKeyEl({ code: "ArrowRight", label: "→", w: 1, cls: "is-mod kb-key-fill" }));
        row.appendChild(aBot);
      }

      el.evo80Plate.appendChild(row);
    });
  }

  function pulseLightbar() {
    if (!kbLightbarEl) return;
    kbLightbarEl.classList.add("is-active");
    if (kbLightTimer) clearTimeout(kbLightTimer);
    kbLightTimer = setTimeout(() => {
      if (kbLightbarEl && state.phase !== "running" && kbHeldKeys.size === 0) {
        kbLightbarEl.classList.remove("is-active");
      }
    }, 260);
  }

  function setKeyPressed(code, pressed, keyLabel) {
    const kEl = kbKeyMap.get(code);
    if (kEl) {
      if (pressed) {
        const prevTimer = kbTrailTimers.get(code);
        if (prevTimer) clearTimeout(prevTimer);
        kEl.classList.remove("is-trail");
        kEl.classList.add("is-pressed");
      } else if (kEl.classList.contains("is-pressed")) {
        kEl.classList.remove("is-pressed");
        kEl.classList.add("is-trail");
        const prevTimer = kbTrailTimers.get(code);
        if (prevTimer) clearTimeout(prevTimer);
        const timer = setTimeout(() => {
          kEl.classList.remove("is-trail");
          kbTrailTimers.delete(code);
        }, 180);
        kbTrailTimers.set(code, timer);
      }
    }
    if (pressed) {
      kbLastCode = code;
      kbHeldKeys.add(code);
      if (state.kbTraceMode && kEl) {
        kbTestedKeys.add(code);
        kEl.classList.add("is-tested");
        if (kbHeldKeys.size > kbMaxNkro) kbMaxNkro = kbHeldKeys.size;
        updateKbCheckStat();
      }
      if (el.kbLastKey) {
        const pretty = kEl ? (kEl.dataset.label || kEl.textContent) : (keyLabel || code);
        el.kbLastKey.textContent = `${t().kbKeyPrefix} ${String(pretty).toUpperCase()}`;
      }
      pulseLightbar();
    } else if (kbHeldKeys.has(code)) {
      kbHeldKeys.delete(code);
      if (kbHeldKeys.size === 0 && state.phase !== "running") {
        pulseLightbar();
      }
    }
  }

  function flashKeyboardError() {
    pulseLightbar();
    if (!kbLastCode) return;
    const kEl = kbKeyMap.get(kbLastCode);
    if (!kEl) return;
    kEl.classList.add("is-err-flash");
    setTimeout(() => kEl.classList.remove("is-err-flash"), 190);
  }

  function bindKeyboardVisualizer() {
    window.addEventListener("keydown", (e) => {
      setKeyPressed(e.code, true, e.key);
    }, true);

    window.addEventListener("keyup", (e) => {
      setKeyPressed(e.code, false);
    }, true);

    window.addEventListener("blur", () => {
      kbHeldKeys.clear();
      kbKeyMap.forEach((node) => node.classList.remove("is-pressed"));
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
    buildEvO80();
    bindKeyboardVisualizer();
    loadPrefs();
    bindEvents();
    restart(true);
  }

  init();
})();
