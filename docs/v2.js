/* ================================================================
   模电学习助手 v2 · 原生 JavaScript 学习模块
   - 原题库仍由 app.js 独立管理与渲染；本文件不写入原题区域任何自测答案。
   - 自测/错题/闪卡/偏好全部保存在 my-course-skill:* localStorage 中。
   ================================================================ */
(function () {
  'use strict';

  const VIEWS = ['dashboard', 'quiz', 'mistakes', 'bank', 'knowledge', 'mindmap', 'formulas', 'circuits', 'flashcards', 'glossary', 'path', 'data'];
  const VIEW_LABELS = {
    dashboard: '学习仪表盘', quiz: 'AI 随机自测', mistakes: '错题本', bank: '原书原题题库',
    knowledge: '知识点与知识卡', mindmap: '交互思维导图', formulas: '公式速查计算器',
    circuits: '典型电路速查卡', flashcards: '记忆闪卡', glossary: '术语与符号单位',
    path: '学习路径与先修', data: '备份恢复与说明'
  };
  const CHAPTER_TITLES = {
    0: '绪论', 1: '半导体二极管及其应用', 2: '晶体管及放大电路基础', 3: '场效应管及其放大电路',
    4: '集成运算放大器', 5: '放大电路的频率特性', 6: '反馈和负反馈放大电路',
    7: '集成运放组成的运算电路', 8: '信号检测与处理电路', 9: '信号发生器',
    10: '功率放大电路', 11: '直流稳压电源'
  };
  const QUIZ_TYPE_LABELS = { single: '单选', multiple: '多选', fill: '填空', judge: '判断' };
  const DIFFICULTY_LABELS = { '基础': '基础', '中等': '中等', '综合': '综合' };
  const KEYS = {
    marks: 'my-course-skill:modian-question-bank:v1',
    quiz: 'my-course-skill:modian-quiz:v1',
    flash: 'my-course-skill:modian-flashcards:v1',
    prefs: 'my-course-skill:modian-prefs:v1'
  };
  const STORAGE_PREFIX = 'my-course-skill:';
  const QUIZ_TYPES = ['single', 'multiple', 'fill', 'judge'];
  const DATA = { quizChapters: new Map() };
  const datasetPromises = {};
  const chapterPromises = {};
  let storageWarned = false;
  let currentView = 'dashboard';
  let ready = false;
  let modalCloseTimer = null;
  let confirmResolver = null;
  let searchTimer = null;
  let searchToken = 0;
  let flashCurrentId = null;
  let flashCardFlipped = false;
  let flashRatingBusy = false;
  let flashFilter = { chapter: '', kind: '', scope: 'all' };
  let mmState = { scale: 1, x: 0, y: 0, dragging: false, moved: false, search: '', anyExpanded: false };
  let knowledgeState = { search: '', chapter: '' };
  let formulaState = { search: '', category: '', selectedId: null };
  let circuitState = { search: '', category: '' };
  let glossaryState = { search: '', chapter: '', letter: '' };
  let pathState = { selectedId: null };
  let mistakeState = { filterChapter: '' };
  let quizConfig = {
    chapter: '', cardId: '', types: ['single', 'multiple', 'fill', 'judge'], count: 10,
    order: 'random', checkMode: 'exam', onlyWrong: false
  };
  let quizSession = null;
  let quizLoading = false;

  // ---------------------------------------------------------------- basic utils
  function $(id) { return document.getElementById(id); }
  function qs(sel, root) { return (root || document).querySelector(sel); }
  function qsa(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) { return HTML_ESCAPES[ch]; });
  }
  function str(value) { return value === null || value === undefined ? '' : String(value).trim(); }
  function norm(value) { return str(value).normalize ? str(value).normalize('NFKC').toLowerCase() : str(value).toLowerCase(); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function icon(name, className) {
    return '<svg' + (className ? ' class="' + className + '"' : '') + ' aria-hidden="true" focusable="false"><use href="#i-' + name + '"></use></svg>';
  }
  function compact(text, max) {
    const s = str(text).replace(/\s+/g, ' ');
    return s.length > max ? s.slice(0, max) + '…' : s;
  }
  function formatDateTime(value) {
    const d = value instanceof Date ? value : new Date(value || Date.now());
    if (Number.isNaN(d.getTime())) return '—';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function formatFileStamp(d) {
    return '' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes());
  }
  function reducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function chapterFromQuizId(id) {
    const m = /^Q-CH(\d{2})-/i.exec(String(id || ''));
    return m ? Number(m[1]) : 0;
  }
  function chapterLabel(ch) { return Number(ch) === 0 ? '绪论' : '第 ' + ch + ' 章'; }
  function chapterDisplay(ch) {
    const t = CHAPTER_TITLES[Number(ch)] || '';
    return Number(ch) === 0 ? '绪论' : '第 ' + ch + ' 章 · ' + t;
  }
  function quizTypeLabel(type) { return QUIZ_TYPE_LABELS[type] || type || '自测'; }
  function decodeMaybe(v) {
    if (v === 'false') return false;
    if (v === 'true') return true;
    return v;
  }

  function readJSON(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (error) { return fallback; }
  }
  function writeStorage(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      if (!storageWarned) {
        storageWarned = true;
        showToast('浏览器未允许本地存储，学习记录只在本次打开期间保留。');
      }
      return false;
    }
  }
  function downloadFile(filename, text, mime) {
    const blob = new Blob([text], { type: mime + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click(); a.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1800);
  }
  function csvCell(value) {
    let text = value === null || value === undefined ? '' : String(value);
    if (typeof value === 'boolean') text = value ? 'true' : 'false';
    if (/[",\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }
  function toCsv(columns, rows) {
    return '\uFEFF' + columns.map(function (c) { return csvCell(c[1]); }).join(',') + '\r\n' +
      rows.map(function (row) {
        return columns.map(function (c) {
          const v = row[c[0]];
          return csvCell(Array.isArray(v) || (v && typeof v === 'object') ? JSON.stringify(v) : v);
        }).join(',');
      }).join('\r\n') + '\r\n';
  }
  function showToast(message, tone) {
    const region = $('toast-region');
    if (!region) return;
    const toast = document.createElement('div');
    toast.className = 'toast' + (tone ? ' ' + tone : '');
    toast.textContent = message;
    region.appendChild(toast);
    while (region.children.length > 3) region.removeChild(region.firstElementChild);
    window.setTimeout(function () {
      toast.classList.add('is-leaving');
      window.setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 220);
    }, 2800);
  }

  // ---------------------------------------------------------------- data loaders
  function fetchJson(path) {
    return fetch(path, { cache: 'no-store' }).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + path);
      return res.json();
    });
  }
  function getDataset(name, path) {
    if (DATA[name]) return Promise.resolve(DATA[name]);
    if (!datasetPromises[name]) {
      datasetPromises[name] = fetchJson(path).then(function (data) {
        DATA[name] = data;
        return data;
      }).catch(function (error) {
        delete datasetPromises[name];
        throw error;
      });
    }
    return datasetPromises[name];
  }
  function ensureQuizIndex() { return getDataset('quizIndex', './data/quiz_index.json'); }
  function ensureKnowledgeCards() { return getDataset('knowledgeCards', './data/knowledge_cards.json'); }
  function ensureKnowledgeIndex() { return getDataset('knowledgeIndex', './data/knowledge_index.json'); }
  function ensureMindmap() { return getDataset('mindmap', './data/mindmap.json'); }
  function ensureLearningPath() { return getDataset('learningPath', './data/learning_path.json'); }
  function ensureFormulas() { return getDataset('formulas', './data/formulas.json'); }
  function ensureCircuits() { return getDataset('circuits', './data/circuits.json'); }
  function ensureFlashcards() { return getDataset('flashcards', './data/flashcards.json'); }
  function ensureGlossary() { return getDataset('glossary', './data/glossary.json'); }
  function loadQuizChapter(ch) {
    const n = Number(ch);
    if (DATA.quizChapters.has(n)) return Promise.resolve(DATA.quizChapters.get(n));
    if (!chapterPromises[n]) {
      chapterPromises[n] = fetchJson('./data/quiz/CH' + pad2(n) + '.json').then(function (payload) {
        const list = Array.isArray(payload) ? payload : (payload && Array.isArray(payload.questions) ? payload.questions : []);
        DATA.quizChapters.set(n, list);
        return list;
      }).catch(function (error) {
        delete chapterPromises[n];
        throw error;
      });
    }
    return chapterPromises[n];
  }
  function getAllQuestions() {
    try {
      if (window.QuestionBankApp && typeof window.QuestionBankApp.getAllQuestions === 'function') {
        const list = window.QuestionBankApp.getAllQuestions();
        if (Array.isArray(list)) return list;
      }
    } catch (error) { /* 旧题库仍在启动时，返回空数组即可 */ }
    return [];
  }
  function getBankStats() {
    try {
      if (window.QuestionBankApp && typeof window.QuestionBankApp.getStats === 'function') {
        const stats = window.QuestionBankApp.getStats();
        if (stats && typeof stats.total === 'number') return stats;
      }
    } catch (error) { /* fall through */ }
    const marks = getLegacyMarks();
    return { total: getAllQuestions().length, favorites: marks.favorites.size, mastered: marks.mastered.size, filtered: 0 };
  }
  function getLegacyMarks() {
    const raw = readJSON(KEYS.marks, {}) || {};
    const known = new Set(getAllQuestions().map(function (q) { return q.question_id; }));
    const filter = function (arr) {
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (id) { return typeof id === 'string' && (!known.size || known.has(id)); });
    };
    return { favorites: new Set(filter(raw.favorites)), mastered: new Set(filter(raw.mastered)) };
  }
  function cardById(id) {
    const kc = DATA.knowledgeCards;
    if (!kc || !Array.isArray(kc.cards)) return null;
    return kc.cards.find(function (c) { return c.card_id === id; }) || null;
  }
  function cardTitle(id) {
    const c = cardById(id);
    return c ? c.title : id;
  }
  function questionFromCache(id) {
    const ch = chapterFromQuizId(id);
    const list = DATA.quizChapters.get(ch) || [];
    return list.find(function (q) { return q.id === id; }) || null;
  }

  // ---------------------------------------------------------------- persisted state
  function emptyQuizState() {
    return { version: 1, stats: { attempts: 0, correct: 0, sessions: 0 }, perQuestion: {}, wrong: {}, flagged: {}, history: [] };
  }
  function normalizeQuizState(raw) {
    const state = emptyQuizState();
    if (!raw || typeof raw !== 'object') return state;
    if (raw.stats && typeof raw.stats === 'object') {
      state.stats.attempts = Number(raw.stats.attempts) || 0;
      state.stats.correct = Number(raw.stats.correct) || 0;
      state.stats.sessions = Number(raw.stats.sessions) || 0;
    }
    if (raw.perQuestion && typeof raw.perQuestion === 'object') state.perQuestion = raw.perQuestion;
    if (raw.wrong && typeof raw.wrong === 'object') state.wrong = raw.wrong;
    if (raw.flagged && typeof raw.flagged === 'object' && !Array.isArray(raw.flagged)) state.flagged = raw.flagged;
    if (Array.isArray(raw.history)) state.history = raw.history.slice(-20);
    return state;
  }
  let quizState = normalizeQuizState(readJSON(KEYS.quiz, null));
  function saveQuizState() { return writeStorage(KEYS.quiz, quizState); }

  function emptyFlashState() { return { version: 1, cards: {} }; }
  function normalizeFlashState(raw) {
    const state = emptyFlashState();
    if (raw && typeof raw === 'object' && raw.cards && typeof raw.cards === 'object') state.cards = raw.cards;
    return state;
  }
  let flashState = normalizeFlashState(readJSON(KEYS.flash, null));
  function saveFlashState() { return writeStorage(KEYS.flash, flashState); }

  function defaultPrefs() { return { version: 1, theme: 'light', lastView: null, lastViewedAt: null }; }
  let prefs = Object.assign(defaultPrefs(), readJSON(KEYS.prefs, null) || {});
  if (prefs.theme !== 'dark') prefs.theme = 'light';
  if (prefs.lastView && !VIEWS.includes(prefs.lastView)) prefs.lastView = null;
  function savePrefs() { return writeStorage(KEYS.prefs, prefs); }

  // ---------------------------------------------------------------- toast, modal, theme, nav
  function syncBodyModal() {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
  }
  function openDialog(dialog) {
    if (!dialog || dialog.open) return;
    if (modalCloseTimer) { window.clearTimeout(modalCloseTimer); modalCloseTimer = null; }
    dialog.classList.remove('is-closing');
    dialog.showModal();
    document.body.classList.add('modal-open');
  }
  function closeDialog(dialog) {
    if (!dialog || !dialog.open) { syncBodyModal(); return; }
    if (reducedMotion()) {
      dialog.classList.remove('is-closing');
      dialog.close();
      syncBodyModal();
      return;
    }
    dialog.classList.add('is-closing');
    modalCloseTimer = window.setTimeout(function () {
      modalCloseTimer = null;
      dialog.classList.remove('is-closing');
      if (dialog.open) dialog.close();
      syncBodyModal();
    }, 185);
  }
  function openV2Modal(options) {
    const modal = $('v2-modal');
    if (!modal) return null;
    $('v2-modal-kicker').textContent = options.kicker || 'AI 辅助学习';
    $('v2-modal-title').textContent = options.title || '详情';
    $('v2-modal-body').innerHTML = options.body || '';
    modal.className = 'v2-modal' + (options.className ? ' ' + options.className : '');
    modal.scrollTop = 0;
    openDialog(modal);
    return modal;
  }
  function closeV2Modal() { closeDialog($('v2-modal')); }
  function finishConfirm(result) {
    const resolver = confirmResolver;
    confirmResolver = null;
    if (typeof resolver === 'function') resolver(Boolean(result));
  }
  function askConfirm(options) {
    return new Promise(function (resolve) {
      if (confirmResolver) finishConfirm(false);
      confirmResolver = resolve;
      $('v2-confirm-title').textContent = options.title || '请确认';
      $('v2-confirm-message').textContent = options.message || '';
      const ok = $('v2-confirm-ok');
      ok.textContent = options.okText || '确认';
      ok.className = 'v2-btn ' + (options.danger ? 'danger' : 'primary');
      openDialog($('v2-confirm-dialog'));
    });
  }

  function setTheme(theme, animate) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    const btn = $('v2-theme-toggle');
    if (btn) btn.setAttribute('aria-label', t === 'dark' ? '切换浅色主题' : '切换深色主题');
    if (animate && !reducedMotion()) {
      document.documentElement.classList.add('theme-transition');
      window.setTimeout(function () { document.documentElement.classList.remove('theme-transition'); }, 320);
    }
  }
  function toggleTheme() {
    prefs.theme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    setTheme(prefs.theme, true);
    savePrefs();
  }

  function closeMobileNav() {
    const side = $('v2-sidebar'), back = $('v2-nav-backdrop'), btn = $('v2-menu-toggle');
    if (!side) return;
    side.classList.remove('is-open');
    if (back) back.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  }
  function openMobileNav() {
    const side = $('v2-sidebar'), back = $('v2-nav-backdrop'), btn = $('v2-menu-toggle');
    if (!side) return;
    side.classList.add('is-open');
    if (back) back.hidden = false;
    if (btn) btn.setAttribute('aria-expanded', 'true');
  }
  function updateNavIndicator() {
    const ind = $('v2-nav-indicator');
    if (!ind) return;
    const active = qs('.v2-nav-btn.is-active');
    if (!active) { ind.style.opacity = '0'; return; }
    ind.style.opacity = '1';
    ind.style.top = '0px';
    ind.style.transform = 'translateY(' + Math.round(active.offsetTop + (active.offsetHeight - 28) / 2) + 'px)';
  }
  function updateNavCounts() {
    if (DATA.quizIndex) {
      const el = $('v2-nav-quiz-count');
      if (el) el.textContent = String(DATA.quizIndex.total || 0);
    }
    const wrong = Object.keys(quizState.wrong || {}).length;
    const wbadge = $('v2-nav-wrong-count');
    if (wbadge) {
      wbadge.hidden = wrong === 0;
      wbadge.textContent = wrong ? String(wrong) : '';
      wbadge.classList.toggle('is-danger', wrong > 0);
    }
  }
  function setTopStatus(text, state) {
    const el = $('v2-top-status');
    if (!el) return;
    el.classList.remove('is-ready', 'is-error');
    if (state) el.classList.add(state);
    const label = el.querySelector('span');
    if (label) label.textContent = text;
  }

  function currentViewFromHash() {
    const raw = String(window.location.hash || '').replace(/^#\/?/, '');
    return VIEWS.includes(raw) ? raw : null;
  }
  function go(view, options) {
    const opts = options || {};
    if (!VIEWS.includes(view)) view = 'dashboard';
    currentView = view;
    qsa('.v2-view').forEach(function (panel) {
      panel.classList.toggle('is-active', panel.getAttribute('data-view-panel') === view);
    });
    qsa('.v2-nav-btn').forEach(function (btn) {
      const active = btn.getAttribute('data-view') === view;
      btn.classList.toggle('is-active', active);
      if (active) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    });
    if (!opts.fromHash) {
      try { window.history.replaceState(null, '', '#' + view); } catch (error) { window.location.hash = view; }
    }
    if (view !== 'dashboard') {
      prefs.lastView = view;
      prefs.lastViewedAt = new Date().toISOString();
      savePrefs();
    }
    closeMobileNav();
    window.requestAnimationFrame(updateNavIndicator);
    if (!opts.keepScroll) {
      window.scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
    }
    onShowView(view, opts);
  }
  function onShowView(view, opts) {
    if (!ready) return;
    if (view === 'dashboard') renderDashboard();
    else if (view === 'quiz') renderQuizView();
    else if (view === 'mistakes') renderMistakesView();
    else if (view === 'bank') { if (opts.bankFilter) applyBankFilter(opts.bankFilter); setTimeout(updateNavIndicator, 20); }
    else if (view === 'knowledge') renderKnowledgeView(opts);
    else if (view === 'mindmap') renderMindmapView();
    else if (view === 'formulas') renderFormulasView(opts);
    else if (view === 'circuits') renderCircuitsView();
    else if (view === 'flashcards') renderFlashcardsView();
    else if (view === 'glossary') renderGlossaryView(opts);
    else if (view === 'path') renderPathView(opts);
    else if (view === 'data') renderDataView();
  }

  // ---------------------------------------------------------------- v2 view helpers
  function viewHead(number, kicker, title, lead) {
    return '<div class="v2-view-head"><p class="v2-eyebrow"><span>' + esc(number) + '</span>' + esc(kicker) + '</p>' +
      '<h2>' + esc(title) + '</h2>' + (lead ? '<p class="v2-lead">' + lead + '</p>' : '') + '</div>';
  }
  const AI_DISCLAIMER = 'AI 自拟自测题/辅助学习内容，非原书习题、非原书答案。';
  function aiBoundary(extra) {
    return '<div class="v2-boundary gold">' + icon('info') + '<div><strong>' + esc(AI_DISCLAIMER) + '</strong>' +
      (extra ? ' ' + extra : '') + '</div></div>';
  }
  function loadingView(message) {
    return '<div class="v2-loading-card"><span class="v2-spinner" aria-hidden="true"></span><span>' + esc(message || '正在载入辅助学习数据…') + '</span></div>';
  }
  function errorView(message, retryAction) {
    return '<div class="v2-empty"><strong>数据没有载入成功</strong><p>' + esc(message || '请检查网络或稍后重试。') + '</p>' +
      (retryAction ? '<div class="v2-spacer-top"><button class="v2-btn" type="button" data-v2-action="' + esc(retryAction) + '">' + icon('refresh') + '重试</button></div>' : '') + '</div>';
  }
  function sectionHead(title, sub, actionHtml) {
    return '<div class="v2-section-head"><div><h3>' + esc(title) + '</h3>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</div>' + (actionHtml || '') + '</div>';
  }

  // ---------------------------------------------------------------- dashboard
  function animateCounters(root) {
    if (reducedMotion()) return;
    qsa('[data-count]', root).forEach(function (el) {
      const target = Number(el.getAttribute('data-count'));
      if (!Number.isFinite(target)) return;
      const decimals = Number(el.getAttribute('data-decimals') || 0);
      const start = performance.now();
      const duration = 560;
      function frame(now) {
        const p = clamp((now - start) / duration, 0, 1);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = (target * eased).toFixed(decimals);
        if (p < 1) window.requestAnimationFrame(frame);
        else el.textContent = target.toFixed(decimals);
      }
      window.requestAnimationFrame(frame);
    });
  }
  function animateProgress(root) {
    qsa('[data-width]', root).forEach(function (el) {
      const w = clamp(Number(el.getAttribute('data-width')) || 0, 0, 100);
      if (reducedMotion()) { el.style.width = w + '%'; return; }
      el.style.width = '0%';
      window.requestAnimationFrame(function () { window.requestAnimationFrame(function () { el.style.width = w + '%'; }); });
    });
    qsa('[data-pct]', root).forEach(function (el) {
      const pct = clamp(Number(el.getAttribute('data-pct')) || 0, 0, 100);
      if (reducedMotion()) { el.style.setProperty('--pct', String(pct)); return; }
      window.requestAnimationFrame(function () { el.style.setProperty('--pct', String(pct)); });
    });
  }
  function chapterOriginalStats() {
    const all = getAllQuestions();
    const marks = getLegacyMarks();
    const map = {};
    for (let ch = 1; ch <= 11; ch += 1) map[ch] = { total: 0, mastered: 0 };
    all.forEach(function (q) {
      const ch = Number(q.chapter);
      if (!map[ch]) return;
      map[ch].total += 1;
      if (marks.mastered.has(q.question_id)) map[ch].mastered += 1;
    });
    return map;
  }
  function chapterQuizStats(index) {
    const map = {};
    const attempted = {};
    Object.keys(quizState.perQuestion || {}).forEach(function (id) {
      const ch = Number((quizState.perQuestion[id] && quizState.perQuestion[id].chapter) || chapterFromQuizId(id));
      if (!ch) return;
      attempted[ch] = (attempted[ch] || 0) + 1;
    });
    for (let ch = 1; ch <= 11; ch += 1) {
      const row = index && index.by_chapter ? index.by_chapter[ch] : null;
      map[ch] = { total: row ? row.count : 0, attempted: attempted[ch] || 0 };
    }
    return map;
  }
  function computeWeakPoints(limit) {
    const groups = new Map();
    Object.keys(quizState.perQuestion || {}).forEach(function (id) {
      const p = quizState.perQuestion[id] || {};
      const attempts = Number(p.attempts) || 0;
      if (!attempts) return;
      const correct = Number(p.correct) || 0;
      const chapter = Number(p.chapter) || chapterFromQuizId(id);
      if (chapter) {
        const key = 'chapter:' + chapter;
        if (!groups.has(key)) groups.set(key, { kind: 'chapter', key: String(chapter), label: chapterLabel(chapter) + ' · ' + (CHAPTER_TITLES[chapter] || ''), attempts: 0, correct: 0 });
        const g = groups.get(key); g.attempts += attempts; g.correct += correct;
      }
      if (p.cardId) {
        const key = 'card:' + p.cardId;
        if (!groups.has(key)) groups.set(key, { kind: 'card', key: p.cardId, label: p.cardId + ' · ' + (p.cardTitle || cardTitle(p.cardId) || '知识点'), attempts: 0, correct: 0 });
        const g = groups.get(key); g.attempts += attempts; g.correct += correct;
      }
    });
    return Array.from(groups.values()).map(function (g) {
      g.rate = g.attempts ? g.correct / g.attempts : 0;
      return g;
    }).sort(function (a, b) { return (a.rate - b.rate) || (b.attempts - a.attempts); }).slice(0, limit || 3);
  }
  function dashboardHtml(index) {
    const bank = getBankStats();
    const all = getAllQuestions();
    const attempted = Object.keys(quizState.perQuestion || {}).length;
    const accuracy = quizState.stats.attempts ? (quizState.stats.correct / quizState.stats.attempts) * 100 : 0;
    const wrongCount = Object.keys(quizState.wrong || {}).length;
    const masteryPct = bank.total ? (bank.mastered / bank.total) * 100 : 0;
    const origByChapter = chapterOriginalStats();
    const quizByChapter = chapterQuizStats(index);
    const lastView = prefs.lastView && VIEWS.includes(prefs.lastView) && prefs.lastView !== 'dashboard' ? prefs.lastView : null;
    const continueLabel = lastView ? (VIEW_LABELS[lastView] || '继续学习') : '原书原题题库';
    const continueHint = lastView ? ('上次在 ' + formatDateTime(prefs.lastViewedAt) + ' 打开') : '还没有上次记录，从原题检索开始';
    const weak = computeWeakPoints(3);
    const quizTotal = Number(index.total) || 0;
    const stats = [
      { label: '原题总数', value: bank.total, sub: '原书题目只读检索', icon: 'book', tone: '' },
      { label: '原题已掌握', value: bank.mastered, sub: '掌握率 ' + masteryPct.toFixed(1) + '%', icon: 'check', tone: 'success' },
      { label: '原题收藏', value: bank.favorites, sub: '收藏夹仅保存在本机', icon: 'star', tone: 'gold' },
      { label: '自测总题数', value: quizTotal, sub: '目标约 600 · 按章加载', icon: 'quiz', tone: '' },
      { label: '已做自测数', value: attempted, sub: '按题目去重统计', icon: 'play', tone: '' },
      { label: '自测正确率', value: accuracy, decimals: 1, sub: '累计 ' + (quizState.stats.attempts || 0) + ' 次作答', icon: 'check', tone: 'success' },
      { label: '错题数', value: wrongCount, sub: '自测错题本', icon: 'alert', tone: 'danger' }
    ];
    return '<div class="dash-hero">' +
      '<div><p class="dash-greeting">LEARNING DASHBOARD · 学习仪表盘</p>' +
      '<h2 class="dash-title">把模电，拆成能掌握的小步。</h2>' +
      '<p class="dash-sub">60+ 张知识卡、11 章 AI 自拟自测与 284 道原书题目，都在同一个学习台里。原题区只检索；自测区练习后可自动判分、收错题。</p>' +
      '<div class="v2-boundary" style="margin-top:14px">' + icon('info') + '<div><strong>边界提示：</strong>原题区仅检索，不提供 AI 解答；自测题/速查内容为 AI 自拟辅助学习，非原书答案。自测答案不会进入原题显示区域。</div></div>' +
      '<div class="dash-hero-actions"><button class="v2-btn primary" type="button" data-v2-action="dashboard-random">' + icon('play') + '开始随机自测</button>' +
      '<button class="v2-btn" type="button" data-view="bank">' + icon('book') + '进入原题题库</button>' +
      '<button class="v2-btn ghost" type="button" data-v2-action="dashboard-continue">' + icon('route') + '继续上次学习</button></div></div>' +
      '<div class="dash-ring-card"><div class="dash-ring" data-pct="' + masteryPct.toFixed(1) + '" style="--pct:0"><div class="dash-ring-copy"><strong data-count="' + masteryPct.toFixed(1) + '" data-decimals="1">0</strong><span>%</span></div></div>' +
      '<div class="dash-ring-text"><strong>原题掌握率</strong><span>已掌握 ' + bank.mastered + ' / ' + bank.total + ' 题<br>点击“原题题库”继续标记</span></div></div></div>' +
      '<div class="dash-stat-grid v2-stagger">' + stats.map(function (s, i) {
        return '<div class="dash-stat ' + s.tone + '" style="--i:' + i + '"><div class="dash-stat-top">' + icon(s.icon) + esc(s.label) + '</div>' +
          '<div class="dash-stat-value"><span data-count="' + s.value + '" data-decimals="' + (s.decimals || 0) + '">' + Number(s.value).toFixed(s.decimals || 0) + '</span>' +
          (s.decimals ? '<small>%</small>' : '') + '</div><div class="dash-stat-sub">' + esc(s.sub) + '</div></div>';
      }).join('') + '</div>' +
      sectionHead('快捷入口', '从一次自测、一张闪卡或一条公式开始') +
      '<div class="dash-quick-grid v2-stagger">' +
      quickCard('play', '开始随机自测', '默认随机 10 题 · 交卷判分', 'dashboard-random', '') +
      quickCard('alert', '错题本', wrongCount ? ('当前 ' + wrongCount + ' 道待巩固') : '暂时没有错题', 'go-mistakes', 'gold') +
      quickCard('map', '思维导图', '章 → 节 → 知识点', 'go-mindmap', '') +
      quickCard('formula', '公式速查', '38 条公式 · 36 个计算器', 'go-formulas', 'gold') +
      quickCard('cards', '闪卡复习', '翻转记忆 · 间隔复习', 'go-flashcards', '') +
      quickCard('route', '继续上次学习', continueLabel, 'dashboard-continue', 'gold') +
      '</div>' +
      '<div class="dash-columns"><div class="dash-panel"><div class="dash-panel-head"><div><h3>各章进度</h3><p>原题掌握与自测已做并排查看；点击一行回到该章原题库</p></div>' +
      '<button class="v2-link" type="button" data-view="bank">全部原题 →</button></div><div class="chapter-progress-list">' +
      Array.from({ length: 11 }, function (_, i) {
        const ch = i + 1;
        const o = origByChapter[ch] || { total: 0, mastered: 0 };
        const qz = quizByChapter[ch] || { total: 0, attempted: 0 };
        const op = o.total ? (o.mastered / o.total) * 100 : 0;
        const qp = qz.total ? (qz.attempted / qz.total) * 100 : 0;
        return '<button class="chapter-progress-row" type="button" data-v2-action="dash-chapter" data-chapter="' + ch + '">' +
          '<span class="chapter-num">' + pad2(ch) + '</span>' +
          '<span class="chapter-name">' + esc(CHAPTER_TITLES[ch]) + '<small>第 ' + ch + ' 章 · 自测 ' + qz.total + ' 题</small></span>' +
          '<span class="chapter-bar-group"><span class="chapter-bar-label"><span>原题掌握</span><span>' + o.mastered + '/' + o.total + '</span></span><span class="chapter-bar"><span data-width="' + op.toFixed(1) + '"></span></span></span>' +
          '<span class="chapter-bar-group quiz"><span class="chapter-bar-label"><span>自测已做</span><span>' + qz.attempted + '/' + qz.total + '</span></span><span class="chapter-bar quiz"><span data-width="' + qp.toFixed(1) + '"></span></span></span>' +
          '<span class="chapter-arrow">' + icon('arrow-right') + '</span></button>';
      }).join('') + '</div></div>' +
      '<div class="dash-side-stack"><section class="dash-continue"><p class="eyebrow">CONTINUE / 继续上次学习</p><h3>' + esc(continueLabel) + '</h3>' +
      '<p>' + esc(continueHint) + '。学习记录只保存在当前浏览器，不上传。</p><button class="v2-btn" type="button" data-v2-action="dashboard-continue">' + icon('arrow-right') + '继续</button></section>' +
      '<section class="dash-panel"><div class="dash-panel-head"><div><h3>薄弱点推荐</h3><p>根据自测累计正确率生成</p></div></div>' +
      (weak.length ? '<div class="dash-weak-list">' + weak.map(function (w) {
        return '<button class="dash-weak-item" type="button" data-v2-action="dash-weak" data-kind="' + w.kind + '" data-key="' + esc(w.key) + '"><span>' + esc(w.label) + '</span><b>' + Math.round(w.rate * 100) + '%</b></button>';
      }).join('') + '</div>' : '<div class="weak-empty">完成一次自测后，这里会按章节与知识点给出薄弱项建议。</div>') +
      '<p class="dash-meta">自测题总数 ' + quizTotal + ' · 完成 ' + Object.keys(quizState.perQuestion).length + ' 题去重记录。' +
      (index.progress_file ? ' 题库进度文件：<code class="v2-code">' + esc(index.progress_file) + '</code>' : '') + '</p></section></div></div>';
  }
  function quickCard(iconName, title, desc, action, tone) {
    return '<button class="quick-card ' + (tone || '') + '" type="button" data-v2-action="' + esc(action) + '"><span class="quick-icon">' + icon(iconName) + '</span><strong>' + esc(title) + '</strong><small>' + esc(desc) + '</small></button>';
  }
  async function renderDashboard() {
    if (!ready) return;
    const root = $('dashboard-root');
    root.innerHTML = loadingView('正在整理学习仪表盘…');
    let index;
    try { index = await ensureQuizIndex(); }
    catch (error) {
      root.innerHTML = '<div class="v2-empty"><strong>无法读取自测索引</strong><p>请确认 docs/data/quiz_index.json 存在并部署正确。' + esc(error.message) + '</p></div>';
      return;
    }
    if (currentView !== 'dashboard') return;
    root.innerHTML = dashboardHtml(index);
    animateCounters(root);
    animateProgress(root);
    updateNavCounts();
  }
  async function quickStartQuiz() {
    if (quizSession && !quizSession.finished) {
      go('quiz');
      showToast('已回到进行中的自测。');
      return;
    }
    quizSession = null;
    quizConfig = { chapter: '', cardId: '', types: QUIZ_TYPES.slice(), count: 10, order: 'random', checkMode: 'exam', onlyWrong: false };
    go('quiz');
    await launchQuiz(quizConfig);
  }

  // ---------------------------------------------------------------- bank helpers
  function setBankSelect(id, value) {
    const el = $(id);
    if (!el) return;
    el.value = value === null || value === undefined ? '' : String(value);
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function openBankFilter(filter) {
    go('bank', { keepScroll: false });
    window.setTimeout(function () {
      const allScope = qs('.scope-tab[data-scope="all"]');
      if (allScope && allScope.getAttribute('aria-selected') !== 'true') allScope.click();
      const reset = $('reset-filters');
      if (reset) reset.click();
      if (!filter) return;
      if (Object.prototype.hasOwnProperty.call(filter, 'chapter')) setBankSelect('filter-chapter', filter.chapter);
      if (Object.prototype.hasOwnProperty.call(filter, 'type')) setBankSelect('filter-type', filter.type);
      if (Object.prototype.hasOwnProperty.call(filter, 'tag')) setBankSelect('filter-tag', filter.tag);
      if (Object.prototype.hasOwnProperty.call(filter, 'keyword')) {
        const kw = $('q-kw');
        if (kw) {
          kw.value = filter.keyword;
          kw.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
      const results = $('results');
      if (results) results.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }, 70);
  }
  function jumpToBankQuestion(questionId) {
    openBankFilter({ keyword: questionId });
  }
  function openCardFromBank(tag) {
    go('knowledge');
    window.setTimeout(function () { openCardDetail(tag); }, 60);
  }

  // ---------------------------------------------------------------- quiz: setup
  function quizChaptersWithData(index) {
    return Object.keys(index.by_chapter || {}).map(Number).filter(function (ch) { return index.by_chapter[ch] && index.by_chapter[ch].count > 0; }).sort(function (a, b) { return a - b; });
  }
  function quizCardOptionsHtml(index) {
    const cards = DATA.knowledgeCards && DATA.knowledgeCards.cards ? DATA.knowledgeCards.cards.slice() : [];
    const byCard = index.by_card || {};
    const rows = cards.filter(function (c) { return byCard[c.card_id] && byCard[c.card_id].count > 0; });
    rows.sort(function (a, b) { return (a.chapter - b.chapter) || String(a.card_id).localeCompare(String(b.card_id)); });
    return '<option value="">全部知识点</option>' + rows.map(function (c) {
      return '<option value="' + esc(c.card_id) + '">' + esc(c.card_id + ' · ' + c.title) + '（' + byCard[c.card_id].count + '）</option>';
    }).join('');
  }
  function readQuizConfigFromForm() {
    const types = qsa('input[name="quiz-type"]:checked').map(function (el) { return el.value; });
    const countValue = Number($('quiz-count') && $('quiz-count').value);
    const orderInput = qs('input[name="quiz-order"]:checked');
    const modeInput = qs('input[name="quiz-mode"]:checked');
    return {
      chapter: $('quiz-chapter') ? $('quiz-chapter').value : '',
      cardId: $('quiz-card') ? $('quiz-card').value : '',
      types: types,
      count: clamp(Number.isFinite(countValue) && countValue > 0 ? Math.round(countValue) : 10, 1, 100),
      order: orderInput ? orderInput.value : 'random',
      checkMode: modeInput ? modeInput.value : 'exam',
      onlyWrong: Boolean($('quiz-only-wrong') && $('quiz-only-wrong').checked)
    };
  }
  function estimateQuizPool(cfg, index) {
    let count = 0;
    const typeSet = new Set(cfg.types || []);
    if (!typeSet.size) return 0;
    if (cfg.onlyWrong) {
      Object.keys(quizState.wrong || {}).forEach(function (id) {
        const w = quizState.wrong[id] || {};
        const ch = Number(w.chapter) || chapterFromQuizId(id);
        if (cfg.chapter !== '' && ch !== Number(cfg.chapter)) return;
        if (cfg.cardId) {
          const ids = index.by_card && index.by_card[cfg.cardId] ? index.by_card[cfg.cardId].ids || [] : [];
          if (!ids.includes(id)) return;
        }
        const type = w.type;
        if (type && !typeSet.has(type)) return;
        count += 1;
      });
      return count;
    }
    if (cfg.cardId) {
      const card = index.by_card && index.by_card[cfg.cardId];
      if (!card) return 0;
      if (cfg.chapter !== '') {
        const chIds = (card.ids || []).filter(function (id) { return chapterFromQuizId(id) === Number(cfg.chapter); });
        if (!chIds.length) return 0;
        // 卡片只属于一个章节，类型分布可直接读 by_card.types
        if (chapterFromQuizId((card.ids || [])[0]) !== Number(cfg.chapter)) return 0;
      }
      const types = card.types || {};
      return QUIZ_TYPES.reduce(function (sum, t) { return sum + (typeSet.has(t) ? (Number(types[t]) || 0) : 0); }, 0);
    }
    const chapters = cfg.chapter === '' ? Object.keys(index.by_chapter || {}).map(Number) : [Number(cfg.chapter)];
    chapters.forEach(function (ch) {
      const row = index.by_chapter && index.by_chapter[ch];
      if (!row) return;
      QUIZ_TYPES.forEach(function (t) { if (typeSet.has(t)) count += Number((row.types || {})[t]) || 0; });
    });
    return count;
  }
  function updateQuizEstimate() {
    if (!$('quiz-setup-form')) return;
    quizConfig = readQuizConfigFromForm();
    const index = DATA.quizIndex;
    if (!index) return;
    const estimate = estimateQuizPool(quizConfig, index);
    const el = $('quiz-estimate');
    if (el) el.textContent = String(estimate);
    const status = $('quiz-start-status');
    if (status) {
      status.classList.remove('is-error');
      if (quizConfig.onlyWrong && estimate === 0) status.textContent = '当前筛选下错题本没有可练题目，可先做一轮自测。';
      else if (estimate === 0) status.textContent = '当前条件没有可用题目，请调整章节、知识点或题型。';
      else status.textContent = '将按“' + (quizConfig.order === 'random' ? '随机不重复' : '章节顺序') + '”抽取，实际题量不超过可用题数。';
    }
  }
  function quizSetupHtml(index) {
    const chapters = quizChaptersWithData(index);
    const chapterOptions = '<option value="">全部章节</option>' + chapters.map(function (ch) {
      return '<option value="' + ch + '">' + esc('第 ' + ch + ' 章 · ' + (CHAPTER_TITLES[ch] || '') + '（' + index.by_chapter[ch].count + ' 题）') + '</option>';
    }).join('');
    const mini = Object.keys(index.by_chapter || {}).sort(function (a, b) { return Number(a) - Number(b); }).map(function (key) {
      const row = index.by_chapter[key];
      return '<span><span>' + esc('第' + key + '章') + '</span><b>' + (row.count || 0) + '</b></span>';
    }).join('');
    return viewHead('02', 'AI SELF-TEST', 'AI 自拟随机自测',
      '按章节、知识点与题型抽题，单选 / 多选 / 填空 / 判断自动判分。所有题目均为 AI 自拟自测题，<strong>非原书习题、非原书答案</strong>；不含限时或模拟考。') +
      aiBoundary('自测作答与错题记录保存在当前浏览器；随机抽题按不重复方式组成一轮。') +
      '<div class="quiz-setup-grid"><form class="v2-card quiz-form-card" id="quiz-setup-form" novalidate>' +
      '<h3>设置本轮自测</h3><p>题量不超过可用题数；题号导航与交卷时逐题查看解析。</p>' +
      '<div class="quiz-form-grid">' +
      '<div><label class="v2-label" for="quiz-chapter">章节</label><select class="v2-select" id="quiz-chapter" data-quiz-config>' + chapterOptions + '</select></div>' +
      '<div><label class="v2-label" for="quiz-card">知识点</label><select class="v2-select" id="quiz-card" data-quiz-config>' + quizCardOptionsHtml(index) + '</select></div>' +
      '<div class="wide"><span class="v2-label">题型（至少选一个）</span><div class="quiz-type-checks">' +
      QUIZ_TYPES.map(function (t) {
        return '<label class="quiz-type-check"><input type="checkbox" name="quiz-type" value="' + t + '" data-quiz-config ' + (quizConfig.types.includes(t) ? 'checked' : '') + '> ' + quizTypeLabel(t) + '</label>';
      }).join('') + '</div></div>' +
      '<div><label class="v2-label" for="quiz-count">题量（1–100）</label><input class="v2-input" id="quiz-count" type="number" min="1" max="100" step="1" value="' + esc(quizConfig.count) + '" data-quiz-config inputmode="numeric"></div>' +
      '<div><span class="v2-label">出题顺序</span><div class="quiz-choice-row">' +
      '<label class="quiz-choice"><input type="radio" name="quiz-order" value="random" data-quiz-config ' + (quizConfig.order !== 'sequence' ? 'checked' : '') + '> 随机打乱</label>' +
      '<label class="quiz-choice"><input type="radio" name="quiz-order" value="sequence" data-quiz-config ' + (quizConfig.order === 'sequence' ? 'checked' : '') + '> 按章节顺序</label></div></div>' +
      '<div class="wide"><span class="v2-label">判分模式</span><div class="quiz-choice-row">' +
      '<label class="quiz-choice"><input type="radio" name="quiz-mode" value="exam" data-quiz-config ' + (quizConfig.checkMode !== 'immediate' ? 'checked' : '') + '> 交卷后统一判分</label>' +
      '<label class="quiz-choice"><input type="radio" name="quiz-mode" value="immediate" data-quiz-config ' + (quizConfig.checkMode === 'immediate' ? 'checked' : '') + '> 提交本题即时反馈</label></div></div>' +
      '<div class="wide"><label class="quiz-check-line"><input type="checkbox" id="quiz-only-wrong" data-quiz-config ' + (quizConfig.onlyWrong ? 'checked' : '') + '><span><b>只练错题</b>　只从错题本中按当前章节 / 知识点 / 题型筛选（当前错题 ' + Object.keys(quizState.wrong || {}).length + ' 道）</span></label></div>' +
      '</div>' +
      '<div class="quiz-start-row"><button class="v2-btn primary" id="quiz-start-btn" type="submit">' + icon('play') + '开始自测</button>' +
      '<button class="v2-btn ghost" type="button" data-v2-action="quiz-reset">' + icon('refresh') + '重置条件</button>' +
      '<button class="v2-btn ghost" type="button" data-view="mistakes">' + icon('alert') + '打开错题本</button></div>' +
      '<p class="quiz-start-status" id="quiz-start-status" role="status" aria-live="polite"></p>' +
      '<div class="v2-spacer-top" id="quiz-loading-area" hidden></div>' +
      '</form><aside class="v2-card quiz-summary-card"><p class="v2-eyebrow" style="margin-bottom:5px"><span>POOL</span> 可用题池</p>' +
      '<div class="quiz-summary-number"><span id="quiz-estimate">—</span><small style="font-family:var(--v2-sans);font-size:.75rem;letter-spacing:0;font-weight:400;color:var(--v2-muted)"> 题可抽</small></div>' +
      '<p>当前索引总题数 <strong>' + (Number(index.total) || 0) + '</strong> 题。自测题按章存储，首屏不加载全量题库；开始本轮时只读取涉及的章节。</p>' +
      '<div class="quiz-chapter-mini">' + mini + '</div>' +
      '<p style="margin-top:12px;color:var(--v2-gold-2)">' + esc(index.disclaimer || AI_DISCLAIMER) + '</p>' +
      '<p>快捷键：<code class="v2-code">1–4</code> 选项 · <code class="v2-code">空格</code> 下一题 · <code class="v2-code">F</code> 标记本题（输入框内不触发）。</p>' +
      '</aside></div>';
  }
  async function renderQuizView() {
    if (!ready) return;
    if (quizSession) { renderQuizSession(); return; }
    const root = $('quiz-root');
    root.innerHTML = viewHead('02', 'AI SELF-TEST', 'AI 自拟随机自测', '正在准备自测设置…') + loadingView('正在读取自测索引…');
    let index;
    try {
      const loaded = await Promise.all([ensureQuizIndex(), ensureKnowledgeCards().catch(function () { return null; })]);
      index = loaded[0];
    }
    catch (error) {
      root.innerHTML = viewHead('02', 'AI SELF-TEST', 'AI 自拟随机自测', '自测题数据未能读取。') + errorView(error.message, 'retry-quiz-setup');
      return;
    }
    if (currentView !== 'quiz' || quizSession) return;
    root.innerHTML = quizSetupHtml(index);
    // 表单回填上次配置
    const setVal = function (id, val) { const el = $(id); if (el) el.value = val; };
    setVal('quiz-chapter', quizConfig.chapter || '');
    setVal('quiz-card', quizConfig.cardId || '');
    setVal('quiz-count', quizConfig.count || 10);
    if (quizConfig.chapter && !$('quiz-chapter').querySelector('option[value="' + CSS.escape(String(quizConfig.chapter)) + '"]')) {
      // 选择的章节暂未生成题目，自动回到全部章节
      quizConfig.chapter = '';
      $('quiz-chapter').value = '';
    }
    if (quizConfig.cardId && DATA.knowledgeCards && !$('quiz-card').value) quizConfig.cardId = '';
    updateQuizEstimate();
    if (!DATA.knowledgeCards) {
      ensureKnowledgeCards().then(function () {
        const sel = $('quiz-card');
        if (!sel || currentView !== 'quiz' || quizSession || !DATA.quizIndex) return;
        const val = quizConfig.cardId;
        sel.innerHTML = quizCardOptionsHtml(DATA.quizIndex);
        sel.value = val || '';
        if (sel.value !== val) { quizConfig.cardId = ''; sel.value = ''; }
        updateQuizEstimate();
      }).catch(function () { /* 知识点下拉保持全部知识点即可 */ });
    }
  }
  function showQuizLoading(text, detail) {
    const status = $('quiz-start-status');
    if (status) { status.classList.remove('is-error'); status.textContent = text; }
    const area = $('quiz-loading-area');
    if (area) {
      area.hidden = false;
      area.innerHTML = '<div class="v2-loading-card"><span class="v2-spinner" aria-hidden="true"></span><span>' + esc(detail || text) + '</span></div>' +
        '<div style="display:grid;gap:8px;margin-top:10px"><div class="v2-skeleton" style="height:18px;width:72%"></div><div class="v2-skeleton" style="height:80px"></div><div class="v2-skeleton" style="height:18px;width:45%"></div></div>';
    }
    const btn = $('quiz-start-btn');
    if (btn) btn.disabled = true;
  }
  function hideQuizLoading() {
    const area = $('quiz-loading-area');
    if (area) { area.hidden = true; area.innerHTML = ''; }
    const btn = $('quiz-start-btn');
    if (btn) btn.disabled = false;
  }
  function showQuizSetupError(message) {
    quizLoading = false;
    hideQuizLoading();
    const status = $('quiz-start-status');
    if (status) { status.classList.add('is-error'); status.textContent = message; }
    showToast(message);
  }
  function shuffleInPlace(list) {
    const rnd = function () {
      if (window.crypto && window.crypto.getRandomValues) {
        const buf = new Uint32Array(1); window.crypto.getRandomValues(buf); return buf[0] / 4294967296;
      }
      return Math.random();
    };
    for (let i = list.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rnd() * (i + 1));
      const t = list[i]; list[i] = list[j]; list[j] = t;
    }
    return list;
  }
  async function launchQuiz(config) {
    if (quizLoading) return;
    const cfg = Object.assign({}, config);
    if (!cfg.types || !cfg.types.length) { showQuizSetupError('请至少选择一种题型。'); return; }
    quizLoading = true;
    showQuizLoading('正在载入自测题…', '正在确认可用题池…');
    try {
      const index = await ensureQuizIndex();
      const snapshot = Object.assign({}, index);
      let chapters = [];
      if (cfg.cardId) {
        const info = snapshot.by_card && snapshot.by_card[cfg.cardId];
        if (!info) { showQuizSetupError('所选知识点暂无自测题，请换一个知识点。'); return; }
        chapters = Array.from(new Set((info.ids || []).map(chapterFromQuizId).filter(Boolean)));
        if (cfg.chapter !== '') chapters = chapters.filter(function (ch) { return ch === Number(cfg.chapter); });
      } else if (cfg.chapter !== '') {
        chapters = [Number(cfg.chapter)];
      } else if (cfg.onlyWrong) {
        chapters = Array.from(new Set(Object.keys(quizState.wrong || {}).map(chapterFromQuizId).filter(Boolean)));
      } else {
        chapters = Object.keys(snapshot.by_chapter || {}).map(Number).filter(function (ch) { return snapshot.by_chapter[ch] && snapshot.by_chapter[ch].count > 0; });
      }
      chapters = chapters.filter(function (ch) { return snapshot.by_chapter && snapshot.by_chapter[ch] && snapshot.by_chapter[ch].count > 0; }).sort(function (a, b) { return a - b; });
      if (!chapters.length) {
        showQuizSetupError(cfg.onlyWrong ? '当前筛选下没有错题，先完成一轮自测吧。' : '当前条件下没有可用的自测题，请调整章节、知识点或题型。');
        return;
      }
      const all = [];
      for (let i = 0; i < chapters.length; i += 1) {
        const ch = chapters[i];
        const detail = '正在载入第 ' + ch + ' 章（' + (i + 1) + ' / ' + chapters.length + '）…';
        showQuizLoading('正在按章载入自测题…', detail);
        const list = await loadQuizChapter(ch);
        for (const q of list) all.push(q);
      }
      const typeSet = new Set(cfg.types);
      const wrongSet = cfg.onlyWrong ? new Set(Object.keys(quizState.wrong || {})) : null;
      let pool = all.filter(function (q) {
        if (cfg.chapter !== '' && Number(q.chapter) !== Number(cfg.chapter)) return false;
        if (cfg.cardId && q.knowledge_card_id !== cfg.cardId) return false;
        if (wrongSet && !wrongSet.has(q.id)) return false;
        return typeSet.has(q.type);
      });
      // 去重（相同 ID 只保留一次；题目文件本身应已唯一）
      const seen = new Set();
      pool = pool.filter(function (q) { if (seen.has(q.id)) return false; seen.add(q.id); return true; });
      if (!pool.length) {
        showQuizSetupError(cfg.onlyWrong ? '当前错题本没有符合筛选条件的题目。' : '当前筛选下没有可用题目，请调整条件。');
        return;
      }
      pool.sort(function (a, b) { return (a.chapter - b.chapter) || String(a.id).localeCompare(String(b.id)); });
      if (cfg.order === 'random') shuffleInPlace(pool);
      const count = clamp(Number(cfg.count) || 10, 1, pool.length);
      const chosen = pool.slice(0, count);
      const labelParts = [];
      if (cfg.onlyWrong) labelParts.push('只练错题');
      if (cfg.chapter !== '') labelParts.push(chapterLabel(cfg.chapter));
      if (cfg.cardId) labelParts.push(cfg.cardId);
      labelParts.push(cfg.order === 'random' ? '随机' : '顺序');
      labelParts.push(cfg.checkMode === 'immediate' ? '即时反馈' : '交卷判分');
      createQuizSession(chosen, {
        mode: cfg.checkMode, order: cfg.order, label: labelParts.join(' · '),
        config: Object.assign({}, cfg), source: 'setup'
      });
      quizConfig = Object.assign({}, cfg);
      hideQuizLoading();
      quizLoading = false;
      renderQuizSession();
    } catch (error) {
      quizLoading = false;
      showQuizSetupError('载入自测题失败：' + (error && error.message ? error.message : String(error)));
    }
  }
  function createQuizSession(questions, options) {
    const opts = options || {};
    quizSession = {
      questions: questions.slice(), answers: {}, graded: {}, index: 0,
      mode: opts.mode || 'exam', order: opts.order || 'random', label: opts.label || '自选范围',
      config: opts.config ? Object.assign({}, opts.config) : null,
      source: opts.source || 'setup', startedAt: Date.now(), finished: false, finishedAt: null, result: null
    };
  }
  function startQuizFromForm() {
    const cfg = readQuizConfigFromForm();
    if (!cfg.types.length) { showQuizSetupError('请至少选择一种题型。'); return; }
    quizConfig = cfg;
    launchQuiz(cfg);
  }
  function resetQuizForm() {
    quizConfig = { chapter: '', cardId: '', types: QUIZ_TYPES.slice(), count: 10, order: 'random', checkMode: 'exam', onlyWrong: false };
    renderQuizSetupOnly();
  }
  function renderQuizSetupOnly() {
    // 让“重置条件”保持在同一视图内，不重新加载知识卡下拉。
    if (!DATA.quizIndex) return;
    const root = $('quiz-root');
    root.innerHTML = quizSetupHtml(DATA.quizIndex);
    updateQuizEstimate();
    if (DATA.knowledgeCards) { const sel = $('quiz-card'); if (sel) sel.innerHTML = quizCardOptionsHtml(DATA.quizIndex); }
  }
  async function openQuizWithPrefill(prefill) {
    if (quizSession && !quizSession.finished) { go('quiz'); showToast('已回到进行中的自测。'); return; }
    quizSession = null;
    const ch = prefill && prefill.chapter ? String(prefill.chapter) : '';
    quizConfig = Object.assign({}, quizConfig, {
      chapter: ch, cardId: prefill && prefill.cardId ? prefill.cardId : '', count: (prefill && prefill.count) || 10,
      onlyWrong: Boolean(prefill && prefill.onlyWrong), types: QUIZ_TYPES.slice()
    });
    go('quiz');
  }

  // ---------------------------------------------------------------- quiz: session rendering
  function isAnswered(q, answer) {
    if (!q) return false;
    if (q.type === 'fill') return typeof answer === 'string' && answer.trim().length > 0;
    if (q.type === 'multiple') return Array.isArray(answer) && answer.length > 0;
    return typeof answer === 'string' && answer.length > 0;
  }
  function correctKeySet(q) {
    if (!q) return new Set();
    if (q.type === 'multiple') return new Set(q.answer || []);
    if (q.type === 'single' || q.type === 'judge') return new Set([q.answer]);
    return new Set();
  }
  function normalizeFill(value) {
    let s = String(value === null || value === undefined ? '' : value).normalize('NFKC').toLowerCase().trim();
    s = s.replace(/\s+/g, '').replace(/[−–—]/g, '-');
    s = s.replace(/[。．.]+$/g, '');
    return s;
  }
  function gradeAnswer(q, answer) {
    if (!isAnswered(q, answer)) return false;
    if (q.type === 'fill') {
      const got = normalizeFill(answer);
      return (q.answer || []).some(function (a) { return normalizeFill(a) === got; });
    }
    if (q.type === 'multiple') {
      const want = (q.answer || []).slice().sort();
      const got = (Array.isArray(answer) ? answer : []).slice().sort();
      return want.length === got.length && want.every(function (item, i) { return item === got[i]; });
    }
    return String(answer) === String(q.answer);
  }
  function formatAnswerValue(q, value) {
    if (value === null || value === undefined || (Array.isArray(value) && !value.length) || value === '') return '未作答';
    if (Array.isArray(value)) return value.join('、');
    return String(value);
  }
  function correctAnswerText(q) {
    if (q.type === 'fill') return (q.answer || [])[0] || '';
    if (Array.isArray(q.answer)) return q.answer.join('、');
    return String(q.answer || '');
  }
  function optionsFor(q) {
    if (Array.isArray(q.options)) return q.options;
    if (Array.isArray(q.answer) && q.options && q.options.length) return q.options;
    return [];
  }
  function optionHtml(q, option, answer, graded, reviewMode) {
    const selected = q.type === 'multiple' ? (Array.isArray(answer) && answer.includes(option.key)) : answer === option.key;
    let cls = 'quiz-option';
    if (selected) cls += ' is-selected';
    if (graded) {
      const correct = correctKeySet(q).has(option.key);
      if (correct) cls += ' is-correct';
      else if (selected) cls += ' is-wrong';
      else cls += ' is-dim';
    }
    const disabled = graded ? ' disabled' : '';
    const pressed = selected ? 'true' : 'false';
    const tag = reviewMode ? 'div' : 'button';
    const attrs = reviewMode ? '' : ' type="button" data-quiz-option="' + esc(option.key) + '" aria-pressed="' + pressed + '"' + disabled;
    return '<' + tag + ' class="' + cls + '"' + attrs + '><span class="quiz-option-key">' + esc(option.key) + '</span><span class="quiz-option-text">' + esc(option.text) + '</span></' + tag + '>';
  }
  function quizFeedbackHtml(q, graded) {
    if (!graded) return '';
    const cls = graded.unanswered ? 'unanswered' : (graded.correct ? 'is-correct' : 'is-wrong');
    const title = graded.unanswered ? '未作答' : (graded.correct ? '回答正确' : '回答错误');
    const your = graded.unanswered ? '未作答' : formatAnswerValue(q, graded.userAnswer);
    return '<div class="quiz-feedback ' + cls + '"><div class="quiz-feedback-title">' + icon(graded.correct ? 'check' : 'alert') + title + '</div>' +
      '<p class="quiz-answer-line">你的答案：<b>' + esc(your) + '</b>　正确答案：<b>' + esc(correctAnswerText(q)) + '</b></p>' +
      '<p class="quiz-explanation"><strong>AI 自拟解析：</strong>' + esc(q.explanation) + '</p></div>';
  }
  function quizQuestionStageHtml(q, direction) {
    const s = quizSession;
    const graded = s.graded[q.id];
    const answer = s.answers[q.id];
    const flagged = Boolean(quizState.flagged && quizState.flagged[q.id]);
    const opts = optionsFor(q);
    const optionsHtml = q.type === 'fill' ? '' : '<div class="quiz-options" role="group" aria-label="题目选项">' +
      opts.map(function (o) { return optionHtml(q, o, answer, Boolean(graded), false); }).join('') + '</div>';
    const fillCls = graded ? (graded.correct ? ' quiz-fill-is-ok' : ' quiz-fill-is-wrong') : '';
    const fillHtml = q.type === 'fill'
      ? '<div class="quiz-fill-row"><label class="sr-only" for="quiz-fill-input">填空题答案</label><input class="v2-input' + fillCls + '" id="quiz-fill-input" type="text" value="' + esc(answer || '') + '" placeholder="在此填写答案" autocomplete="off" spellcheck="false"' + (graded ? ' disabled' : '') + '><p class="quiz-fill-hint">' + (s.mode === 'immediate' ? '输入后按 Enter 或点击“提交本题”判分；' : '') + '判定会忽略大小写与多余空格，接受常见等价写法。</p></div>'
      : '';
    return '<article class="quiz-question-card' + (direction === 'next' ? ' slide-next' : direction === 'prev' ? ' slide-prev' : '') + '" data-quiz-qid="' + esc(q.id) + '">' +
      '<div class="quiz-question-top"><span class="quiz-question-index">Q' + pad2(s.index + 1) + ' / ' + s.questions.length + '</span>' +
      '<span class="v2-badge accent">' + quizTypeLabel(q.type) + '</span><span class="v2-badge muted">' + esc(q.difficulty || '基础') + '</span>' +
      '<span class="v2-badge">' + esc(q.knowledge_card_id) + ' · ' + esc(cardTitle(q.knowledge_card_id)) + '</span>' +
      '<div class="quiz-question-tools"><button class="quiz-flag-btn' + (flagged ? ' is-on' : '') + '" type="button" data-v2-action="quiz-flag" aria-pressed="' + (flagged ? 'true' : 'false') + '" title="标记本题（F）">' + icon('flag') + (flagged ? '已标记' : '标记') + '</button></div></div>' +
      '<div class="quiz-stem">' + esc(q.stem) + '</div>' + optionsHtml + fillHtml + quizFeedbackHtml(q, graded) +
      '</article>' +
      '<div class="quiz-controls"><div><button class="v2-btn" type="button" data-v2-action="quiz-prev"' + (s.index === 0 ? ' disabled' : '') + '>' + icon('arrow-left') + '上一题</button>' +
      '<button class="v2-btn" type="button" data-v2-action="quiz-next"' + (s.index === s.questions.length - 1 ? ' disabled' : '') + '>下一题' + icon('arrow-right') + '</button></div>' +
      '<div>' + (s.mode === 'immediate' && !graded ? '<button class="v2-btn primary" type="button" data-v2-action="quiz-check">' + icon('check') + '提交本题</button>' : '') + '</div></div>';
  }
  function navButtonState(q, idx) {
    const s = quizSession;
    const graded = s.graded[q.id];
    let cls = 'quiz-nav-btn';
    if (idx === s.index) cls += ' is-current';
    if (s.finished) {
      if (graded) cls += graded.unanswered ? ' is-wrong' : (graded.correct ? ' is-correct' : ' is-wrong');
    } else if (s.mode === 'immediate' && graded) {
      cls += graded.correct ? ' is-correct' : ' is-wrong';
    } else if (isAnswered(q, s.answers[q.id])) {
      cls += ' is-answered';
    }
    if (quizState.flagged && quizState.flagged[q.id]) cls += ' is-flagged';
    return cls;
  }
  function quizNavHtml() {
    return quizSession.questions.map(function (q, idx) {
      return '<button class="' + navButtonState(q, idx) + '" type="button" data-v2-action="quiz-goto" data-index="' + idx + '" aria-label="第 ' + (idx + 1) + ' 题" title="第 ' + (idx + 1) + ' 题">' + (idx + 1) + '</button>';
    }).join('');
  }
  function quizReviewHtml() {
    const s = quizSession;
    const r = s.result || { correct: 0, wrong: 0, unanswered: 0, total: s.questions.length, score: 0 };
    return '<div class="quiz-review-head"><div><h3>逐题回顾</h3><p class="v2-muted v2-small" style="margin:4px 0 0">正确 ' + r.correct + ' 题 · 错误 ' + r.wrong + ' 题 · 未作答 ' + r.unanswered + ' 题 · 得分 ' + r.score.toFixed(1) + ' / 100</p></div>' +
      '<div class="quiz-session-actions"><button class="v2-btn small" type="button" data-v2-action="quiz-print-questions">' + icon('print') + '打印题目卷</button><button class="v2-btn small" type="button" data-v2-action="quiz-print-answers">' + icon('print') + '打印答案卷</button>' +
      (r.wrong > 0 ? '<button class="v2-btn small gold" type="button" data-v2-action="quiz-retry-wrong">' + icon('refresh') + '重做本次错题</button>' : '') +
      '<button class="v2-btn small ghost" type="button" data-v2-action="quiz-new">' + icon('arrow-left') + '返回自测设置</button></div></div>' +
      '<div class="quiz-review-list v2-stagger">' + s.questions.map(function (q, idx) {
        const graded = s.graded[q.id] || { correct: false, unanswered: true, userAnswer: null };
        const status = graded.unanswered ? 'is-unanswered' : (graded.correct ? 'is-correct' : 'is-wrong');
        const badge = graded.unanswered ? '<span class="v2-badge gold">未作答</span>' : (graded.correct ? '<span class="v2-badge success">回答正确</span>' : '<span class="v2-badge danger">回答错误</span>');
        const opts = optionsFor(q);
        const optsHtml = q.type === 'fill' ? '' : '<div class="quiz-options" role="group" aria-label="回顾选项">' + opts.map(function (o) { return optionHtml(q, o, graded.userAnswer, true, true); }).join('') + '</div>';
        const wrongRow = quizState.wrong && quizState.wrong[q.id];
        return '<article class="quiz-review-card ' + status + '" style="--i:' + Math.min(idx, 12) + '"><div class="quiz-review-top"><span class="quiz-question-index">Q' + pad2(idx + 1) + '</span>' + badge +
          '<span class="v2-badge accent">' + quizTypeLabel(q.type) + '</span><span class="v2-badge muted">' + esc(q.difficulty || '基础') + '</span>' +
          '<span class="v2-badge">' + esc(q.knowledge_card_id) + ' · ' + esc(cardTitle(q.knowledge_card_id)) + '</span></div>' +
          '<div class="quiz-stem">' + esc(q.stem) + '</div>' + optsHtml + quizFeedbackHtml(q, graded) +
          '<div class="quiz-review-foot">' + (q.type === 'fill' ? '<span class="v2-badge muted">标准答案：' + esc(correctAnswerText(q)) + '</span>' : '') +
          '<button class="v2-btn small ghost" type="button" data-open-card="' + esc(q.knowledge_card_id) + '">' + icon('bulb') + '查看知识卡</button>' +
          (wrongRow ? '<button class="v2-btn small outline-danger" type="button" data-v2-action="mistake-remove" data-id="' + esc(q.id) + '">' + icon('check') + '移出错题本</button>' : '') +
          '</div></article>';
      }).join('') + '</div>';
  }
  function quizSessionHtml(direction) {
    const s = quizSession;
    const total = s.questions.length;
    const q = s.questions[s.index];
    const answeredCount = s.questions.filter(function (item) { return isAnswered(item, s.answers[item.id]); }).length;
    const gradedCount = Object.keys(s.graded).length;
    const top = viewHead('02', 'AI SELF-TEST', 'AI 自拟随机自测',
      '本页为 AI 自拟自测区，允许显示答案与简短解析，用于自动判分与错题回顾；<strong>非原书习题、非原书答案</strong>。') +
      aiBoundary('本轮：' + esc(s.label) + ' · ' + (s.mode === 'immediate' ? '提交本题即时反馈' : '交卷后统一判分') + ' · 随机抽题同一轮不重复。');
    if (s.finished) {
      return top + '<div class="quiz-session-head"><div class="quiz-session-title"><h3>' + esc(s.label) + '</h3><span class="v2-badge accent">已交卷</span><span class="v2-badge muted">' + total + ' 题</span>' +
        '<span class="v2-badge muted">' + (s.mode === 'immediate' ? '即时反馈' : '交卷判分') + '</span></div><div class="quiz-session-actions">' +
        '<button class="v2-btn small" type="button" data-v2-action="quiz-print-questions">' + icon('print') + '打印题目卷</button>' +
        '<button class="v2-btn small" type="button" data-v2-action="quiz-print-answers">' + icon('print') + '打印答案卷</button>' +
        '<button class="v2-btn small ghost" type="button" data-v2-action="quiz-new">' + icon('refresh') + '换一组</button></div></div>' + quizReviewHtml();
    }
    return top + '<div class="quiz-session-head"><div class="quiz-session-title"><h3>' + esc(s.label) + '</h3>' +
      '<span class="v2-badge accent">' + (s.mode === 'immediate' ? '即时反馈' : '交卷判分') + '</span><span class="v2-badge muted">' + total + ' 题</span>' +
      '<span class="v2-badge muted">' + esc(s.order === 'random' ? '随机不重复' : '章节顺序') + '</span></div>' +
      '<div class="quiz-session-actions"><button class="v2-btn small" type="button" data-v2-action="quiz-print-questions">' + icon('print') + '题目卷</button>' +
      '<button class="v2-btn small" type="button" data-v2-action="quiz-print-answers">' + icon('print') + '答案卷</button>' +
      '<button class="v2-btn small ghost" type="button" data-v2-action="quiz-new">返回设置</button>' +
      '<button class="v2-btn small primary" type="button" data-v2-action="quiz-submit">' + icon('check') + '交卷</button></div></div>' +
      '<div class="quiz-progress-row"><span id="quiz-progress-index">第 ' + (s.index + 1) + ' / ' + total + ' 题</span><span id="quiz-progress-count">' + answeredCount + ' / ' + total + ' 已答' + (s.mode === 'immediate' ? ' · ' + gradedCount + ' 已判' : '') + '</span></div>' +
      '<div class="quiz-progress-track"><span id="quiz-progress-bar" style="width:' + (total ? (answeredCount / total * 100).toFixed(1) : 0) + '%"></span></div>' +
      '<div class="quiz-active-grid"><aside class="quiz-nav-panel" aria-label="题号导航"><h3>题号导航</h3><p>点击题号跳题；标记题会在角上显示金色小点。</p>' +
      '<div class="quiz-nav-grid" id="quiz-nav-grid">' + quizNavHtml() + '</div>' +
      '<div class="quiz-nav-legend"><span><i></i>未答</span><span><i class="answered"></i>已答</span><span><i class="correct"></i>对</span><span><i class="wrong"></i>错</span></div></aside>' +
      '<div class="quiz-stage" id="quiz-stage">' + quizQuestionStageHtml(q, direction) + '</div></div>';
  }
  function renderQuizSession(direction) {
    if (!quizSession) return;
    const root = $('quiz-root');
    root.innerHTML = quizSessionHtml(direction);
    const s = quizSession;
    if (!s.finished) {
      // 选择题/填空题从状态回填后，把焦点还给当前题；不抢走正在输入的焦点。
      const stage = $('quiz-stage');
      if (stage) stage.dataset.qid = s.questions[s.index].id;
    }
  }
  function updateQuizProgressUi() {
    const s = quizSession;
    if (!s || s.finished) return;
    const total = s.questions.length;
    const q = s.questions[s.index];
    const answeredCount = s.questions.filter(function (item) { return isAnswered(item, s.answers[item.id]); }).length;
    const gradedCount = Object.keys(s.graded).length;
    const bar = $('quiz-progress-bar');
    if (bar) bar.style.width = (total ? (answeredCount / total * 100).toFixed(1) : 0) + '%';
    const count = $('quiz-progress-count');
    if (count) count.textContent = answeredCount + ' / ' + total + ' 已答' + (s.mode === 'immediate' ? ' · ' + gradedCount + ' 已判' : '');
    const nav = $('quiz-nav-grid');
    if (nav) {
      s.questions.forEach(function (item, idx) {
        const btn = nav.children[idx];
        if (btn) btn.className = navButtonState(item, idx);
      });
    }
    // 同步当前题选项按钮的选中样式（不重建 DOM，避免点击闪烁）
    if (q.type !== 'fill') {
      const answer = s.answers[q.id];
      const graded = s.graded[q.id];
      qsa('.quiz-option[data-quiz-option]').forEach(function (btn) {
        const key = btn.getAttribute('data-quiz-option');
        const selected = q.type === 'multiple' ? (Array.isArray(answer) && answer.includes(key)) : answer === key;
        if (graded) return;
        btn.classList.toggle('is-selected', Boolean(selected));
        btn.setAttribute('aria-pressed', selected ? 'true' : 'false');
      });
    }
  }
  function handleOptionKey(key) {
    const s = quizSession;
    if (!s || s.finished) return;
    const q = s.questions[s.index];
    if (!q || q.type === 'fill') return;
    if (s.graded[q.id]) return;
    let answer;
    if (q.type === 'multiple') {
      const arr = Array.isArray(s.answers[q.id]) ? s.answers[q.id].slice() : [];
      const pos = arr.indexOf(key);
      if (pos >= 0) arr.splice(pos, 1); else arr.push(key);
      arr.sort();
      answer = arr;
      if (!arr.length) delete s.answers[q.id]; else s.answers[q.id] = arr;
    } else {
      s.answers[q.id] = key;
    }
    updateQuizProgressUi();
  }
  function handleOptionIndex(index) {
    const s = quizSession;
    if (!s) return;
    const q = s.questions[s.index];
    const opts = optionsFor(q);
    if (index < 0 || index >= opts.length) return;
    handleOptionKey(opts[index].key);
  }
  function moveQuiz(delta) {
    const s = quizSession;
    if (!s || s.finished) return;
    const next = s.index + delta;
    if (next < 0) return;
    if (next >= s.questions.length) { showToast('已经是最后一题；点击“交卷”查看结果。'); return; }
    s.index = next;
    renderQuizSession(delta > 0 ? 'next' : 'prev');
  }
  function gotoQuiz(index) {
    const s = quizSession;
    if (!s || s.finished) return;
    if (!Number.isInteger(index) || index < 0 || index >= s.questions.length || index === s.index) return;
    const dir = index > s.index ? 'next' : 'prev';
    s.index = index;
    renderQuizSession(dir);
  }
  function quizAnswerPayload(q, value) {
    if (q.type === 'fill') return value;
    return value;
  }
  function recordQuizResult(q, correct, userAnswer) {
    const now = new Date().toISOString();
    quizState.stats.attempts = (Number(quizState.stats.attempts) || 0) + 1;
    if (correct) quizState.stats.correct = (Number(quizState.stats.correct) || 0) + 1;
    const old = quizState.perQuestion[q.id] || { attempts: 0, correct: 0 };
    const c = cardById(q.knowledge_card_id);
    quizState.perQuestion[q.id] = Object.assign({}, old, {
      attempts: (Number(old.attempts) || 0) + 1,
      correct: (Number(old.correct) || 0) + (correct ? 1 : 0),
      lastCorrect: Boolean(correct), lastAt: now, lastSelected: userAnswer,
      chapter: Number(q.chapter), cardId: q.knowledge_card_id,
      cardTitle: c ? c.title : (old.cardTitle || ''),
      type: q.type
    });
    if (!correct) {
      const w = quizState.wrong[q.id] || { wrongCount: 0 };
      quizState.wrong[q.id] = Object.assign({}, w, {
        wrongCount: (Number(w.wrongCount) || 0) + 1, lastWrongAt: now, lastSelected: userAnswer,
        chapter: Number(q.chapter), cardId: q.knowledge_card_id, type: q.type
      });
    }
    saveQuizState();
    updateNavCounts();
  }
  function checkCurrentAnswer() {
    const s = quizSession;
    if (!s || s.finished) return;
    if (s.mode !== 'immediate') { showToast('当前为交卷判分模式，点击“交卷”后统一判分。'); return; }
    const q = s.questions[s.index];
    if (s.graded[q.id]) return;
    const answer = s.answers[q.id];
    if (!isAnswered(q, answer)) { showToast('请先作答本题，再提交。'); return; }
    const correct = gradeAnswer(q, answer);
    s.graded[q.id] = { correct: correct, userAnswer: answer, unanswered: false };
    recordQuizResult(q, correct, answer);
    renderQuizSession();
  }
  function quizResultOf(s) {
    const total = s.questions.length;
    let correct = 0, wrong = 0, unanswered = 0, answered = 0;
    s.questions.forEach(function (q) {
      const g = s.graded[q.id];
      if (!g) { unanswered += 1; return; }
      if (g.unanswered) { unanswered += 1; return; }
      answered += 1;
      if (g.correct) correct += 1; else wrong += 1;
    });
    return { total: total, correct: correct, wrong: wrong, unanswered: unanswered, answered: answered, score: total ? (correct / total) * 100 : 0 };
  }
  async function submitQuiz() {
    const s = quizSession;
    if (!s || s.finished) return;
    const unansweredBefore = s.questions.filter(function (q) { return !isAnswered(q, s.answers[q.id]) && !s.graded[q.id]; }).length;
    const ok = await askConfirm({
      title: '确认交卷？',
      message: unansweredBefore > 0
        ? '还有 ' + unansweredBefore + ' 题未作答。未作答题会按 0 分计入总分，但不计入错题本。确定交卷吗？'
        : '交卷后将显示逐题对错、正确答案与简短解析，并记录本轮自测统计。',
      okText: unansweredBefore > 0 ? '仍然交卷' : '交卷并查看结果'
    });
    if (!ok || !quizSession) return;
    const s2 = quizSession;
    s2.questions.forEach(function (q) {
      if (s2.graded[q.id]) return;
      const answer = s2.answers[q.id];
      if (isAnswered(q, answer)) {
        const correct = gradeAnswer(q, answer);
        s2.graded[q.id] = { correct: correct, userAnswer: answer, unanswered: false };
        recordQuizResult(q, correct, answer);
      } else {
        s2.graded[q.id] = { correct: false, userAnswer: null, unanswered: true };
      }
    });
    s2.finished = true;
    s2.finishedAt = new Date().toISOString();
    s2.result = quizResultOf(s2);
    quizState.stats.sessions = (Number(quizState.stats.sessions) || 0) + 1;
    quizState.history = (quizState.history || []).concat([{
      at: s2.finishedAt, total: s2.result.total, correct: s2.result.correct, wrong: s2.result.wrong,
      unanswered: s2.result.unanswered, score: s2.result.score, mode: s2.mode, label: s2.label
    }]).slice(-20);
    saveQuizState();
    updateNavCounts();
    renderQuizSession();
    openQuizResultDialog();
  }
  function openQuizResultDialog() {
    const s = quizSession;
    if (!s || !s.result) return;
    const r = s.result;
    const body = '<div class="quiz-result"><div class="quiz-result-score" data-pct="' + r.score.toFixed(1) + '" style="--score:0"><div><strong>' + r.score.toFixed(1) + '</strong><span>分 / 100</span></div></div>' +
      '<p class="v2-muted" style="margin:0">共 ' + r.total + ' 题 · 正确率 ' + r.score.toFixed(1) + '% · 本轮按未作答计 0 分</p>' +
      '<div class="quiz-result-grid"><div class="quiz-result-stat"><strong>' + r.correct + '</strong><span>正确</span></div><div class="quiz-result-stat"><strong>' + r.wrong + '</strong><span>错误</span></div>' +
      '<div class="quiz-result-stat"><strong>' + r.unanswered + '</strong><span>未作答</span></div><div class="quiz-result-stat"><strong>' + r.answered + '</strong><span>已作答</span></div></div>' +
      '<div class="quiz-result-actions"><button class="v2-btn primary" type="button" data-v2-action="quiz-review-scroll">' + icon('check') + '查看逐题回顾</button>' +
      (r.wrong > 0 ? '<button class="v2-btn" type="button" data-v2-action="quiz-retry-wrong">' + icon('refresh') + '重做本次错题</button>' : '') +
      '<button class="v2-btn ghost" type="button" data-v2-action="quiz-new">返回自测设置</button></div>' +
      '<p class="v2-meta" style="margin-top:10px;color:var(--v2-faint);font-size:.72rem">' + esc(AI_DISCLAIMER) + '</p></div>';
    openV2Modal({ kicker: 'AI SELF-TEST RESULT', title: '本轮自测结果', body: body });
    const score = qs('.quiz-result-score');
    if (score) window.requestAnimationFrame(function () { score.style.setProperty('--score', String(r.score)); });
  }
  async function retryWrongFromSession() {
    const s = quizSession;
    if (!s) return;
    const wrong = s.questions.filter(function (q) { const g = s.graded[q.id]; return g && !g.correct && !g.unanswered; });
    if (!wrong.length) { showToast('本轮没有可重做的作答错题。'); return; }
    closeV2Modal();
    const config = s.config ? Object.assign({}, s.config) : null;
    createQuizSession(wrong, { mode: s.mode === 'immediate' ? 'immediate' : 'exam', order: 'sequence', label: '重做本次错题 · ' + wrong.length + ' 题', config: config, source: 'retry' });
    renderQuizSession();
    showToast('已开始重做本次 ' + wrong.length + ' 道错题。');
  }
  async function leaveQuizToSetup() {
    const s = quizSession;
    if (s && !s.finished && Object.keys(s.answers).length > 0) {
      const ok = await askConfirm({ title: '放弃本轮自测？', message: '当前自测尚未交卷。返回设置会结束本轮，已作答内容将丢失；即时反馈模式下已判分的题目记录会保留。', okText: '放弃并返回', danger: true });
      if (!ok) return;
    }
    closeV2Modal();
    quizSession = null;
    renderQuizView();
  }
  function toggleFlagCurrent() {
    const s = quizSession;
    if (!s || s.finished) return;
    const q = s.questions[s.index];
    if (!quizState.flagged || typeof quizState.flagged !== 'object') quizState.flagged = {};
    if (quizState.flagged[q.id]) { delete quizState.flagged[q.id]; showToast('已取消标记本题。'); }
    else { quizState.flagged[q.id] = new Date().toISOString(); showToast('已标记本题，稍后可在题号导航中看到金点。'); }
    saveQuizState();
    renderQuizSession();
  }
  function printQuizSheet(withAnswers) {
    const s = quizSession;
    if (!s) { showToast('请先开始一轮自测，再打印题目卷或答案卷。'); return; }
    const now = new Date();
    const title = withAnswers ? 'AI 自拟自测答案卷（非原书答案）' : 'AI 自拟自测题目卷（非原书习题）';
    const intro = withAnswers
      ? '本答案卷仅包含本轮 AI 自拟自测题的参考答案与简短解析，用于自测后的复盘；不是原书习题答案。'
      : '本题目卷仅包含本轮 AI 自拟自测题，不含答案与解析。题目为 AI 自拟辅助学习内容，非原书习题；建议先独立完成，再用答案卷复盘。';
    const items = s.questions.map(function (q, idx) {
      const opts = optionsFor(q);
      const optionHtml = opts.length ? '<ol class="v2-print-options" type="A">' + opts.map(function (o) { return '<li>' + esc(o.text) + '</li>'; }).join('') + '</ol>' : '';
      let answerHtml = '';
      if (withAnswers) {
        answerHtml = '<div class="v2-print-answer"><strong>参考答案：</strong>' + esc(correctAnswerText(q)) +
          '<p><strong>AI 自拟解析：</strong>' + esc(q.explanation) + '</p></div>';
      }
      return '<div class="v2-print-item"><div class="v2-print-item-head"><strong>第 ' + (idx + 1) + ' 题 · ' + esc(quizTypeLabel(q.type)) + '</strong><span>' + esc(q.knowledge_card_id) + ' · ' + esc(q.difficulty) + ' · ' + esc(q.id) + '</span></div>' +
        '<p class="v2-print-stem">' + esc(q.stem) + '</p>' + optionHtml + (q.type === 'fill' && !withAnswers ? '<p class="v2-print-meta">答：________________________________</p>' : '') + answerHtml + '</div>';
    }).join('');
    const html = '<div class="v2-print-sheet"><p class="v2-print-overline">MODIAN LEARNING ASSISTANT · AI SELF-TEST</p><h1>' + esc(title) + '</h1>' +
      '<p class="v2-print-meta">范围：' + esc(s.label) + ' · 共 ' + s.questions.length + ' 题 · 判分模式：' + (s.mode === 'immediate' ? '即时反馈' : '交卷判分') + ' · 生成时间：' + esc(formatDateTime(now)) + '</p>' +
      '<div class="v2-print-notice">' + esc(AI_DISCLAIMER) + ' ' + esc(intro) + '</div>' + items +
      '<div class="v2-print-footer">本打印稿仅用于个人学习：AI 自拟自测题与解析不冒充原书题目或原书答案；原书内容版权归原作者与出版方所有。</div></div>';
    const area = $('print-area');
    if (!area) return;
    area.innerHTML = html;
    area.setAttribute('aria-hidden', 'false');
    window.print();
  }

  // ---------------------------------------------------------------- mistakes
  async function renderMistakesView() {
    if (!ready) return;
    const root = $('mistakes-root');
    root.innerHTML = viewHead('03', 'MISTAKE NOTEBOOK', '错题本与薄弱点', '正在读取本地错题记录…') + loadingView('正在整理错题…');
    const wrongIds = Object.keys(quizState.wrong || {});
    let index;
    try { index = await ensureQuizIndex(); } catch (error) { index = null; }
    // 错题本只需要读取出现错题的章节，不加载全部自测题。
    if (wrongIds.length) {
      const chapters = Array.from(new Set(wrongIds.map(chapterFromQuizId).filter(Boolean)));
      try { await Promise.all(chapters.map(loadQuizChapter)); }
      catch (error) { root.innerHTML = viewHead('03', 'MISTAKE NOTEBOOK', '错题本与薄弱点', '读取错题题面失败。') + errorView(error.message, 'retry-mistakes'); return; }
    }
    try { await ensureKnowledgeCards(); } catch (error) { /* 没有知识卡标题也不影响错题判分记录 */ }
    if (currentView !== 'mistakes') return;
    const allWrong = wrongIds.map(function (id) {
      const q = questionFromCache(id);
      const entry = quizState.wrong[id] || {};
      if (!q) return null;
      return { q: q, entry: entry };
    }).filter(Boolean);
    const chapterCounts = {};
    const cardCounts = {};
    allWrong.forEach(function (item) {
      const ch = Number(item.q.chapter);
      chapterCounts[ch] = (chapterCounts[ch] || 0) + 1;
      const card = item.q.knowledge_card_id || '未知';
      cardCounts[card] = (cardCounts[card] || 0) + 1;
    });
    const filteredWrong = mistakeState.filterChapter === '' ? allWrong : allWrong.filter(function (item) { return String(item.q.chapter) === String(mistakeState.filterChapter); });
    const chapterKeys = Object.keys(chapterCounts).map(Number).sort(function (a, b) { return a - b; });
    const maxChapter = Math.max(1, ...chapterKeys.map(function (ch) { return chapterCounts[ch]; }));
    const cardKeys = Object.keys(cardCounts).sort(function (a, b) { return cardCounts[b] - cardCounts[a] || String(a).localeCompare(String(b)); });
    const maxCard = Math.max(1, ...cardKeys.map(function (k) { return cardCounts[k]; }));
    const weak = computeWeakPoints(5);
    const totalAttempts = Number(quizState.stats.attempts) || 0;
    const accuracy = totalAttempts ? (quizState.stats.correct / totalAttempts) * 100 : 0;
    const filterOptions = '<option value="">全部章节</option>' + chapterKeys.map(function (ch) {
      return '<option value="' + ch + '"' + (String(mistakeState.filterChapter) === String(ch) ? ' selected' : '') + '>' + esc(chapterDisplay(ch)) + '（' + chapterCounts[ch] + '）</option>';
    }).join('');
    const chapterStatsHtml = chapterKeys.length
      ? '<div class="weak-list">' + chapterKeys.map(function (ch) {
        const count = chapterCounts[ch];
        return '<div class="weak-row"><span class="weak-row-name">' + esc(chapterDisplay(ch)) + '</span><span class="chapter-bar"><span style="width:' + (count / maxChapter * 100).toFixed(1) + '%"></span></span><span class="weak-row-pct">' + count + ' 题</span></div>';
      }).join('') + '</div>'
      : '<div class="weak-empty">暂无错题分布。做错的自测题会自动加入错题本。</div>';
    const cardStatsHtml = cardKeys.length
      ? '<div class="weak-list">' + cardKeys.slice(0, 12).map(function (cardId) {
        const count = cardCounts[cardId];
        return '<div class="weak-row"><span class="weak-row-name">' + esc(cardId + ' · ' + cardTitle(cardId)) + '</span><span class="chapter-bar quiz"><span style="width:' + (count / maxCard * 100).toFixed(1) + '%"></span></span><span class="weak-row-pct">' + count + ' 题</span></div>';
      }).join('') + '</div>'
      : '<div class="weak-empty">暂无知识点错题统计。</div>';
    const weakHtml = weak.length
      ? '<div class="weak-list">' + weak.map(function (w) {
        return '<div class="weak-row"><span class="weak-row-name">' + esc(w.label) + '</span><span class="chapter-bar quiz"><span style="width:' + Math.round(w.rate * 100) + '%"></span></span><span class="weak-row-pct">' + Math.round(w.rate * 100) + '%</span></div>';
      }).join('') + '</div>'
      : '<div class="weak-empty">完成更多自测后，这里会根据章节与知识点正确率给出薄弱点建议。</div>';
    const cardsHtml = filteredWrong.length ? '<div class="mistake-grid">' + filteredWrong.map(function (item, idx) {
      const q = item.q, entry = item.entry;
      const opts = optionsFor(q);
      const correctSet = correctKeySet(q);
      const optsHtml = q.type === 'fill' ? '' : '<ul class="mistake-options">' + opts.map(function (o) {
        return '<li' + (correctSet.has(o.key) ? ' class="is-correct"' : '') + '>' + esc(o.key) + '. ' + esc(o.text) + '</li>';
      }).join('') + '</ul>';
      return '<article class="mistake-card" id="mistake-' + esc(q.id) + '"><div class="mistake-card-head"><span class="v2-badge accent">' + esc(q.knowledge_card_id) + '</span>' +
        '<span class="v2-badge muted">' + esc(chapterLabel(q.chapter)) + '</span><span class="v2-badge">' + quizTypeLabel(q.type) + '</span>' +
        '<span class="v2-badge danger">错 ' + (Number(entry.wrongCount) || 1) + ' 次</span></div>' +
        '<h3 class="mistake-card-title">' + esc(q.stem) + '</h3>' + optsHtml +
        '<div class="mistake-answer"><strong>正确答案：' + esc(correctAnswerText(q)) + '</strong><p><strong>AI 自拟解析：</strong>' + esc(q.explanation) + '</p></div>' +
        '<div class="mistake-card-foot"><span class="v2-badge muted">' + esc(q.id) + '</span>' +
        '<button class="v2-btn small outline-danger" type="button" data-v2-action="mistake-remove" data-id="' + esc(q.id) + '">' + icon('check') + '移出错题本</button>' +
        '<button class="v2-btn small" type="button" data-v2-action="mistake-retry" data-id="' + esc(q.id) + '">' + icon('refresh') + '重练本题</button>' +
        '<button class="v2-btn small ghost" type="button" data-open-card="' + esc(q.knowledge_card_id) + '">' + icon('bulb') + '知识卡</button></div></article>';
    }).join('') + '</div>' : '<div class="v2-empty"><strong>' + (allWrong.length ? '当前章节没有错题' : '错题本还是空的') + '</strong><p>' + (allWrong.length ? '换一个章节筛选，或取消章节筛选查看全部错题。' : '开始一轮 AI 自拟自测，答错的题会自动进入错题本；也可以到“AI 随机自测”中只练错题。') + '</p>' +
      '<div class="v2-spacer-top"><button class="v2-btn primary" type="button" data-v2-action="mistake-start-quiz">' + icon('play') + '开始随机自测</button></div></div>';
    root.innerHTML = viewHead('03', 'MISTAKE NOTEBOOK', '错题本与薄弱点',
      '错题按章节与知识点统计，支持移除、重练、打印与导出。错题来自 <strong>AI 自拟自测</strong>，不是原书习题；这里显示的答案与解析仅用于自测复盘。') +
      aiBoundary('错题记录保存在当前浏览器的 <code class="v2-code">' + esc(KEYS.quiz) + '</code>；原题区不读取这些答案。') +
      '<div class="mistake-summary-grid"><div class="mistake-stat"><span>错题总数</span><strong>' + allWrong.length + '</strong></div>' +
      '<div class="mistake-stat"><span>覆盖章节</span><strong>' + chapterKeys.length + '</strong></div>' +
      '<div class="mistake-stat"><span>覆盖知识点</span><strong>' + cardKeys.length + '</strong></div>' +
      '<div class="mistake-stat"><span>自测累计正确率</span><strong>' + accuracy.toFixed(1) + '%</strong></div></div>' +
      '<div class="mistake-toolbar"><label class="sr-only" for="mistake-chapter">按章节筛选错题</label><select class="v2-select" id="mistake-chapter">' + filterOptions + '</select>' +
      '<button class="v2-btn small primary" type="button" data-v2-action="mistake-retry-all" ' + (filteredWrong.length ? '' : 'disabled') + '>' + icon('refresh') + '重练当前错题</button>' +
      '<button class="v2-btn small" type="button" data-v2-action="mistake-print" ' + (filteredWrong.length ? '' : 'disabled') + '>' + icon('print') + '打印错题</button>' +
      '<button class="v2-btn small" type="button" data-v2-action="mistake-export-json" ' + (filteredWrong.length ? '' : 'disabled') + '>' + icon('download') + '导出 JSON</button>' +
      '<button class="v2-btn small" type="button" data-v2-action="mistake-export-csv" ' + (filteredWrong.length ? '' : 'disabled') + '>' + icon('download') + '导出 CSV</button>' +
      '<span class="spacer"></span><button class="v2-btn small outline-danger" type="button" data-v2-action="mistake-clear" ' + (allWrong.length ? '' : 'disabled') + '>' + icon('trash') + '清空错题本</button></div>' +
      '<div class="weak-columns"><section class="dash-panel"><div class="dash-panel-head"><div><h3>错题章节分布</h3><p>按自测错题数量</p></div></div>' + chapterStatsHtml + '</section>' +
      '<section class="dash-panel"><div class="dash-panel-head"><div><h3>错题知识点分布</h3><p>按知识卡标签</p></div></div>' + cardStatsHtml + '</section></div>' +
      '<section class="dash-panel v2-spacer-top"><div class="dash-panel-head"><div><h3>薄弱点推荐</h3><p>根据累计自测正确率从低到高排序；正确率越低、作答次数越多越值得先巩固。</p></div>' +
      '<button class="v2-link" type="button" data-v2-action="mistake-start-quiz">去随机自测 →</button></div>' + weakHtml + '</section>' +
      sectionHead('错题明细', '共 ' + filteredWrong.length + ' 道（当前筛选）') + cardsHtml;
    updateNavCounts();
  }
  function removeWrong(id) {
    if (!quizState.wrong[id]) return;
    delete quizState.wrong[id];
    saveQuizState();
    updateNavCounts();
    if (document.querySelector('dialog[open]')) { closeV2Modal(); }
    if (currentView === 'mistakes') renderMistakesView();
    else if (currentView === 'quiz' && quizSession && quizSession.finished) renderQuizSession();
    showToast('已将该题移出错题本。');
  }
  async function startQuizWithQuestions(questions, options) {
    if (!questions.length) { showToast('没有可用的自测题。'); return; }
    if (quizSession && !quizSession.finished) {
      const ok = await askConfirm({ title: '开始新的练习？', message: '当前有一轮自测尚未交卷，开始新的练习会放弃它。', okText: '继续开始', danger: true });
      if (!ok) return;
    }
    closeV2Modal();
    const opts = options || {};
    createQuizSession(questions, { mode: opts.mode || 'immediate', order: 'sequence', label: opts.label || '错题重练', config: null, source: 'mistakes' });
    go('quiz');
  }
  function retryWrongById(id) {
    const q = questionFromCache(id);
    if (!q) { showToast('错题题面暂时不可用，请稍后重试。'); return; }
    startQuizWithQuestions([q], { label: '重练错题 · ' + q.id });
  }
  function retryWrongList() {
    const items = Object.keys(quizState.wrong || {}).map(questionFromCache).filter(Boolean).filter(function (q) {
      return mistakeState.filterChapter === '' || String(q.chapter) === String(mistakeState.filterChapter);
    });
    if (!items.length) { showToast('当前筛选下没有错题。'); return; }
    startQuizWithQuestions(items, { label: '重练错题 · ' + items.length + ' 题' + (mistakeState.filterChapter !== '' ? ' · ' + chapterLabel(mistakeState.filterChapter) : '') });
  }
  function wrongBookItemsForExport() {
    return Object.keys(quizState.wrong || {}).map(function (id) {
      const q = questionFromCache(id);
      if (!q) return null;
      const entry = quizState.wrong[id] || {};
      return { q: q, entry: entry };
    }).filter(Boolean).filter(function (item) {
      return mistakeState.filterChapter === '' || String(item.q.chapter) === String(mistakeState.filterChapter);
    });
  }
  function exportWrongBook(format) {
    const items = wrongBookItemsForExport();
    if (!items.length) { showToast('当前没有可导出的错题。'); return; }
    const stamp = formatFileStamp(new Date());
    if (format === 'json') {
      const payload = {
        app: 'modian-learning-assistant', exported_at: new Date().toISOString(), scope: 'ai-self-test-wrong-book',
        disclaimer: AI_DISCLAIMER + ' 错题答案与解析仅用于 AI 自拟自测复盘，不是原书答案。',
        count: items.length, items: items.map(function (item) {
          return Object.assign({}, item.q, { wrong_count: Number(item.entry.wrongCount) || 0, last_wrong_at: item.entry.lastWrongAt || null, last_selected: item.entry.lastSelected || null });
        })
      };
      downloadFile('模电AI自测错题_' + items.length + '题_' + stamp + '.json', JSON.stringify(payload, null, 2), 'application/json');
    } else {
      const columns = [['id', '题号ID'], ['chapter', '章号'], ['section', '小节'], ['knowledge_card_id', '知识卡'], ['type', '题型'], ['stem', '题干'], ['options', '选项'], ['answer', '答案'], ['explanation', 'AI自拟解析'], ['difficulty', '难度'], ['tags', '标签'], ['wrong_count', '错误次数'], ['last_wrong_at', '最近答错时间']];
      const rows = items.map(function (item) {
        return Object.assign({}, item.q, { wrong_count: Number(item.entry.wrongCount) || 0, last_wrong_at: item.entry.lastWrongAt || '' });
      });
      downloadFile('模电AI自测错题_' + items.length + '题_' + stamp + '.csv', toCsv(columns, rows), 'text/csv');
    }
    showToast('已导出 ' + items.length + ' 道 AI 自拟错题。');
  }
  function printWrongBook() {
    const items = wrongBookItemsForExport();
    if (!items.length) { showToast('当前没有可打印的错题。'); return; }
    const now = new Date();
    const cards = items.map(function (item, idx) {
      const q = item.q, entry = item.entry;
      const opts = optionsFor(q);
      const optionHtml = opts.length ? '<ol class="v2-print-options" type="A">' + opts.map(function (o) { return '<li>' + esc(o.text) + '</li>'; }).join('') + '</ol>' : '';
      return '<div class="v2-print-item"><div class="v2-print-item-head"><strong>错题 ' + (idx + 1) + ' · ' + esc(quizTypeLabel(q.type)) + '</strong><span>' + esc(chapterLabel(q.chapter)) + ' · ' + esc(q.knowledge_card_id) + ' · 错 ' + (Number(entry.wrongCount) || 1) + ' 次</span></div>' +
        '<p class="v2-print-stem">' + esc(q.stem) + '</p>' + optionHtml +
        '<div class="v2-print-answer"><strong>正确答案：</strong>' + esc(correctAnswerText(q)) + '<p><strong>AI 自拟解析：</strong>' + esc(q.explanation) + '</p></div></div>';
    }).join('');
    const area = $('print-area');
    area.innerHTML = '<div class="v2-print-sheet"><p class="v2-print-overline">MODIAN LEARNING ASSISTANT · MISTAKE NOTEBOOK</p><h1>AI 自拟自测错题本（复盘用）</h1>' +
      '<p class="v2-print-meta">共 ' + items.length + ' 题 · 章节筛选：' + esc(mistakeState.filterChapter === '' ? '全部章节' : chapterLabel(mistakeState.filterChapter)) + ' · 生成时间：' + esc(formatDateTime(now)) + '</p>' +
      '<div class="v2-print-notice">' + esc(AI_DISCLAIMER) + ' 这里的答案与解析仅用于 AI 自拟自测复盘，不是原书题目或原书答案。</div>' + cards +
      '<div class="v2-print-footer">仅限个人学习。原书内容版权归原作者与出版方所有。</div></div>';
    area.setAttribute('aria-hidden', 'false');
    window.print();
  }
  async function clearWrongBook() {
    const count = Object.keys(quizState.wrong || {}).length;
    if (!count) return;
    const ok = await askConfirm({ title: '清空错题本？', message: '将移除全部 ' + count + ' 道自测错题记录；历史作答统计与闪卡记录不会受影响。此操作不可撤销。', okText: '清空错题本', danger: true });
    if (!ok) return;
    quizState.wrong = {};
    saveQuizState();
    updateNavCounts();
    if (currentView === 'mistakes') renderMistakesView();
    showToast('已清空错题本。');
  }

  // ---------------------------------------------------------------- knowledge cards
  async function renderKnowledgeView(opts) {
    const root = $('knowledge-root');
    root.innerHTML = viewHead('04', 'KNOWLEDGE CARDS', '知识点与知识卡',
      '按章节筛选或搜索 65 张课程知识卡。每张卡包含核心知识、触发场景、通用步骤、边界、关联原题与 AI 自拟自测。') + loadingView('正在载入知识卡…');
    try { await Promise.all([ensureKnowledgeCards(), ensureQuizIndex()]); }
    catch (error) {
      root.innerHTML = viewHead('04', 'KNOWLEDGE CARDS', '知识点与知识卡', '知识卡数据未能读取。') + errorView(error.message, 'retry-knowledge');
      return;
    }
    if (currentView !== 'knowledge') return;
    const cards = DATA.knowledgeCards.cards || [];
    const chapters = Array.from(new Set(cards.map(function (c) { return Number(c.chapter); }))).sort(function (a, b) { return a - b; });
    const chapterOptions = '<option value="">全部章节（' + cards.length + ' 张）</option>' + chapters.map(function (ch) {
      const n = cards.filter(function (c) { return Number(c.chapter) === ch; }).length;
      return '<option value="' + ch + '">' + esc(chapterDisplay(ch)) + '（' + n + ' 张）</option>';
    }).join('');
    root.innerHTML = viewHead('04', 'KNOWLEDGE CARDS', '知识点与知识卡',
      '按章整理的 65 张课程知识卡：先看核心，再看触发场景、通用步骤与边界。知识卡用于辅助学习，<strong>不是原书答案</strong>；关联原题只提供检索入口。') +
      aiBoundary('知识卡来自课程技能源（<code class="v2-code">knowledge_cards.json</code>）；关联自测题数量随按章数据更新。') +
      '<div class="knowledge-toolbar"><div class="mm-search-wrap" style="max-width:440px;flex:1 1 280px"><label class="sr-only" for="knowledge-search">搜索知识卡</label>' +
      '<input class="v2-input" id="knowledge-search" type="search" placeholder="搜索标题、核心知识、标签、触发场景…" style="padding-left:12px" autocomplete="off">' +
      '</div><label class="sr-only" for="knowledge-chapter">按章节筛选知识卡</label><select class="v2-select" id="knowledge-chapter">' + chapterOptions + '</select>' +
      '<span class="knowledge-count" id="knowledge-count"></span></div>' +
      '<div id="knowledge-list"></div>';
    $('knowledge-search').value = knowledgeState.search;
    $('knowledge-chapter').value = knowledgeState.chapter;
    if (opts && opts.knowledgeCard) knowledgeState.search = '';
    renderKnowledgeListHtml();
  }
  function renderKnowledgeListHtml() {
    const box = $('knowledge-list');
    if (!box || !DATA.knowledgeCards) return;
    const cards = DATA.knowledgeCards.cards || [];
    const terms = norm(knowledgeState.search).trim().split(/\s+/).filter(Boolean);
    const filtered = cards.filter(function (c) {
      if (knowledgeState.chapter !== '' && String(c.chapter) !== String(knowledgeState.chapter)) return false;
      if (!terms.length) return true;
      const hay = norm([c.card_id, c.title, c.core, c.trigger, c.boundary, c.section, (c.steps || []).join(' '), (c.tags || []).join(' ')].join(' '));
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
    const count = $('knowledge-count');
    if (count) count.textContent = terms.length || knowledgeState.chapter !== '' ? ('显示 ' + filtered.length + ' / ' + cards.length + ' 张') : ('共 ' + cards.length + ' 张知识卡');
    if (!filtered.length) {
      box.innerHTML = '<div class="v2-empty"><strong>没有匹配的知识卡</strong><p>试试更短的关键词，或切回全部章节。</p></div>';
      return;
    }
    box.innerHTML = '<div class="knowledge-grid v2-stagger">' + filtered.map(function (c, i) {
      const tags = (c.tags || []).slice(0, 3).map(function (t) { return '<span class="v2-tag">' + esc(t) + '</span>'; }).join('');
      const countQuiz = DATA.quizIndex && DATA.quizIndex.by_card && DATA.quizIndex.by_card[c.card_id] ? DATA.quizIndex.by_card[c.card_id].count : 0;
      return '<button class="kc-card" type="button" data-open-card="' + esc(c.card_id) + '" style="--i:' + Math.min(i, 11) + '">' +
        '<div class="kc-card-top"><span class="kc-code">' + esc(c.card_id) + '</span><span class="v2-badge muted">' + esc(chapterLabel(c.chapter)) + ' · §' + esc(c.section) + '</span></div>' +
        '<h3>' + esc(c.title) + '</h3><p class="kc-core">' + esc(c.core) + '</p>' +
        '<div class="kc-card-foot">' + tags + (countQuiz ? '<span class="v2-badge accent">自测 ' + countQuiz + ' 题</span>' : '') + '</div></button>';
    }).join('') + '</div>';
  }
  async function openCardDetail(cardId) {
    let card = cardById(cardId);
    if (!card) {
      try { await Promise.all([ensureKnowledgeCards(), ensureQuizIndex()]); }
      catch (error) { showToast('知识卡数据读取失败：' + error.message); return; }
      card = cardById(cardId);
    }
    if (!card) { showToast('未找到该知识卡。'); return; }
    const relatedQ = getAllQuestions().filter(function (q) { return (q.knowledge_tags || []).indexOf(cardId) >= 0; }).slice(0, 8);
    let quizList = [];
    const info = DATA.quizIndex && DATA.quizIndex.by_card ? DATA.quizIndex.by_card[cardId] : null;
    if (info && info.ids && info.ids.length) {
      try { const arr = await loadQuizChapter(card.chapter); quizList = arr.filter(function (q) { return q.knowledge_card_id === cardId; }).slice(0, 4); }
      catch (error) { /* 不影响知识卡主体 */ }
    }
    const steps = (card.steps || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    const qChips = relatedQ.length
      ? relatedQ.map(function (q) {
        return '<button class="v2-chip" type="button" data-v2-action="knowledge-question" data-id="' + esc(q.question_id) + '" title="在原题题库中按题号检索">' + esc(q.original_number) + ' · ' + esc(q.question_id) + '</button>';
      }).join('')
      : '<span class="v2-small v2-muted">知识卡技能源暂无确认关联原题。</span>';
    const quizHtml = quizList.length
      ? '<ul class="kc-quiz-preview">' + quizList.map(function (q) { return '<li><span class="v2-code">' + esc(q.id) + '</span>' + esc(compact(q.stem, 46)) + '</li>'; }).join('') + '</ul>'
      : '<p class="v2-small v2-muted" style="margin:0">该知识点下暂无已生成的 AI 自拟自测题（后续章节数据补齐后可用）。</p>';
    const body = '<div class="kc-detail-head"><div class="kc-card-top"><span class="kc-code">' + esc(card.card_id) + '</span>' +
      '<span class="v2-badge accent">' + esc(chapterLabel(card.chapter) + ' · ' + (CHAPTER_TITLES[card.chapter] || '')) + '</span>' +
      '<span class="v2-badge muted">§ ' + esc(card.section) + '</span></div><h3>' + esc(card.title) + '</h3>' +
      '<p class="kc-detail-source">' + esc(card.source || '') + '</p></div>' +
      '<div class="kc-detail-section"><h4>触发场景</h4><p class="kc-trigger">' + esc(card.trigger) + '</p></div>' +
      '<div class="kc-detail-section"><h4>核心知识</h4><p>' + esc(card.core) + '</p></div>' +
      '<div class="kc-detail-section"><h4>通用分析 / 学习步骤</h4><ol class="kc-steps">' + steps + '</ol></div>' +
      '<div class="kc-detail-section"><h4>边界与易错点</h4><p class="kc-boundary">' + esc(card.boundary) + '</p></div>' +
      '<div class="kc-detail-section"><h4>标签</h4><div class="kc-related-list">' + (card.tags || []).map(function (t) { return '<span class="v2-tag">' + esc(t) + '</span>'; }).join('') + '</div></div>' +
      '<div class="kc-detail-section"><h4>关联原题（只读检索，共 ' + relatedQ.length + ' 条展示）</h4><div class="kc-related-list">' + qChips + '</div></div>' +
      '<div class="kc-detail-section"><h4>关联 AI 自拟自测（' + (info ? info.count : 0) + ' 题）</h4>' + quizHtml +
      '<div class="v2-modal-actions" style="justify-content:flex-start"><button class="v2-btn primary" type="button" data-v2-action="knowledge-quiz" data-card="' + esc(card.card_id) + '" data-chapter="' + card.chapter + '" ' + (info && info.count ? '' : 'disabled') + '>' + icon('play') + '练习这个知识点</button></div></div>';
    openV2Modal({ kicker: 'KNOWLEDGE CARD · ' + card.card_id, title: card.title, body: body });
  }

  // ---------------------------------------------------------------- mind map
  function mindmapSection(title, body) { return '<div class="kc-detail-section"><h4>' + esc(title) + '</h4>' + body + '</div>'; }
  function mindmapTreeHtml(mm) {
    const chapters = mm.chapters || [];
    let totalNodes = 0;
    const html = chapters.map(function (ch) {
      const chKey = 'ch-' + ch.chapter;
      const collapsed = mmState.collapsed && mmState.collapsed.has(chKey);
      const cardCount = (ch.sections || []).reduce(function (n, s) { return n + (s.nodes || []).length; }, 0);
      totalNodes += cardCount;
      const sections = (ch.sections || []).map(function (sec, sIdx) {
        const secKey = 'sec-' + ch.chapter + '-' + sIdx;
        const secCollapsed = mmState.collapsed && mmState.collapsed.has(secKey);
        const leaves = (sec.nodes || []).map(function (n) {
          const hay = norm([n.card_id, n.title, n.summary, (n.tags || []).join(' '), n.section || sec.section, ch.title].join(' '));
          return '<div class="mm-leaf-row" data-card-id="' + esc(n.card_id) + '" data-mm-search="' + esc(hay) + '">' +
            '<button class="mm-node mm-leaf-node" type="button" data-open-card="' + esc(n.card_id) + '" title="' + esc(n.card_id + ' · ' + n.title) + '"><span class="mm-node-text">' + esc(n.title) + '</span></button></div>';
        }).join('');
        return '<div class="mm-branch mm-section-branch' + (secCollapsed ? ' is-collapsed' : '') + '" data-mm-key="' + esc(secKey) + '"><div class="mm-row">' +
          '<button class="mm-node mm-section-node" type="button" data-mm-toggle="' + esc(secKey) + '" aria-expanded="' + (!secCollapsed ? 'true' : 'false') + '">' +
          '<svg class="mm-chevron" aria-hidden="true"><use href="#i-chevron"></use></svg><span class="mm-node-text">§ ' + esc(sec.section || '') + '</span><span class="mm-node-count">' + (sec.nodes || []).length + '</span></button>' +
          '<div class="mm-children"><div class="mm-children-inner">' + leaves + '</div></div></div></div>';
      }).join('');
      return '<div class="mm-branch mm-chapter-branch' + (collapsed ? ' is-collapsed' : '') + '" data-mm-key="' + esc(chKey) + '" data-mm-chapter="' + ch.chapter + '"><div class="mm-row">' +
        '<button class="mm-node mm-chapter-node" type="button" data-mm-toggle="' + esc(chKey) + '" aria-expanded="' + (!collapsed ? 'true' : 'false') + '">' +
        '<svg class="mm-chevron" aria-hidden="true"><use href="#i-chevron"></use></svg><span class="mm-node-text">' + esc((ch.chapter === 0 ? '绪论' : '第' + ch.chapter + '章') + ' · ' + ch.title) + '</span><span class="mm-node-count">' + cardCount + '</span></button>' +
        '<div class="mm-children"><div class="mm-children-inner">' + sections + '</div></div></div></div>';
    }).join('');
    return '<div class="mm-root-row"><div class="mm-root-node">模电知识地图<small>' + totalNodes + ' 个知识点 · ' + chapters.length + ' 章</small></div>' +
      '<div class="mm-children mm-root-children"><div class="mm-children-inner">' + html + '</div></div></div>';
  }
  async function renderMindmapView() {
    const root = $('mindmap-root');
    root.innerHTML = viewHead('05', 'MIND MAP', '交互思维导图', '正在载入知识导图…') + loadingView('正在组织章 → 节 → 知识点…');
    let mm;
    try { mm = await ensureMindmap(); }
    catch (error) {
      root.innerHTML = viewHead('05', 'MIND MAP', '交互思维导图', '导图数据未能读取。') + errorView(error.message, 'retry-mindmap');
      return;
    }
    if (currentView !== 'mindmap') return;
    if (!mmState.collapsed) {
      mmState.collapsed = new Set();
      (mm.chapters || []).forEach(function (ch) { mmState.collapsed.add('ch-' + ch.chapter); });
    }
    root.innerHTML = viewHead('05', 'MIND MAP', '交互思维导图',
      '按 <strong>章 → 节 → 核心知识点</strong> 浏览全书结构。点击章节 / 节折叠展开，点击知识点查看知识卡详情；可拖动空白处平移、Ctrl+滚轮或按钮缩放。') +
      aiBoundary('导图节点全部来自已核对的课程知识卡，不新增教材不存在的章节；它是 AI 辅助学习索引，不是原书答案。') +
      '<div class="mm-toolbar"><div class="mm-search-wrap">' + icon('search') +
      '<label class="sr-only" for="mm-search">搜索导图节点</label><input class="v2-input" id="mm-search" type="search" placeholder="搜索知识点，例如：密勒、反馈、功放…" autocomplete="off"></div>' +
      '<button class="v2-btn small" type="button" data-v2-action="mm-zoom-out" title="缩小">' + icon('zoom-out') + '</button>' +
      '<button class="v2-btn small" type="button" data-v2-action="mm-zoom-in" title="放大">' + icon('zoom-in') + '</button>' +
      '<button class="v2-btn small" type="button" data-v2-action="mm-fit">' + icon('fit') + '适应窗口</button>' +
      '<button class="v2-btn small ghost" type="button" data-v2-action="mm-expand-all">全部展开</button>' +
      '<button class="v2-btn small ghost" type="button" data-v2-action="mm-collapse-all">全部收起</button>' +
      '<span class="mm-count" id="mm-count">共 ' + (mm.chapters || []).reduce(function (n, c) { return n + c.sections.reduce(function (m, s) { return m + s.nodes.length; }, 0); }, 0) + ' 个知识点</span></div>' +
      '<div class="mm-viewport" id="mm-viewport"><div class="mm-canvas" id="mm-canvas"><div class="mm-tree" id="mm-tree">' + mindmapTreeHtml(mm) + '</div></div>' +
      '<div class="mm-empty" id="mm-empty" hidden>没有匹配的知识点，试试“二极管”“反馈”“功放”。</div>' +
      '<div class="mm-zoom-bar"><button class="v2-icon-btn" type="button" data-v2-action="mm-zoom-out" aria-label="缩小导图">' + icon('zoom-out') + '</button>' +
      '<span class="mm-zoom-balloon" id="mm-zoom-label">100%</span><button class="v2-icon-btn" type="button" data-v2-action="mm-zoom-in" aria-label="放大导图">' + icon('zoom-in') + '</button>' +
      '<button class="v2-icon-btn" type="button" data-v2-action="mm-fit" aria-label="适应窗口">' + icon('fit') + '</button></div></div>' +
      '<p class="mm-hint"><span>' + icon('info') + ' 拖动空白处平移</span><span>Ctrl / ⌘ + 滚轮缩放</span><span>点击节点查看知识卡；搜索会自动展开匹配路径</span></p>';
    $('mm-search').value = mmState.search || '';
    bindMindmapInteractions();
    applyMindmapSearch();
    mmApplyTransform();
    if (!mmState.fitted) {
      mmState.fitted = true;
      window.requestAnimationFrame(mmFit);
    }
  }
  function bindMindmapInteractions() {
    const viewport = $('mm-viewport');
    if (!viewport) return;
    let drag = null;
    viewport.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch' || e.button !== 0) return;
      if (e.target.closest('button, input')) return;
      drag = { sx: e.clientX, sy: e.clientY, x: mmState.x, y: mmState.y };
      viewport.classList.add('is-dragging');
      try { viewport.setPointerCapture(e.pointerId); } catch (error) { /* ignore */ }
      e.preventDefault();
    });
    viewport.addEventListener('pointermove', function (e) {
      if (!drag) return;
      mmState.x = drag.x + (e.clientX - drag.sx);
      mmState.y = drag.y + (e.clientY - drag.sy);
      mmApplyTransform();
    });
    const endDrag = function (e) {
      if (!drag) return;
      drag = null; viewport.classList.remove('is-dragging');
      try { viewport.releasePointerCapture(e.pointerId); } catch (error) { /* ignore */ }
    };
    viewport.addEventListener('pointerup', endDrag);
    viewport.addEventListener('pointercancel', endDrag);
    viewport.addEventListener('wheel', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      zoomMindmap(e.deltaY < 0 ? 1.1 : 0.9);
    }, { passive: false });
  }
  function mmApplyTransform() {
    const canvas = $('mm-canvas');
    if (!canvas) return;
    canvas.style.transform = 'translate(' + mmState.x.toFixed(1) + 'px,' + mmState.y.toFixed(1) + 'px) scale(' + mmState.scale.toFixed(3) + ')';
    const label = $('mm-zoom-label');
    if (label) label.textContent = Math.round(mmState.scale * 100) + '%';
  }
  function zoomMindmap(factor) {
    const viewport = $('mm-viewport');
    if (!viewport) return;
    const next = clamp(mmState.scale * factor, 0.25, 2.2);
    if (next === mmState.scale) return;
    const cx = viewport.clientWidth / 2, cy = viewport.clientHeight / 2;
    const wx = (cx - mmState.x) / mmState.scale, wy = (cy - mmState.y) / mmState.scale;
    mmState.scale = next;
    mmState.x = cx - wx * next;
    mmState.y = cy - wy * next;
    mmApplyTransform();
  }
  function mmFit() {
    const viewport = $('mm-viewport'), canvas = $('mm-canvas');
    if (!viewport || !canvas) return;
    const w = canvas.scrollWidth, h = canvas.scrollHeight;
    const vw = viewport.clientWidth - 34, vh = viewport.clientHeight - 34;
    const scale = clamp(Math.min(vw / Math.max(w, 1), vh / Math.max(h, 1)), 0.25, 1.35);
    mmState.scale = scale;
    mmState.x = (viewport.clientWidth - w * scale) / 2;
    mmState.y = Math.max(12, (viewport.clientHeight - h * scale) / 2);
    mmApplyTransform();
  }
  function handleMindmapToggle(key) {
    const tree = $('mm-tree');
    if (!tree) return;
    const branch = qsa('.mm-branch', tree).find(function (b) { return b.getAttribute('data-mm-key') === key; });
    if (!branch) return;
    const collapsed = branch.classList.toggle('is-collapsed');
    const btn = branch.querySelector('[data-mm-toggle]');
    if (btn) btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    if (mmState.collapsed) {
      if (collapsed) mmState.collapsed.add(key); else mmState.collapsed.delete(key);
    }
  }
  function mmExpandAll() {
    const tree = $('mm-tree');
    if (!tree) return;
    qsa('.mm-branch', tree).forEach(function (b) { b.classList.remove('is-collapsed'); });
    if (mmState.collapsed) mmState.collapsed = new Set();
    qsa('[data-mm-toggle]', tree).forEach(function (b) { b.setAttribute('aria-expanded', 'true'); });
  }
  function mmCollapseAll() {
    const tree = $('mm-tree');
    if (!tree) return;
    if (!mmState.collapsed) mmState.collapsed = new Set();
    qsa('.mm-chapter-branch', tree).forEach(function (b) {
      b.classList.add('is-collapsed');
      const key = b.getAttribute('data-mm-key');
      if (key) mmState.collapsed.add(key);
      const btn = b.querySelector('[data-mm-toggle]');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    });
  }
  function applyMindmapSearch() {
    const tree = $('mm-tree');
    if (!tree) return;
    const terms = norm(mmState.search).trim().split(/\s+/).filter(Boolean);
    const leaves = qsa('.mm-leaf-row', tree);
    let matched = 0;
    leaves.forEach(function (row) {
      const hay = row.getAttribute('data-mm-search') || '';
      const ok = terms.length > 0 && terms.every(function (t) { return hay.indexOf(t) >= 0; });
      row.classList.toggle('is-search-hidden', terms.length > 0 && !ok);
      row.classList.toggle('is-search-match', terms.length > 0 && ok);
      if (ok) matched += 1;
    });
    qsa('.mm-branch', tree).forEach(function (b) {
      if (!terms.length) { b.classList.remove('is-search-hidden'); return; }
      b.classList.toggle('is-search-hidden', !b.querySelector('.mm-leaf-row:not(.is-search-hidden)'));
    });
    tree.classList.toggle('is-searching', terms.length > 0);
    const empty = $('mm-empty');
    if (empty) empty.hidden = !(terms.length > 0 && matched === 0);
    const count = $('mm-count');
    if (count) count.textContent = terms.length ? ('匹配 ' + matched + ' 个知识点') : ('共 ' + leaves.length + ' 个知识点 · ' + (DATA.mindmap ? DATA.mindmap.chapters.length : 0) + ' 章');
    if (terms.length && matched > 0) window.requestAnimationFrame(mmFit);
  }
  function selectMindmapLeaf(cardId) {
    const rows = qsa('.mm-leaf-row');
    rows.forEach(function (r) { r.classList.toggle('is-selected', r.getAttribute('data-card-id') === cardId); });
  }

  // ---------------------------------------------------------------- formulas
  function formatCalcNumber(value, precision) {
    if (!Number.isFinite(value)) return '—';
    if (value === 0) return '0';
    const abs = Math.abs(value);
    if (abs >= 1e8 || abs < 1e-4) return value.toExponential(3);
    const digits = Math.max(0, Math.min(8, precision === undefined ? 3 : precision));
    return value.toFixed(digits).replace(/\.?0+$/, '');
  }
  function evaluateExpression(expression, scope) {
    const keys = Object.keys(scope);
    const fn = Function.apply(null, keys.concat(['"use strict"; return (' + expression + ');']));
    return fn.apply(null, keys.map(function (k) { return scope[k]; }));
  }
  async function renderFormulasView(opts) {
    const root = $('formulas-root');
    root.innerHTML = viewHead('06', 'FORMULA LAB', '公式速查与计算器', '正在载入公式与计算器…') + loadingView('正在整理 38 条公式…');
    let data;
    try { data = await ensureFormulas(); }
    catch (error) {
      root.innerHTML = viewHead('06', 'FORMULA LAB', '公式速查与计算器', '公式数据未能读取。') + errorView(error.message, 'retry-formulas');
      return;
    }
    if (currentView !== 'formulas') return;
    if (opts && opts.formulaId) formulaState.selectedId = opts.formulaId;
    const categories = data.categories || Array.from(new Set((data.formulas || []).map(function (f) { return f.category; })));
    const categoryOptions = '<option value="">全部类别（' + (data.formulas || []).length + '）</option>' + categories.map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join('');
    root.innerHTML = viewHead('06', 'FORMULA LAB', '公式速查与计算器',
      '按类别浏览公式、符号、适用条件与常见误区；选择公式后可输入参数查看通用计算结果。所有内容均为 <strong>AI 自拟辅助学习内容，非原书答案</strong>。') +
      aiBoundary('计算器<strong>仅辅助计算，不针对原书习题给出答案</strong>；不会读取原题参数、不会生成原题答案或解题步骤。') +
      '<div class="formula-layout"><aside class="v2-card formula-sidebar"><h3>公式目录</h3>' +
      '<label class="sr-only" for="formula-search">搜索公式</label><input class="v2-input" id="formula-search" type="search" placeholder="搜索名称、公式或变量…" autocomplete="off">' +
      '<label class="sr-only" for="formula-category">按类别筛选公式</label><select class="v2-select" id="formula-category">' + categoryOptions + '</select>' +
      '<p class="v2-small v2-muted" id="formula-list-count" style="margin:7px 0 0"></p><div class="formula-list" id="formula-list"></div></aside>' +
      '<div class="formula-detail" id="formula-detail"></div></div>';
    $('formula-search').value = formulaState.search;
    $('formula-category').value = formulaState.category;
    renderFormulaListHtml();
  }
  function renderFormulaListHtml() {
    const box = $('formula-list');
    if (!box || !DATA.formulas) return;
    const formulas = DATA.formulas.formulas || [];
    const terms = norm(formulaState.search).trim().split(/\s+/).filter(Boolean);
    const filtered = formulas.filter(function (f) {
      if (formulaState.category && f.category !== formulaState.category) return false;
      if (!terms.length) return true;
      const vars = (f.variables || []).map(function (v) { return [v.symbol, v.meaning, v.unit].join(' '); }).join(' ');
      const hay = norm([f.id, f.name, f.formula, f.latex || '', f.conditions, f.pitfalls, f.category, vars, (f.card_ids || []).join(' ')].join(' '));
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
    let chosen = filtered.find(function (f) { return f.id === formulaState.selectedId; });
    if (!chosen) chosen = filtered[0] || null;
    formulaState.selectedId = chosen ? chosen.id : null;
    box.innerHTML = filtered.length ? filtered.map(function (f) {
      return '<button class="formula-list-item' + (chosen && f.id === chosen.id ? ' is-active' : '') + '" type="button" data-v2-action="formula-select" data-id="' + esc(f.id) + '" title="' + esc(f.name) + '">' +
        '<strong>' + esc(f.name) + '</strong><small>' + esc(f.id) + ' · ' + esc(f.category) + '</small></button>';
    }).join('') : '<div class="weak-empty" style="margin-top:6px">没有匹配的公式，换个关键词试试。</div>';
    const count = $('formula-list-count');
    if (count) count.textContent = '显示 ' + filtered.length + ' / ' + formulas.length + ' 条公式';
    if (chosen) showFormulaDetail(chosen.id); else {
      const detail = $('formula-detail');
      if (detail) detail.innerHTML = '<div class="v2-empty"><strong>没有匹配的公式</strong><p>可清除搜索词或切换为全部类别。</p></div>';
    }
  }
  function calculatorHtml(f) {
    const calc = f.calculator;
    if (!calc) {
      return '<div class="v2-spacer-top calc-static-note">' + icon('info') + ' 这条公式是定性关系 / 条件速查，不需要输入数值。请结合“适用条件”和“常见误区”使用。</div>';
    }
    const fields = (calc.inputs || []).map(function (inp) {
      return '<div class="calc-field"><label for="calc-' + esc(inp.key) + '"><span>' + esc(inp.label) + '</span><small>' + esc(inp.symbol || '') + (inp.unit ? ' / ' + esc(inp.unit) : '') + '</small></label>' +
        '<input class="v2-input" id="calc-' + esc(inp.key) + '" type="number" step="any" inputmode="decimal" data-calc-key="' + esc(inp.key) + '" value="' + esc(inp.default) + '"></div>';
    }).join('');
    return '<form class="calc-card" id="formula-calc-form" novalidate><h4>' + icon('formula') + '交互计算器</h4>' +
      '<p class="calc-note">' + esc(calc.note || '') + ' <strong>仅辅助计算，不针对原书习题给出答案。</strong> 默认值为演示参数；请按自己的工况修改。</p>' +
      '<div class="calc-grid">' + fields + '</div><div class="calc-actions"><button class="v2-btn primary" type="submit">' + icon('play') + '计算</button>' +
      '<span class="v2-small v2-muted">只输出数值结果，不判断任何原书习题。</span></div>' +
      '<p class="calc-message" id="formula-calc-message" role="status" aria-live="polite"></p>' +
      '<div id="formula-calc-result"></div></form>';
  }
  function showFormulaDetail(id) {
    const detail = $('formula-detail');
    if (!detail || !DATA.formulas) return;
    const f = (DATA.formulas.formulas || []).find(function (item) { return item.id === id; });
    if (!f) return;
    const vars = (f.variables || []).map(function (v) {
      return '<tr><td>' + esc(v.symbol || '') + '</td><td>' + esc(v.meaning || '') + '</td><td>' + esc(v.unit || '—') + '</td></tr>';
    }).join('');
    const cards = (f.card_ids || []).map(function (card) {
      return '<button class="v2-chip" type="button" data-open-card="' + esc(card) + '">' + esc(card) + ' · ' + esc(cardTitle(card)) + '</button>';
    }).join('');
    detail.innerHTML = '<article class="v2-card formula-detail-card"><div class="formula-detail-head"><div><p class="v2-eyebrow"><span>' + esc(f.id) + '</span>' + esc(f.category) + '</p>' +
      '<h3>' + esc(f.name) + '</h3></div><span class="v2-badge accent">' + esc(chapterLabel(f.chapter)) + '</span></div>' +
      '<div class="formula-display">' + esc(f.formula) + '</div>' +
      (f.latex ? '<details style="margin:-3px 0 11px"><summary class="v2-small v2-muted" style="cursor:pointer">查看 LaTeX 源码</summary><code class="v2-code" style="display:block;overflow-wrap:anywhere;padding:8px 10px;margin-top:6px;border-radius:8px;background:var(--v2-surface-2);">' + esc(f.latex) + '</code></details>' : '') +
      '<table class="formula-var-table"><thead><tr><th>符号</th><th>含义</th><th>单位</th></tr></thead><tbody>' + vars + '</tbody></table>' +
      '<div class="formula-info-grid"><div class="formula-info"><h4>适用条件</h4><p>' + esc(f.conditions) + '</p></div>' +
      '<div class="formula-info gold"><h4>常见误区</h4><p>' + esc(f.pitfalls) + '</p></div></div>' +
      calculatorHtml(f) +
      '<div class="kc-detail-section"><h4>关联知识卡</h4><div class="kc-related-list">' + cards + '</div></div>' +
      '<p class="v2-meta" style="color:var(--v2-faint);font-size:.7rem;margin:13px 0 0">' + esc(DATA.formulas.disclaimer || AI_DISCLAIMER) + '</p></article>';
  }
  function runFormulaCalc() {
    const form = $('formula-calc-form');
    const message = $('formula-calc-message'), result = $('formula-calc-result');
    if (!form || !message || !result || !DATA.formulas) return;
    const f = (DATA.formulas.formulas || []).find(function (item) { return item.id === formulaState.selectedId; });
    if (!f || !f.calculator) return;
    const scope = {};
    for (const inp of f.calculator.inputs || []) {
      const input = form.querySelector('[data-calc-key="' + inp.key + '"]');
      const raw = input ? String(input.value).trim() : '';
      const value = Number(raw);
      if (raw === '' || !Number.isFinite(value)) {
        message.textContent = '请为“' + inp.label + '”输入有效数字。';
        result.innerHTML = '';
        if (input) input.focus();
        return;
      }
      scope[inp.key] = value;
    }
    try {
      const main = evaluateExpression(f.calculator.expression, scope);
      if (!Number.isFinite(main)) throw new Error('结果不是有限数');
      const secondary = (f.calculator.secondary || []).map(function (s) {
        const value = evaluateExpression(s.expression, scope);
        return { label: s.label, unit: s.unit, value: value, precision: s.precision };
      });
      const p = Number.isFinite(Number(f.calculator.precision)) ? Number(f.calculator.precision) : 3;
      result.innerHTML = '<div class="calc-result"><div class="calc-result-main"><span>计算结果</span><strong>' + esc(formatCalcNumber(main, p)) + '</strong><span class="unit">' + esc(f.calculator.unit || '') + '</span></div>' +
        (secondary.length ? '<div class="calc-secondary">' + secondary.map(function (s) {
          return '<div><span>' + esc(s.label) + '</span><b>' + esc(formatCalcNumber(s.value, s.precision)) + ' ' + esc(s.unit || '') + '</b></div>';
        }).join('') + '</div>' : '') +
        '<p class="v2-meta" style="color:var(--v2-faint);font-size:.68rem;margin:8px 0 0">通用辅助结果；请结合适用条件判断，不针对原书习题给出答案。</p></div>';
      message.textContent = '';
    } catch (error) {
      message.textContent = '计算失败：' + (error && error.message ? error.message : String(error)) + '。请检查输入是否满足公式适用条件。';
      result.innerHTML = '';
    }
  }
  function selectFormulaById(id) {
    formulaState.selectedId = id;
    if (currentView === 'formulas') renderFormulaListHtml();
  }

  // ---------------------------------------------------------------- circuits
  async function renderCircuitsView() {
    const root = $('circuits-root');
    root.innerHTML = viewHead('07', 'CIRCUIT ATLAS', '典型电路速查卡', '正在载入典型电路…') + loadingView('正在整理典型电路卡…');
    let data;
    try { data = await ensureCircuits(); }
    catch (error) {
      root.innerHTML = viewHead('07', 'CIRCUIT ATLAS', '典型电路速查卡', '电路卡数据未能读取。') + errorView(error.message, 'retry-circuits');
      return;
    }
    if (currentView !== 'circuits') return;
    const categories = Array.from(new Set((data.circuits || []).map(function (c) { return c.category; }).filter(Boolean)));
    const options = '<option value="">全部类别（' + (data.circuits || []).length + '）</option>' + categories.map(function (c) { return '<option value="' + esc(c) + '">' + esc(c) + '</option>'; }).join('');
    root.innerHTML = viewHead('07', 'CIRCUIT ATLAS', '典型电路速查卡',
      '共射 / 共集 / 共基、差分放大、集成运放、四种负反馈组态、功放、振荡器与直流电源。每张卡给出特点、分析步骤、适用场景与常见错误。') +
      aiBoundary('典型电路卡为 AI 自拟辅助学习提纲，非原书习题、非原书答案；分析步骤只作通用复习，不针对任何原书题目给出解答。') +
      '<div class="circuit-toolbar"><div class="mm-search-wrap" style="flex:1 1 220px;max-width:380px">' + icon('search') +
      '<label class="sr-only" for="circuit-search">搜索电路卡</label><input class="v2-input" id="circuit-search" type="search" placeholder="搜索电路、特点、场景或误区…" autocomplete="off"></div>' +
      '<label class="sr-only" for="circuit-category">按类别筛选电路</label><select class="v2-select" id="circuit-category" style="width:auto;min-width:160px">' + options + '</select>' +
      '<span class="mm-count" id="circuit-count"></span></div><div id="circuit-list"></div>';
    $('circuit-search').value = circuitState.search;
    $('circuit-category').value = circuitState.category;
    renderCircuitListHtml();
  }
  function listItems(items) { return (items || []).map(function (item) { return '<li>' + esc(item) + '</li>'; }).join(''); }
  function renderCircuitListHtml() {
    const box = $('circuit-list');
    if (!box || !DATA.circuits) return;
    const all = DATA.circuits.circuits || [];
    const terms = norm(circuitState.search).trim().split(/\s+/).filter(Boolean);
    const filtered = all.filter(function (c) {
      if (circuitState.category && c.category !== circuitState.category) return false;
      if (!terms.length) return true;
      const hay = norm([c.id, c.name, c.category, c.summary, c.section, c.features.join(' '), c.static_steps.join(' '), c.dynamic_steps.join(' '), c.applications.join(' '), c.common_mistakes.join(' '), c.card_ids.join(' ')].join(' '));
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
    const count = $('circuit-count');
    if (count) count.textContent = '显示 ' + filtered.length + ' / ' + all.length + ' 张电路卡';
    if (!filtered.length) {
      box.innerHTML = '<div class="v2-empty"><strong>没有匹配的电路卡</strong><p>试试更短的关键词，或切换为全部类别。</p></div>';
      return;
    }
    box.innerHTML = '<div class="circuit-grid v2-stagger">' + filtered.map(function (c, i) {
      const open = Boolean(circuitState.search.trim()) || (Boolean(circuitState.category) && i === 0);
      const cardChips = (c.card_ids || []).map(function (id) { return '<button class="v2-chip" type="button" data-open-card="' + esc(id) + '">' + esc(id) + ' · ' + esc(cardTitle(id)) + '</button>'; }).join('');
      const qChips = (c.related_question_ids || []).length
        ? c.related_question_ids.map(function (id) { return '<button class="v2-chip" type="button" data-v2-action="circuit-question" data-id="' + esc(id) + '">' + esc(id) + '</button>'; }).join('')
        : '<span class="v2-small v2-muted">该知识卡暂无确认关联原题</span>';
      return '<details class="circuit-card" style="--i:' + Math.min(i, 10) + '"' + (open ? ' open' : '') + '><summary><span class="v2-badge accent">' + esc(chapterLabel(c.chapter)) + '</span><span class="v2-badge muted">' + esc(c.category) + '</span><h3>' + esc(c.name) + '</h3></summary>' +
        '<div class="circuit-body"><p class="circuit-summary">' + esc(c.summary) + '</p>' +
        '<section class="circuit-section"><h4>电路特点</h4><ul>' + listItems(c.features) + '</ul></section>' +
        '<section class="circuit-section"><h4>静态 / 直流分析步骤</h4><ol>' + listItems(c.static_steps) + '</ol></section>' +
        '<section class="circuit-section"><h4>动态 / 信号分析步骤</h4><ol>' + listItems(c.dynamic_steps) + '</ol></section>' +
        '<section class="circuit-section"><h4>适用场景</h4><ul>' + listItems(c.applications) + '</ul></section>' +
        '<section class="circuit-section circuit-warn"><h4>常见错误</h4><ul>' + listItems(c.common_mistakes) + '</ul></section>' +
        '<div class="circuit-links"><span>关联知识卡</span>' + cardChips + '</div>' +
        '<div class="circuit-links"><span>关联原题</span>' + qChips + '</div>' +
        '<div class="circuit-links"><span>关联 AI 自拟自测</span>' + ((c.related_quiz_ids || []).length ? '<span class="v2-badge accent">已关联 ' + c.related_quiz_ids.length + ' 题</span>' : '<span class="v2-badge muted">按知识点练习</span>') +
        '<button class="v2-btn small soft" type="button" data-v2-action="circuit-quiz" data-card="' + esc((c.card_ids || [])[0] || '') + '">' + icon('play') + '用关联知识点自测</button></div>' +
        '</div></details>';
    }).join('') + '</div>';
  }
  // ---------------------------------------------------------------- flashcards
  function flashCardsAll() { return DATA.flashcards && Array.isArray(DATA.flashcards.cards) ? DATA.flashcards.cards : []; }
  function flashEntry(id) { return flashState.cards && flashState.cards[id] ? flashState.cards[id] : null; }
  function flashDueCount() {
    const now = Date.now();
    return Object.keys(flashState.cards || {}).filter(function (id) {
      const e = flashState.cards[id]; return e && e.enrolled && e.due && new Date(e.due).getTime() <= now;
    }).length;
  }
  function filteredFlashcards() {
    const list = flashCardsAll();
    const now = Date.now();
    return list.filter(function (c) {
      if (flashFilter.chapter !== '' && String(c.chapter) !== String(flashFilter.chapter)) return false;
      if (flashFilter.kind === 'compare' && c.kind !== 'compare') return false;
      if (flashFilter.kind === 'concept' && c.kind !== 'concept') return false;
      const e = flashEntry(c.id);
      if (flashFilter.scope === 'queue' && !(e && e.enrolled)) return false;
      if (flashFilter.scope === 'due' && !(e && e.enrolled && e.due && new Date(e.due).getTime() <= now)) return false;
      return true;
    });
  }
  async function renderFlashcardsView() {
    const root = $('flashcards-root');
    root.innerHTML = viewHead('08', 'MEMORY CARDS', '记忆闪卡与易混对比', '正在载入闪卡…') + loadingView('正在准备闪卡…');
    let data;
    try { data = await ensureFlashcards(); }
    catch (error) {
      root.innerHTML = viewHead('08', 'MEMORY CARDS', '记忆闪卡与易混对比', '闪卡数据未能读取。') + errorView(error.message, 'retry-flashcards');
      return;
    }
    if (currentView !== 'flashcards') return;
    const cards = data.cards || [];
    const chapters = Array.from(new Set(cards.map(function (c) { return Number(c.chapter); }))).sort(function (a, b) { return a - b; });
    const chapterOptions = '<option value="">全部章节</option>' + chapters.map(function (ch) { return '<option value="' + ch + '">' + esc(chapterLabel(ch) + ' · ' + (CHAPTER_TITLES[ch] || '')) + '</option>'; }).join('');
    root.innerHTML = viewHead('08', 'MEMORY CARDS', '记忆闪卡与易混对比',
      '包含概念卡与易混对比卡：先主动回忆，再翻转核对，最后按“记得 / 模糊 / 忘记”自评，进入间隔复习队列。') +
      '<div class="v2-boundary gold">' + icon('info') + '<div><strong>AI 自拟辅助记忆，非原书答案。</strong> 闪卡是主动回忆工具，不是原书原文；关键结论请回查知识卡与教材。</div></div>' +
      '<div class="flash-toolbar"><label class="sr-only" for="flash-chapter">按章节筛选闪卡</label><select class="v2-select" id="flash-chapter">' + chapterOptions + '</select>' +
      '<label class="sr-only" for="flash-kind">按闪卡类型筛选</label><select class="v2-select" id="flash-kind"><option value="">全部类型</option><option value="concept">概念卡</option><option value="compare">易混对比</option></select>' +
      '<label class="sr-only" for="flash-scope">按复习状态筛选</label><select class="v2-select" id="flash-scope"><option value="all">全部卡片</option><option value="queue">我的复习队列</option><option value="due">今日到期</option></select>' +
      '<span class="flash-queue-status" id="flash-queue-status"></span></div><div class="flash-stage" id="flash-stage"></div>' +
      '<p class="flash-queue-note">间隔复习规则（AI 辅助安排）：忘记 → 约 10 分钟后；模糊 → 1 天后；记得 → 按 1 / 3 / 7 / 15 / 30 / 60 / 120 / 240 天逐级延后。记录只保存在当前浏览器。</p>';
    $('flash-chapter').value = flashFilter.chapter;
    $('flash-kind').value = flashFilter.kind;
    $('flash-scope').value = flashFilter.scope;
    renderFlashcardStage();
  }
  function handleFlashFilterChange(target) {
    if (!target) return;
    if (target.id === 'flash-chapter') flashFilter.chapter = target.value;
    if (target.id === 'flash-kind') flashFilter.kind = target.value;
    if (target.id === 'flash-scope') flashFilter.scope = target.value;
    flashCardFlipped = false;
    renderFlashcardStage();
  }
  function renderFlashcardStage() {
    const stage = $('flash-stage');
    if (!stage || !DATA.flashcards) return;
    const cards = filteredFlashcards();
    const enrolled = Object.keys(flashState.cards || {}).filter(function (id) { return flashState.cards[id] && flashState.cards[id].enrolled; }).length;
    const due = flashDueCount();
    const qsText = $('flash-queue-status');
    if (qsText) qsText.textContent = '复习队列 ' + enrolled + ' 张 · 今日到期 ' + due + ' 张';
    if (!cards.some(function (c) { return c.id === flashCurrentId; })) {
      flashCurrentId = cards.length ? cards[0].id : null;
      flashCardFlipped = false;
    }
    if (!cards.length) {
      stage.innerHTML = '<div class="v2-empty flash-empty"><strong>' + (flashFilter.scope === 'due' ? '今日没有到期卡片' : flashFilter.scope === 'queue' ? '复习队列还是空的' : '当前筛选没有闪卡') + '</strong><p>' +
        (flashFilter.scope === 'queue' ? '在“全部卡片”中翻转查看，点击“加入复习队列”，或直接自评即可自动加入。' : flashFilter.scope === 'due' ? '可以切换到“我的复习队列”或“全部卡片”继续复习。' : '请调整章节或类型筛选。') + '</p>' +
        '<div class="v2-spacer-top"><button class="v2-btn" type="button" data-v2-action="flash-scope-all">查看全部卡片</button></div></div>';
      return;
    }
    const idx = cards.findIndex(function (c) { return c.id === flashCurrentId; });
    const c = cards[idx];
    const entry = flashEntry(c.id);
    const isEnrolled = Boolean(entry && entry.enrolled);
    const kindLabel = c.kind === 'compare' ? '易混对比' : '概念卡';
    const compare = c.kind === 'compare' && Array.isArray(c.columns) && c.columns.length
      ? '<table class="compare-table"><thead><tr>' + c.columns.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        (c.rows || []).map(function (row) { return '<tr>' + row.map(function (cell) { return '<td>' + esc(cell) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table>'
      : '';
    const backBody = c.kind === 'compare' ? compare + '<p>' + esc(c.back) + '</p>' : '<p>' + esc(c.back) + '</p>';
    let queueHtml = '';
    if (isEnrolled) {
      const dueText = entry.due ? formatDateTime(entry.due) : '待安排';
      queueHtml = '<span class="v2-badge accent">已在复习队列</span><span class="v2-small v2-muted">下次复习：' + esc(dueText) + '</span>' +
        '<button class="v2-btn small ghost" type="button" data-v2-action="flash-unenroll">移出队列</button>';
    } else {
      queueHtml = '<button class="v2-btn small soft" type="button" data-v2-action="flash-enroll">' + icon('clock') + '加入间隔复习队列</button>';
    }
    stage.innerHTML = '<div class="flash-progress"><span>第 ' + (idx + 1) + ' / ' + cards.length + ' 张</span><span>' + esc(c.id) + '</span></div>' +
      '<div class="flashcard' + (flashCardFlipped ? ' is-flipped' : '') + '" id="flashcard" tabindex="0" role="button" aria-label="翻转闪卡：点击或按 Enter 查看背面">' +
      '<div class="flashcard-inner"><div class="flashcard-face flashcard-front ' + (c.kind === 'compare' ? 'is-compare' : 'is-concept') + '">' +
      '<div class="flashcard-kicker"><span class="v2-badge ' + (c.kind === 'compare' ? 'gold' : 'accent') + '">' + kindLabel + '</span><span>' + esc(chapterLabel(c.chapter)) + '</span><span class="v2-code">' + esc(c.card_ids.join(' / ')) + '</span></div>' +
      '<h3>' + esc(c.front) + '</h3><p>' + (c.kind === 'compare' ? '先在心里列出对比维度，再翻面核对。' : '先尝试回忆，再翻面核对答案。') + '</p>' +
      '<span class="flashcard-answer-label">点击卡片或“翻转查看背面” · AI 自拟辅助记忆</span></div>' +
      '<div class="flashcard-face flashcard-back ' + (c.kind === 'compare' ? 'is-compare' : 'is-concept') + '">' +
      '<div class="flashcard-kicker"><span class="v2-badge success">背面内容</span><span>' + esc(cardTitle(c.card_ids[0])) + '</span></div>' +
      backBody + '<span class="flashcard-answer-label">AI 自拟辅助记忆，非原书答案 · 关键词：' + esc((c.tags || []).join(' / ')) + '</span></div></div></div>' +
      '<div class="flash-controls"><button class="v2-btn small" type="button" data-v2-action="flash-prev">' + icon('arrow-left') + '上一张</button>' +
      '<button class="v2-btn small primary" id="flash-flip-btn" type="button" data-v2-action="flash-flip" aria-pressed="' + (flashCardFlipped ? 'true' : 'false') + '">' + icon('refresh') + (flashCardFlipped ? '翻回正面' : '翻转查看背面') + '</button>' +
      '<button class="v2-btn small" type="button" data-v2-action="flash-next">下一张' + icon('arrow-right') + '</button><span class="spacer"></span>' + queueHtml + '</div>' +
      '<div class="flash-rating-row"><span>翻转后自评：</span>' +
      '<button class="flash-rating again" type="button" data-v2-action="flash-rate" data-rating="again"' + (flashCardFlipped ? '' : ' disabled') + '>忘记</button>' +
      '<button class="flash-rating hard" type="button" data-v2-action="flash-rate" data-rating="hard"' + (flashCardFlipped ? '' : ' disabled') + '>模糊</button>' +
      '<button class="flash-rating good" type="button" data-v2-action="flash-rate" data-rating="good"' + (flashCardFlipped ? '' : ' disabled') + '>记得</button></div>' +
      '<p class="flash-queue-note">自评后会按间隔复习规则安排下一次复习；也可手动加入队列。</p>';
    bindFlashcardStageEvents();
    window.requestAnimationFrame(fitFlashcardHeight);
  }
  function bindFlashcardStageEvents() {
    const card = $('flashcard');
    if (!card) return;
    card.addEventListener('click', function () { toggleFlashFlip(); });
    card.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleFlashFlip(); }
    });
  }
  function toggleFlashFlip() {
    const card = $('flashcard');
    if (!card) return;
    flashCardFlipped = !flashCardFlipped;
    card.classList.toggle('is-flipped', flashCardFlipped);
    const btn = $('flash-flip-btn');
    if (btn) { btn.innerHTML = icon('refresh') + (flashCardFlipped ? '翻回正面' : '翻转查看背面'); btn.setAttribute('aria-pressed', flashCardFlipped ? 'true' : 'false'); }
    qsa('.flash-rating').forEach(function (b) { b.disabled = !flashCardFlipped; });
  }
  function fitFlashcardHeight() {
    const card = $('flashcard');
    if (!card) return;
    const faces = qsa('.flashcard-face', card);
    const h = Math.max.apply(null, faces.map(function (f) { return f.scrollHeight || 0; }).concat([320]));
    card.style.height = clamp(h + 2, 320, 760) + 'px';
  }
  function moveFlash(delta) {
    const cards = filteredFlashcards();
    if (!cards.length) return;
    const idx = cards.findIndex(function (c) { return c.id === flashCurrentId; });
    const next = (Math.max(0, idx) + delta + cards.length) % cards.length;
    flashCurrentId = cards[next].id;
    flashCardFlipped = false;
    renderFlashcardStage();
  }
  function flashAllView() {
    flashFilter.scope = 'all';
    const sel = $('flash-scope'); if (sel) sel.value = 'all';
    flashCardFlipped = false;
    renderFlashcardStage();
  }
  function enrollFlashcard() {
    if (!flashCurrentId) return;
    if (!flashState.cards) flashState.cards = {};
    const old = flashState.cards[flashCurrentId] || {};
    if (old.enrolled) { showToast('这张闪卡已经在复习队列中。'); return; }
    flashState.cards[flashCurrentId] = Object.assign({ box: 0, reviews: 0 }, old, { enrolled: true, due: new Date().toISOString() });
    saveFlashState();
    renderFlashcardStage();
    showToast('已加入间隔复习队列，现在到期。');
  }
  function unenrollFlashcard() {
    if (!flashCurrentId) return;
    const old = flashState.cards[flashCurrentId];
    if (!old || !old.enrolled) return;
    old.enrolled = false;
    saveFlashState();
    flashCardFlipped = false;
    renderFlashcardStage();
    showToast('已移出复习队列，闪卡本身仍可在全部卡片中查看。');
  }
  function rateFlashcard(rating) {
    if (!flashCardFlipped || flashRatingBusy) return;
    const cards = filteredFlashcards();
    const c = cards.find(function (x) { return x.id === flashCurrentId; });
    if (!c) return;
    const btn = qs('.flash-rating[data-rating="' + rating + '"]');
    if (btn) { btn.classList.add('is-picked'); }
    flashRatingBusy = true;
    const old = flashState.cards[c.id] || { box: 0, reviews: 0 };
    const now = new Date();
    let box = Number(old.box) || 0;
    let due, label;
    if (rating === 'again') {
      box = 0; due = new Date(now.getTime() + 10 * 60 * 1000); label = '10 分钟后';
    } else if (rating === 'hard') {
      box = Math.max(1, box); due = new Date(now.getTime() + 24 * 60 * 60 * 1000); label = '1 天后';
    } else {
      box = Math.min(8, box + 1);
      const days = [1, 3, 7, 15, 30, 60, 120, 240][box - 1] || 1;
      due = new Date(now.getTime() + days * 24 * 60 * 60 * 1000); label = days + ' 天后';
    }
    const beforeIndex = cards.findIndex(function (x) { return x.id === c.id; });
    flashState.cards[c.id] = Object.assign({}, old, {
      enrolled: true, box: box, due: due.toISOString(), lastRating: rating,
      lastReviewed: now.toISOString(), reviews: (Number(old.reviews) || 0) + 1
    });
    saveFlashState();
    showToast('已记录“' + (rating === 'again' ? '忘记' : rating === 'hard' ? '模糊' : '记得') + '”，下次复习约在' + label + '。');
    window.setTimeout(function () {
      flashRatingBusy = false;
      if (currentView !== 'flashcards') return;
      const after = filteredFlashcards();
      if (after.length) {
        let nextIdx;
        const currentAgain = after.findIndex(function (x) { return x.id === c.id; });
        if (currentAgain >= 0) nextIdx = (currentAgain + 1) % after.length;
        else nextIdx = Math.min(Math.max(0, beforeIndex), after.length - 1);
        flashCurrentId = after[nextIdx].id;
      }
      flashCardFlipped = false;
      renderFlashcardStage();
    }, 260);
  }

  // ---------------------------------------------------------------- glossary
  async function renderGlossaryView(opts) {
    const root = $('glossary-root');
    root.innerHTML = viewHead('09', 'GLOSSARY', '术语中英对照与符号单位', '正在载入术语…') + loadingView('正在载入术语表…');
    let data;
    try { data = await ensureGlossary(); }
    catch (error) {
      root.innerHTML = viewHead('09', 'GLOSSARY', '术语中英对照与符号单位', '术语数据未能读取。') + errorView(error.message, 'retry-glossary');
      return;
    }
    if (currentView !== 'glossary') return;
    if (opts && opts.glossarySearch !== undefined) glossaryState.search = opts.glossarySearch;
    const all = data.glossary || [];
    const chapters = Array.from(new Set(all.flatMap(function (g) { return g.chapters || []; }))).sort(function (a, b) { return a - b; });
    const letters = Array.from(new Set(all.map(function (g) { return g.letter; }).filter(Boolean))).sort();
    const chapterOptions = '<option value="">全部章节</option>' + chapters.map(function (ch) { return '<option value="' + ch + '">' + esc(chapterLabel(ch)) + '</option>'; }).join('');
    const letterOptions = '<option value="">全部字母</option>' + letters.map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; }).join('');
    root.innerHTML = viewHead('09', 'GLOSSARY', '术语中英对照与符号单位',
      '常见模拟电子技术术语的中英文、符号、单位与简要说明。支持关键词、章节与首字母筛选，适合写报告或读电路图时快速查阅。') +
      aiBoundary('术语释义为 AI 自拟辅助学习整理，非原书答案；符号与单位以具体教材章节和器件手册为准。') +
      '<div class="glossary-toolbar"><div class="mm-search-wrap" style="flex:1 1 240px;max-width:390px">' + icon('search') +
      '<label class="sr-only" for="glossary-search">搜索术语</label><input class="v2-input" id="glossary-search" type="search" placeholder="搜索英文、中文、符号或说明…" autocomplete="off"></div>' +
      '<label class="sr-only" for="glossary-chapter">按章节筛选术语</label><select class="v2-select" id="glossary-chapter">' + chapterOptions + '</select>' +
      '<label class="sr-only" for="glossary-letter">按首字母筛选术语</label><select class="v2-select" id="glossary-letter" style="min-width:115px">' + letterOptions + '</select>' +
      '<span class="glossary-count" id="glossary-count"></span></div><div class="glossary-list" id="glossary-list"></div>';
    $('glossary-search').value = glossaryState.search;
    $('glossary-chapter').value = glossaryState.chapter;
    $('glossary-letter').value = glossaryState.letter;
    renderGlossaryListHtml();
  }
  function renderGlossaryListHtml() {
    const box = $('glossary-list');
    if (!box || !DATA.glossary) return;
    const all = DATA.glossary.glossary || [];
    const terms = norm(glossaryState.search).trim().split(/\s+/).filter(Boolean);
    const filtered = all.filter(function (g) {
      if (glossaryState.chapter !== '' && (g.chapters || []).indexOf(Number(glossaryState.chapter)) < 0) return false;
      if (glossaryState.letter && g.letter !== glossaryState.letter) return false;
      if (!terms.length) return true;
      const hay = norm([g.id, g.term_en, g.term_zh, g.symbol, g.unit, g.description].join(' '));
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    });
    const count = $('glossary-count');
    if (count) count.textContent = '显示 ' + filtered.length + ' / ' + all.length + ' 条';
    if (!filtered.length) {
      box.innerHTML = '<div class="v2-empty"><strong>没有匹配的术语</strong><p>试试更短的英文或中文关键词，或清除首字母筛选。</p></div>';
      return;
    }
    box.innerHTML = filtered.map(function (g, i) {
      return '<article class="glossary-item" id="glossary-' + esc(g.id) + '" style="--i:' + Math.min(i, 10) + '"><div class="glossary-term"><strong>' + esc(g.term_zh) + '</strong><span class="en">' + esc(g.term_en) + '</span>' +
        (g.symbol || g.unit ? '<div><span class="symbol">' + esc(g.symbol || '—') + '</span><span class="unit">' + esc(g.unit || '') + '</span></div>' : '') + '</div>' +
        '<div><p class="glossary-desc">' + esc(g.description) + '</p><div class="glossary-chapters">' + (g.chapters || []).map(function (ch) { return '<span>' + esc(chapterLabel(ch)) + '</span>'; }).join('') + '</div></div></article>';
    }).join('');
  }
  function openGlossaryEntry(id) {
    const g = DATA.glossary && DATA.glossary.glossary ? DATA.glossary.glossary.find(function (x) { return x.id === id; }) : null;
    if (!g) return;
    glossaryState.search = g.term_en;
    glossaryState.chapter = '';
    glossaryState.letter = g.letter;
    go('glossary');
    window.setTimeout(function () {
      const el = $('glossary-' + id);
      if (el) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
    }, 180);
  }
  // ---------------------------------------------------------------- learning path
  async function renderPathView(opts) {
    const root = $('path-root');
    root.innerHTML = viewHead('10', 'LEARNING PATH', '学习路径与先修关系', '正在载入先修关系…') + loadingView('正在组织学习路径…');
    let lp;
    try { lp = await Promise.all([ensureLearningPath(), ensureQuizIndex()]).then(function (r) { return r[0]; }); }
    catch (error) {
      root.innerHTML = viewHead('10', 'LEARNING PATH', '学习路径与先修关系', '学习路径数据未能读取。') + errorView(error.message, 'retry-path');
      return;
    }
    if (currentView !== 'path') return;
    const nodes = lp.nodes || [];
    if (opts && opts.card && nodes.some(function (n) { return n.id === opts.card; })) pathState.selectedId = opts.card;
    if (!pathState.selectedId || !nodes.some(function (n) { return n.id === pathState.selectedId; })) pathState.selectedId = nodes[0] ? nodes[0].id : null;
    const grouped = new Map();
    nodes.forEach(function (n) {
      const ch = Number(n.chapter);
      if (!grouped.has(ch)) grouped.set(ch, []);
      grouped.get(ch).push(n);
    });
    const chapterKeys = Array.from(grouped.keys()).sort(function (a, b) { return a - b; });
    const chips = chapterKeys.map(function (ch) {
      const title = (grouped.get(ch)[0] && grouped.get(ch)[0].chapter_title) || CHAPTER_TITLES[ch] || '';
      return '<button class="path-stage-chip" type="button" data-v2-action="path-scroll-chapter" data-chapter="' + ch + '"><small>' + (ch === 0 ? '绪论' : '第' + ch + '章') + '</small><strong>' + esc(title) + '</strong></button>';
    }).join('');
    const chapterCards = chapterKeys.map(function (ch) {
      const title = (grouped.get(ch)[0] && grouped.get(ch)[0].chapter_title) || CHAPTER_TITLES[ch] || '';
      return '<section class="v2-card path-chapter-card" id="path-chapter-' + ch + '"><div class="path-chapter-head"><h3>' + esc((ch === 0 ? '绪论' : '第 ' + ch + ' 章') + ' · ' + title) + '</h3><span>' + grouped.get(ch).length + ' 个知识点</span></div>' +
        '<div class="path-node-grid">' + grouped.get(ch).map(function (n) {
          return '<button class="path-node-btn" type="button" data-v2-action="path-select" data-card="' + esc(n.id) + '" title="' + esc(n.title) + '"><small>' + esc(n.id) + '</small>' + esc(n.title) + '</button>';
        }).join('') + '</div></section>';
    }).join('');
    root.innerHTML = viewHead('10', 'LEARNING PATH', '学习路径与先修关系',
      '以课程知识卡为节点，查看每张卡的<strong>前置知识、后续知识与关联题目</strong>。路径只依据仓库知识卡的章节顺序与既有跨章关联整理，不编造教材外章节。') +
      aiBoundary('学习路径为 AI 自拟学习建议，非原书结论、非原书答案；关联原题仅提供只读检索入口。') +
      '<div class="path-mainline" aria-label="按章浏览知识点">' + chips + '</div>' +
      '<div class="path-layout"><div class="path-chapters">' + chapterCards + '</div>' +
      '<aside class="v2-card path-detail" id="path-detail" aria-live="polite"></aside></div>';
    renderPathDetailHtml();
    if (pathState.selectedId) {
      const btn = qs('.path-node-btn[data-card="' + CSS.escape(pathState.selectedId) + '"]');
      if (btn) btn.classList.add('is-active');
    }
  }
  function pathRelationButtons(edges, fromSide) {
    const lp = DATA.learningPath; if (!lp) return '';
    const map = new Map((lp.nodes || []).map(function (n) { return [n.id, n]; }));
    return edges.map(function (e) {
      const otherId = fromSide === 'incoming' ? e.from : e.to;
      const other = map.get(otherId);
      if (!other) return '';
      return '<button class="path-rel-item" type="button" data-v2-action="path-select" data-card="' + esc(otherId) + '"><strong>' + esc(other.title) + '</strong>' +
        '<small>' + esc(e.relation || '') + (e.basis ? ' · ' + esc(e.basis) : '') + '</small></button>';
    }).join('');
  }
  function renderPathDetailHtml() {
    const box = $('path-detail');
    const lp = DATA.learningPath;
    if (!box || !lp) return;
    const nodes = lp.nodes || [];
    const node = nodes.find(function (n) { return n.id === pathState.selectedId; });
    if (!node) { box.innerHTML = '<div class="v2-empty"><strong>请选择一个知识点</strong><p>点击左侧知识点查看前置、后续与关联题目。</p></div>'; return; }
    const edges = lp.edges || [];
    const incoming = edges.filter(function (e) { return e.to === node.id; });
    const outgoing = edges.filter(function (e) { return e.from === node.id; });
    const relatedQ = getAllQuestions().filter(function (q) { return (q.knowledge_tags || []).indexOf(node.id) >= 0; }).slice(0, 6);
    const info = DATA.quizIndex && DATA.quizIndex.by_card ? DATA.quizIndex.by_card[node.id] : null;
    const incomingHtml = incoming.length ? pathRelationButtons(incoming, 'incoming') : '<p class="path-rel-empty">这是当前路径的起点之一，没有已整理的前置知识。</p>';
    const outgoingHtml = outgoing.length ? pathRelationButtons(outgoing, 'outgoing') : '<p class="path-rel-empty">暂无已整理的后续知识，可结合章节顺序继续复习。</p>';
    const qHtml = relatedQ.length ? relatedQ.map(function (q) {
      return '<button class="v2-chip" type="button" data-v2-action="path-question" data-id="' + esc(q.question_id) + '" title="到原题题库检索">' + esc(q.original_number) + ' · ' + esc(q.question_id) + '</button>';
    }).join('') : '<span class="v2-small v2-muted">当前知识卡没有确认关联的原题。</span>';
    box.innerHTML = '<p class="v2-eyebrow"><span>' + (node.chapter === 0 ? 'INTRO' : 'CH' + pad2(node.chapter)) + '</span>LEARNING NODE</p>' +
      '<h3>' + esc(node.title) + '</h3>' +
      '<p class="kc-detail-source">' + esc(node.id) + ' · ' + esc(chapterLabel(node.chapter) + ' · ' + (node.chapter_title || CHAPTER_TITLES[node.chapter] || '')) + ' · § ' + esc(node.section) + '</p>' +
      '<p>' + esc(node.summary) + '</p>' +
      '<div class="path-relation-block"><h4>' + icon('arrow-left') + '前置知识（' + incoming.length + '）</h4><div class="path-rel-list">' + incomingHtml + '</div></div>' +
      '<div class="path-relation-block"><h4>' + icon('arrow-right') + '后续知识（' + outgoing.length + '）</h4><div class="path-rel-list">' + outgoingHtml + '</div></div>' +
      '<div class="path-relation-block"><h4>' + icon('book') + '关联原题（只读检索）</h4><div class="path-related-row">' + qHtml + '</div></div>' +
      '<div class="path-relation-block"><h4>' + icon('quiz') + '关联 AI 自拟自测（' + (info ? info.count : 0) + ' 题）</h4>' +
      '<button class="v2-btn small primary" type="button" data-v2-action="path-quiz" data-card="' + esc(node.id) + '" data-chapter="' + node.chapter + '" ' + (info && info.count ? '' : 'disabled') + '>' + icon('play') + '练习该知识点</button></div>' +
      '<div class="path-relation-block"><button class="v2-btn small" type="button" data-open-card="' + esc(node.id) + '">' + icon('bulb') + '查看完整知识卡</button></div>';
    qsa('.path-node-btn').forEach(function (btn) { btn.classList.toggle('is-active', btn.getAttribute('data-card') === node.id); });
    qsa('.path-stage-chip').forEach(function (chip) { chip.classList.toggle('is-active', Number(chip.getAttribute('data-chapter')) === Number(node.chapter)); });
  }
  function selectPathNode(id) {
    pathState.selectedId = id;
    renderPathDetailHtml();
    if (window.innerWidth <= 900) {
      const detail = $('path-detail');
      if (detail) detail.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
  }
  function scrollToPathChapter(ch) {
    const el = $('path-chapter-' + ch);
    if (el) el.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }

  // ---------------------------------------------------------------- backup & data
  function listStorageKeys() {
    try { return Object.keys(window.localStorage).filter(function (k) { return k.indexOf(STORAGE_PREFIX) === 0; }).sort(); }
    catch (error) { return []; }
  }
  function storageBytes(keys) {
    let n = 0;
    keys.forEach(function (k) { try { const v = window.localStorage.getItem(k) || ''; n += k.length + v.length; } catch (error) { /* ignore */ } });
    return n;
  }
  function humanBytes(n) { return n < 1024 ? n + ' 字符' : (n / 1024).toFixed(1) + ' KB'; }
  function renderDataView() {
    const root = $('data-root');
    if (!root) return;
    const keys = listStorageKeys();
    const stats = getBankStats();
    const attempted = Object.keys(quizState.perQuestion || {}).length;
    const wrong = Object.keys(quizState.wrong || {}).length;
    const flashCount = Object.keys(flashState.cards || {}).filter(function (id) { return flashState.cards[id] && flashState.cards[id].enrolled; }).length;
    const keyRows = keys.length ? keys.map(function (k) {
      let len = 0; try { len = (window.localStorage.getItem(k) || '').length; } catch (error) { /* ignore */ }
      return '<li><code>' + esc(k) + '</code><span>' + humanBytes(len) + '</span></li>';
    }).join('') : '<li><code>还没有 my-course-skill:* 学习记录</code><span>0</span></li>';
    root.innerHTML = viewHead('11', 'DATA & BACKUP', '备份恢复与说明',
      '把原题收藏、已掌握、自测进度、错题、闪卡记录、主题与最近学习记录一键导出为 JSON；也可以导入恢复或清空。所有数据都只保存在当前浏览器，不上传服务器。') +
      '<div class="v2-boundary">' + icon('info') + '<div><strong>隐私说明：</strong>本页不连接后端、不需要账号；所有学习记录都在你的 <code class="v2-code">localStorage</code>。清除浏览器站点数据也会移除它们，建议定期备份。</div></div>' +
      '<div class="data-grid"><section class="v2-card data-card"><h3>一键备份与恢复</h3><p>导出的 JSON 仅包含 <code class="v2-code">my-course-skill:</code> 前缀的本助手数据，不会读取其他网站或无关本地存储。</p>' +
      '<div class="data-summary"><div><span>原题收藏 / 已掌握</span><strong>' + stats.favorites + ' / ' + stats.mastered + '</strong></div>' +
      '<div><span>自测已做 / 错题</span><strong>' + attempted + ' / ' + wrong + '</strong></div>' +
      '<div><span>闪卡复习队列</span><strong>' + flashCount + ' 张</strong></div>' +
      '<div><span>当前学习记录</span><strong>' + keys.length + ' 项 · ' + esc(humanBytes(storageBytes(keys))) + '</strong></div></div>' +
      '<div class="data-actions"><button class="v2-btn primary" type="button" data-v2-action="backup-export">' + icon('download') + '导出全部学习数据 JSON</button>' +
      '<label class="v2-btn data-file-label">' + icon('upload') + '<span>导入 JSON 恢复</span><input id="backup-file-input" type="file" accept=".json,application/json"></label>' +
      '<button class="v2-btn outline-danger" type="button" data-v2-action="backup-clear">' + icon('trash') + '清空全部学习数据</button></div>' +
      '<p class="v2-meta" style="color:var(--v2-faint);font-size:.72rem;line-height:1.7;margin:12px 0 0">导入会先校验文件并再次确认，然后覆盖当前同前缀学习数据并刷新页面；原始题库数据不会被导入操作修改。</p>' +
      '<ul class="data-keys" aria-label="当前本地存储">' + keyRows + '</ul></section>' +
      '<div style="display:flex;flex-direction:column;gap:15px"><section class="v2-card data-card"><h3>两类内容边界</h3>' +
      '<div class="data-split"><div><strong>原书题目区</strong><p>只检索题干、出处、题图与原书答案位置；不提供 AI 解答、解析、步骤或提示；随机抽题不显示答案位置。</p></div>' +
      '<div><strong>AI 自拟自测区</strong><p>自测题、公式、电路卡、闪卡、术语与学习路径为 AI 自拟辅助学习内容；允许含答案/解析，用于自动判分与复盘，<strong>非原书习题、非原书答案</strong>。</p></div></div></section>' +
      '<section class="v2-card data-card"><h3>数据文件位置（相对 docs/）</h3><ul class="data-note-list"><li><code>data/questions.json</code>：原题只读题库（不改题干/不增删）</li>' +
      '<li><code>data/quiz/CH01.json … CH11.json</code>：AI 自拟自测题，按章加载；<code>data/quiz_index.json</code> 为索引，<code>data/quiz/_progress.json</code> 为生成进度</li>' +
      '<li><code>data/knowledge_cards.json</code>、<code>mindmap.json</code>、<code>learning_path.json</code>：知识卡与导图/路径</li>' +
      '<li><code>data/formulas.json</code>、<code>circuits.json</code>、<code>flashcards.json</code>、<code>glossary.json</code>：公式、典型电路、闪卡、术语</li>' +
      '<li><code>assets/CHxx/…</code>：原题题图，与 <code>assets</code> 字段相对路径一致</li></ul>' +
      '<p class="v2-meta" style="margin:11px 0 0;font-size:.72rem;color:var(--v2-faint)">部署：GitHub Pages 保持 <code>main</code> + <code>/docs</code>；所有资源使用相对路径。</p></section></div></div>';
  }
  function exportBackup() {
    const keys = listStorageKeys();
    const data = {};
    keys.forEach(function (k) {
      try { data[k] = JSON.parse(window.localStorage.getItem(k)); }
      catch (error) { data[k] = window.localStorage.getItem(k); }
    });
    const payload = {
      app: 'modian-learning-assistant', type: 'learning-data-backup', schema_version: '1.0',
      exported_at: new Date().toISOString(), keys: Object.keys(data), data: data
    };
    const stamp = formatFileStamp(new Date());
    downloadFile('模电学习助手_全部学习数据_' + stamp + '.json', JSON.stringify(payload, null, 2), 'application/json');
    showToast('已导出全部学习数据（' + keys.length + ' 项）。');
  }
  async function importBackupFile(file) {
    if (!file) return;
    let obj;
    try { obj = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); }
    catch (error) { showToast('导入失败：文件不是有效的 JSON。'); return; }
    const data = obj && typeof obj === 'object' && !Array.isArray(obj) && obj.data && typeof obj.data === 'object' && !Array.isArray(obj.data) ? obj.data : null;
    if (!data) { showToast('导入失败：这不是本学习助手导出的备份文件（缺少 data 对象）。'); return; }
    const allowed = Object.keys(KEYS).map(function (k) { return KEYS[k]; });
    const entries = [];
    for (const key of Object.keys(data)) {
      if (allowed.indexOf(key) < 0) continue;
      const value = data[key];
      if (!value || typeof value !== 'object' || Array.isArray(value)) {
        showToast('导入失败：备份中的 ' + key + ' 格式不正确。'); return;
      }
      entries.push([key, value]);
    }
    if (!entries.length) { showToast('导入失败：备份里没有可恢复的本助手学习数据。'); return; }
    const ok = await askConfirm({
      title: '导入并覆盖当前学习数据？',
      message: '将从备份恢复 ' + entries.length + ' 项数据（收藏/掌握、自测/错题、闪卡、偏好/主题），覆盖当前同名记录并刷新页面。此操作不可撤销，其他网站的数据不受影响。',
      okText: '确认恢复', danger: true
    });
    if (!ok) return;
    try {
      allowed.forEach(function (k) { window.localStorage.removeItem(k); });
      entries.forEach(function (pair) { window.localStorage.setItem(pair[0], JSON.stringify(pair[1])); });
    } catch (error) { showToast('恢复失败：' + error.message); return; }
    showToast('已恢复 ' + entries.length + ' 项学习数据，正在刷新页面…');
    window.setTimeout(function () { window.location.reload(); }, 500);
  }
  async function clearAllLearningData() {
    if (!listStorageKeys().length) { showToast('当前没有可清空的学习数据。'); return; }
    const first = await askConfirm({
      title: '清空全部学习数据？',
      message: '将删除当前浏览器中全部 my-course-skill:* 学习记录：原题收藏/已掌握、自测进度与错题、闪卡复习队列、主题与最近学习计划。',
      okText: '继续清空', danger: true
    });
    if (!first) return;
    const second = await askConfirm({
      title: '再次确认：此操作不可恢复',
      message: '删除后无法恢复（除非你已有导出的 JSON 备份）。确定永久清空全部学习数据吗？',
      okText: '永久清空', danger: true
    });
    if (!second) return;
    try { listStorageKeys().forEach(function (k) { window.localStorage.removeItem(k); }); }
    catch (error) { showToast('清空失败：' + error.message); return; }
    showToast('已清空全部学习数据，正在刷新页面…');
    window.setTimeout(function () { window.location.reload(); }, 450);
  }
  function applyBankFilter(filter) { openBankFilter(filter); }
  function openSearchDialog() { openDialog($('v2-search-dialog')); const input = $('v2-global-search'); if (input) { input.focus(); if (!input.value.trim()) renderSearchSuggestions(); } }

  // ---------------------------------------------------------------- global search
  function renderSearchSuggestions() {
    const box = $('v2-search-results');
    if (!box) return;
    box.innerHTML = '<div class="search-empty"><strong>搜索整座学习台</strong><span>覆盖知识点、原题、AI 自拟自测题、公式与术语；选中结果会跳转到对应模块。</span>' +
      '<div class="search-suggestion">' + ['PN 结', '共射放大电路', '负反馈', '功放效率', '密勒效应', '稳压二极管'].map(function (s) {
        return '<button class="v2-chip" type="button" data-search-suggestion="' + esc(s) + '">' + esc(s) + '</button>';
      }).join('') + '</div></div>';
  }
  function searchGroupHtml(title, iconName, items) {
    if (!items.length) return '';
    return '<section class="search-group"><p class="search-group-title">' + icon(iconName) + esc(title) + ' · ' + items.length + '</p>' +
      items.map(function (item) { return item.html; }).join('') + '</section>';
  }
  function searchResultHtml(kind, id, title, subtitle, typeLabel, iconName) {
    return '<button class="search-result" type="button" data-search-result="' + esc(kind) + '" data-id="' + esc(id) + '">' +
      '<span class="search-result-icon">' + icon(iconName) + '</span><span class="search-result-copy"><strong>' + esc(title) + '</strong><small>' + esc(subtitle) + '</small></span>' +
      '<span class="search-result-type">' + esc(typeLabel) + '</span></button>';
  }
  async function runGlobalSearch(query) {
    const token = ++searchToken;
    const q = str(query);
    const box = $('v2-search-results');
    if (!box) return;
    if (!q) { renderSearchSuggestions(); return; }
    box.innerHTML = '<div class="search-loading"><span class="v2-spinner" aria-hidden="true"></span><span>正在检索知识点、原题、自测题、公式与术语…</span></div>';
    let index, kc, formulas, glossary;
    try {
      const loaded = await Promise.all([ensureQuizIndex(), ensureKnowledgeCards(), ensureFormulas(), ensureGlossary()]);
      index = loaded[0]; kc = loaded[1]; formulas = loaded[2]; glossary = loaded[3];
      const chapters = Object.keys(index.by_chapter || {}).map(Number).filter(function (ch) { return index.by_chapter[ch] && index.by_chapter[ch].count > 0; });
      await Promise.all(chapters.map(loadQuizChapter));
    } catch (error) {
      if (token === searchToken) box.innerHTML = '<div class="search-empty"><strong>检索数据未能载入</strong><span>' + esc(error.message) + '</span></div>';
      return;
    }
    if (token !== searchToken || !$('v2-search-dialog').open) return;
    const terms = norm(q).split(/\s+/).filter(Boolean);
    const match = function () {
      const hay = norm(Array.prototype.slice.call(arguments).join(' '));
      return terms.every(function (t) { return hay.indexOf(t) >= 0; });
    };
    const knowledge = (kc.cards || []).filter(function (c) {
      return match(c.card_id, c.title, c.core, c.trigger, c.boundary, c.section, (c.tags || []).join(' '), (c.steps || []).join(' '));
    });
    const original = getAllQuestions().filter(function (q2) {
      return match(q2.question_id, q2.original_number, q2.stem, q2.type, q2.section, (q2.options || []).join(' '), (q2.knowledge_tags || []).join(' '));
    });
    const quizAll = [];
    DATA.quizChapters.forEach(function (list) { list.forEach(function (q2) { quizAll.push(q2); }); });
    const quiz = quizAll.filter(function (q2) {
      return match(q2.id, q2.stem, (q2.options || []).map(function (o) { return o.text; }).join(' '), q2.explanation, (q2.tags || []).join(' '), q2.knowledge_card_id, cardTitle(q2.knowledge_card_id));
    });
    const form = (formulas.formulas || []).filter(function (f) {
      return match(f.id, f.name, f.formula, f.conditions, f.pitfalls, f.category, (f.variables || []).map(function (v) { return [v.symbol, v.meaning, v.unit].join(' '); }).join(' '));
    });
    const gloss = (glossary.glossary || []).filter(function (g) {
      return match(g.term_en, g.term_zh, g.symbol, g.unit, g.description);
    });
    const total = knowledge.length + original.length + quiz.length + form.length + gloss.length;
    if (!total) {
      box.innerHTML = '<div class="search-empty"><strong>没有找到“' + esc(q) + '”</strong><span>试试更短的关键词，或搜索“二极管”“反馈”“文氏电桥”等。</span>' +
        '<div class="search-suggestion">' + ['二极管', '反馈', '文氏电桥', '滤波'].map(function (s) { return '<button class="v2-chip" type="button" data-search-suggestion="' + esc(s) + '">' + esc(s) + '</button>'; }).join('') + '</div></div>';
      return;
    }
    const quizByCardTitle = function (q2) { return cardTitle(q2.knowledge_card_id); };
    const groups = [];
    groups.push(searchGroupHtml('知识点', 'bulb', knowledge.slice(0, 5).map(function (c) {
      return { html: searchResultHtml('knowledge', c.card_id, c.title, c.card_id + ' · ' + chapterLabel(c.chapter) + ' · ' + compact(c.core, 74), '知识点', 'bulb') };
    })));
    groups.push(searchGroupHtml('原书原题（只读）', 'book', original.slice(0, 5).map(function (q2) {
      return { html: searchResultHtml('question', q2.question_id, q2.original_number + ' · ' + compact(q2.stem, 62), q2.question_id + ' · ' + chapterLabel(q2.chapter) + ' · ' + q2.type, '原题', 'book') };
    })));
    groups.push(searchGroupHtml('AI 自拟自测', 'quiz', quiz.slice(0, 5).map(function (q2) {
      return { html: searchResultHtml('quiz', q2.id, compact(q2.stem, 66), q2.id + ' · ' + quizTypeLabel(q2.type) + ' · ' + quizByCardTitle(q2), '自测', 'quiz') };
    })));
    groups.push(searchGroupHtml('公式', 'formula', form.slice(0, 5).map(function (f) {
      return { html: searchResultHtml('formula', f.id, f.name, f.id + ' · ' + compact(f.formula, 70), '公式', 'formula') };
    })));
    groups.push(searchGroupHtml('术语', 'abc', gloss.slice(0, 5).map(function (g) {
      return { html: searchResultHtml('glossary', g.id, g.term_zh + ' · ' + g.term_en, (g.symbol ? g.symbol + ' · ' : '') + compact(g.description, 72), '术语', 'abc') };
    })));
    box.innerHTML = '<p class="v2-meta" style="margin:0 0 8px;color:var(--v2-faint);font-size:.72rem">找到 ' + total + ' 条结果；每组最多显示 5 条。' +
      (original.length ? ' 原题结果只跳转检索，不提供 AI 答案。' : '') + '</p>' + groups.join('');
  }
  async function handleSearchResult(kind, id) {
    closeDialog($('v2-search-dialog'));
    const delay = reducedMotion() ? 0 : 200;
    if (kind === 'knowledge') {
      go('knowledge');
      window.setTimeout(function () { openCardDetail(id); }, delay + 30);
    } else if (kind === 'question') {
      window.setTimeout(function () { jumpToBankQuestion(id); }, delay);
    } else if (kind === 'quiz') {
      window.setTimeout(function () { openQuizPreview(id); }, delay);
    } else if (kind === 'formula') {
      formulaState.search = ''; formulaState.category = ''; formulaState.selectedId = id;
      window.setTimeout(function () { go('formulas'); }, delay);
    } else if (kind === 'glossary') {
      window.setTimeout(function () { openGlossaryEntry(id); }, delay);
    }
  }
  async function openQuizPreview(id) {
    let q = questionFromCache(id);
    if (!q) {
      try { await loadQuizChapter(chapterFromQuizId(id)); q = questionFromCache(id); }
      catch (error) { showToast('自测题读取失败：' + error.message); return; }
    }
    if (!q) { showToast('未找到这道自测题。'); return; }
    const opts = optionsFor(q);
    const optsHtml = opts.length ? '<div class="quiz-options" role="group" aria-label="自测题选项">' + opts.map(function (o) { return optionHtml(q, o, null, true, true); }).join('') + '</div>' : '';
    const body = '<div class="quiz-question-top"><span class="v2-badge accent">' + quizTypeLabel(q.type) + '</span><span class="v2-badge muted">' + esc(q.difficulty) + '</span>' +
      '<span class="v2-badge">' + esc(q.knowledge_card_id) + ' · ' + esc(cardTitle(q.knowledge_card_id)) + '</span><span class="v2-badge muted">' + esc(q.id) + '</span></div>' +
      '<div class="quiz-stem">' + esc(q.stem) + '</div>' + optsHtml +
      '<div class="quiz-feedback"><div class="quiz-feedback-title">' + icon('info') + '参考答案与 AI 自拟解析</div>' +
      '<p class="quiz-answer-line">正确答案：<b>' + esc(correctAnswerText(q)) + '</b></p><p class="quiz-explanation"><strong>AI 自拟解析：</strong>' + esc(q.explanation) + '</p></div>' +
      '<p class="v2-meta" style="color:var(--v2-faint);font-size:.71rem;margin:10px 0 0">' + esc(AI_DISCLAIMER) + '</p>' +
      '<div class="v2-modal-actions" style="justify-content:flex-start"><button class="v2-btn primary" type="button" data-v2-action="search-start-quiz" data-id="' + esc(q.id) + '">' + icon('play') + '开始单题自测</button>' +
      '<button class="v2-btn" type="button" data-v2-close-dialog>关闭</button></div>';
    openV2Modal({ kicker: 'AI SELF-TEST PREVIEW', title: 'AI 自拟自测题预览', body: body });
  }
  async function startSingleQuizById(id) {
    let q = questionFromCache(id);
    if (!q) {
      try { await loadQuizChapter(chapterFromQuizId(id)); q = questionFromCache(id); }
      catch (error) { showToast('自测题读取失败：' + error.message); return; }
    }
    if (!q) return;
    closeV2Modal();
    window.setTimeout(function () { startQuizWithQuestions([q], { label: '单题自测 · ' + q.id, mode: 'immediate' }); }, reducedMotion() ? 0 : 190);
  }

  // ---------------------------------------------------------------- event wiring
  function handleAction(action, el, event) {
    switch (action) {
      case 'dashboard-random': quickStartQuiz(); break;
      case 'dashboard-continue': {
        const target = prefs.lastView && VIEWS.includes(prefs.lastView) && prefs.lastView !== 'dashboard' ? prefs.lastView : 'bank';
        go(target);
        break;
      }
      case 'dash-chapter': openBankFilter({ chapter: el.getAttribute('data-chapter') }); break;
      case 'dash-weak': {
        const kind = el.getAttribute('data-kind');
        const key = el.getAttribute('data-key');
        if (kind === 'chapter') openQuizWithPrefill({ chapter: key, count: 10 });
        else openQuizWithPrefill({ cardId: key, count: 10 });
        break;
      }
      case 'go-mistakes': go('mistakes'); break;
      case 'go-mindmap': go('mindmap'); break;
      case 'go-formulas': go('formulas'); break;
      case 'go-flashcards': go('flashcards'); break;
      case 'retry-quiz-setup': quizSession = null; renderQuizView(); break;
      case 'quiz-reset': resetQuizForm(); break;
      case 'quiz-prev': moveQuiz(-1); break;
      case 'quiz-next': moveQuiz(1); break;
      case 'quiz-check': checkCurrentAnswer(); break;
      case 'quiz-submit': submitQuiz(); break;
      case 'quiz-goto': gotoQuiz(Number(el.getAttribute('data-index'))); break;
      case 'quiz-flag': toggleFlagCurrent(); break;
      case 'quiz-new': leaveQuizToSetup(); break;
      case 'quiz-print-questions': printQuizSheet(false); break;
      case 'quiz-print-answers': printQuizSheet(true); break;
      case 'quiz-retry-wrong': retryWrongFromSession(); break;
      case 'quiz-review-scroll': closeV2Modal(); { const t = qs('.quiz-review-head'); if (t) t.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); } break;
      case 'quiz-result-close': closeV2Modal(); break;
      case 'mistake-remove': removeWrong(el.getAttribute('data-id')); break;
      case 'mistake-retry': retryWrongById(el.getAttribute('data-id')); break;
      case 'mistake-retry-all': retryWrongList(); break;
      case 'mistake-start-quiz': go('quiz'); break;
      case 'mistake-print': printWrongBook(); break;
      case 'mistake-export-json': exportWrongBook('json'); break;
      case 'mistake-export-csv': exportWrongBook('csv'); break;
      case 'mistake-clear': clearWrongBook(); break;
      case 'retry-mistakes': renderMistakesView(); break;
      case 'retry-knowledge': renderKnowledgeView(); break;
      case 'retry-mindmap': renderMindmapView(); break;
      case 'retry-formulas': renderFormulasView(); break;
      case 'retry-circuits': renderCircuitsView(); break;
      case 'retry-flashcards': renderFlashcardsView(); break;
      case 'retry-glossary': renderGlossaryView(); break;
      case 'retry-path': renderPathView(); break;
      case 'knowledge-question': {
        const id = el.getAttribute('data-id');
        closeV2Modal();
        window.setTimeout(function () { jumpToBankQuestion(id); }, reducedMotion() ? 0 : 190);
        break;
      }
      case 'knowledge-quiz': {
        const card = el.getAttribute('data-card');
        const chapter = el.getAttribute('data-chapter');
        closeV2Modal();
        window.setTimeout(function () { openQuizWithPrefill({ cardId: card, chapter: chapter, count: 10 }); }, reducedMotion() ? 0 : 190);
        break;
      }
      case 'mm-zoom-in': zoomMindmap(1.15); break;
      case 'mm-zoom-out': zoomMindmap(0.87); break;
      case 'mm-fit': mmFit(); break;
      case 'mm-expand-all': mmExpandAll(); break;
      case 'mm-collapse-all': mmCollapseAll(); break;
      case 'formula-select': formulaState.selectedId = el.getAttribute('data-id'); renderFormulaListHtml(); break;
      case 'circuit-question': jumpToBankQuestion(el.getAttribute('data-id')); break;
      case 'circuit-quiz': openQuizWithPrefill({ cardId: el.getAttribute('data-card'), count: 10 }); break;
      case 'flash-prev': moveFlash(-1); break;
      case 'flash-next': moveFlash(1); break;
      case 'flash-flip': toggleFlashFlip(); break;
      case 'flash-enroll': enrollFlashcard(); break;
      case 'flash-unenroll': unenrollFlashcard(); break;
      case 'flash-rate': rateFlashcard(el.getAttribute('data-rating')); break;
      case 'flash-scope-all': flashAllView(); break;
      case 'path-select': selectPathNode(el.getAttribute('data-card')); break;
      case 'path-scroll-chapter': scrollToPathChapter(el.getAttribute('data-chapter')); break;
      case 'path-question': jumpToBankQuestion(el.getAttribute('data-id')); break;
      case 'path-quiz': openQuizWithPrefill({ cardId: el.getAttribute('data-card'), chapter: el.getAttribute('data-chapter'), count: 10 }); break;
      case 'backup-export': exportBackup(); break;
      case 'backup-clear': clearAllLearningData(); break;
      case 'search-start-quiz': startSingleQuizById(el.getAttribute('data-id')); break;
      default: break;
    }
  }
  function isEditable(el) {
    return Boolean(el && el.closest && el.closest('input, textarea, select, [contenteditable="true"]'));
  }
  function handleDocumentClick(event) {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const closeBtn = target.closest('[data-v2-close-dialog]');
    if (closeBtn) {
      const dialog = closeBtn.closest('dialog');
      closeDialog(dialog);
      return;
    }
    const viewBtn = target.closest('[data-view]');
    if (viewBtn && !target.closest('.v2-modal')) {
      event.preventDefault();
      go(viewBtn.getAttribute('data-view'));
      return;
    }
    const navLink = target.closest('[data-v2-nav]');
    if (navLink) {
      event.preventDefault();
      go(navLink.getAttribute('data-v2-nav') || 'dashboard');
      return;
    }
    const mmToggle = target.closest('[data-mm-toggle]');
    if (mmToggle) {
      handleMindmapToggle(mmToggle.getAttribute('data-mm-toggle'));
      return;
    }
    const actionEl = target.closest('[data-v2-action]');
    if (actionEl) {
      handleAction(actionEl.getAttribute('data-v2-action'), actionEl, event);
      return;
    }
    const openCard = target.closest('[data-open-card]');
    if (openCard) {
      if (openCard.closest('#mm-tree')) selectMindmapLeaf(openCard.getAttribute('data-open-card'));
      openCardDetail(openCard.getAttribute('data-open-card'));
      return;
    }
    const option = target.closest('[data-quiz-option]');
    if (option) {
      handleOptionKey(option.getAttribute('data-quiz-option'));
      return;
    }
    const searchResult = target.closest('[data-search-result]');
    if (searchResult) {
      handleSearchResult(searchResult.getAttribute('data-search-result'), searchResult.getAttribute('data-id'));
      return;
    }
    const suggestion = target.closest('[data-search-suggestion]');
    if (suggestion) {
      const input = $('v2-global-search');
      if (input) { input.value = suggestion.getAttribute('data-search-suggestion'); runGlobalSearch(input.value); input.focus(); }
      return;
    }
  }
  function handleInput(event) {
    const target = event.target;
    if (!target) return;
    if (target.id === 'quiz-fill-input') {
      const s = quizSession;
      if (!s || s.finished || !s.questions[s.index]) return;
      if (s.graded[s.questions[s.index].id]) return;
      const q = s.questions[s.index];
      if (target.value.trim()) s.answers[q.id] = target.value; else delete s.answers[q.id];
      updateQuizProgressUi();
      return;
    }
    if (target.id === 'v2-global-search') {
      if (searchTimer) window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(function () { runGlobalSearch(target.value); }, 150);
      return;
    }
    if (target.id === 'formula-search') {
      formulaState.search = target.value;
      renderFormulaListHtml();
      return;
    }
    if (target.id === 'knowledge-search') {
      knowledgeState.search = target.value;
      renderKnowledgeListHtml();
      return;
    }
    if (target.id === 'mm-search') {
      mmState.search = target.value;
      applyMindmapSearch();
      return;
    }
    if (target.id === 'circuit-search') {
      circuitState.search = target.value;
      renderCircuitListHtml();
      return;
    }
    if (target.id === 'glossary-search') {
      glossaryState.search = target.value;
      renderGlossaryListHtml();
      return;
    }
  }
  function handleChange(event) {
    const target = event.target;
    if (!target) return;
    if (target.matches('[data-quiz-config]')) { updateQuizEstimate(); return; }
    if (target.id === 'mistake-chapter') {
      mistakeState.filterChapter = target.value;
      renderMistakesView();
      return;
    }
    if (target.id === 'knowledge-chapter') {
      knowledgeState.chapter = target.value;
      renderKnowledgeListHtml();
      return;
    }
    if (target.id === 'formula-category') {
      formulaState.category = target.value;
      renderFormulaListHtml();
      return;
    }
    if (target.id === 'circuit-category') {
      circuitState.category = target.value;
      renderCircuitListHtml();
      return;
    }
    if (target.id === 'glossary-chapter') {
      glossaryState.chapter = target.value;
      renderGlossaryListHtml();
      return;
    }
    if (target.id === 'glossary-letter') {
      glossaryState.letter = target.value;
      renderGlossaryListHtml();
      return;
    }
    if (target.id === 'flash-chapter' || target.id === 'flash-kind' || target.id === 'flash-scope') {
      handleFlashFilterChange(target);
      return;
    }
    if (target.id === 'backup-file-input') {
      importBackupFile(target.files && target.files[0]);
      target.value = '';
      return;
    }
  }
  function handleSubmit(event) {
    const form = event.target;
    if (!form) return;
    if (form.id === 'quiz-setup-form') {
      event.preventDefault();
      startQuizFromForm();
      return;
    }
    if (form.id === 'formula-calc-form') {
      event.preventDefault();
      runFormulaCalc();
      return;
    }
  }
  function handleKeydown(event) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSearchDialog();
      return;
    }
    if (event.key === 'Escape') {
      if ($('v2-sidebar') && $('v2-sidebar').classList.contains('is-open')) closeMobileNav();
      return;
    }
    if (document.querySelector('dialog[open]')) return;
    if (currentView !== 'quiz' || !quizSession || quizSession.finished) return;
    if (isEditable(event.target)) {
      if (event.key === 'Enter' && event.target.id === 'quiz-fill-input' && quizSession.mode === 'immediate') {
        event.preventDefault();
        checkCurrentAnswer();
      }
      return;
    }
    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) moveQuiz(1);
      return;
    }
    if (/^[1-9]$/.test(event.key)) {
      event.preventDefault();
      handleOptionIndex(Number(event.key) - 1);
      return;
    }
    if (event.key.toLowerCase() === 'f') {
      event.preventDefault();
      toggleFlagCurrent();
    }
  }
  function handleDocumentKeydown(event) {
    // 对话框 Esc/取消由各自的监听器处理；这里只处理全局搜索 Ctrl+K 与自测快捷键。
    handleKeydown(event);
  }
  function onQuestionBankReady() {
    ready = true;
    setTopStatus('学习助手就绪', 'is-ready');
    document.title = '模拟电子技术基础 · 学习助手';
    ensureQuizIndex().then(updateNavCounts).catch(function () { /* 自测索引失败时其他模块仍可用 */ });
    const initial = currentViewFromHash() || (prefs.lastView && VIEWS.includes(prefs.lastView) ? prefs.lastView : 'dashboard');
    // 首次进入时，直接从 URL hash 或仪表盘开始；不要因为 lastView 自动跳过仪表盘。
    go(currentViewFromHash() || 'dashboard', { fromHash: true, keepScroll: true });
  }
  function bindStaticEvents() {
    document.addEventListener('click', handleDocumentClick);
    document.addEventListener('input', handleInput);
    document.addEventListener('change', handleChange);
    document.addEventListener('submit', handleSubmit);
    document.addEventListener('keydown', handleDocumentKeydown);
    $('v2-menu-toggle').addEventListener('click', function () {
      if ($('v2-sidebar').classList.contains('is-open')) closeMobileNav(); else openMobileNav();
    });
    $('v2-nav-backdrop').addEventListener('click', closeMobileNav);
    $('v2-search-trigger').addEventListener('click', openSearchDialog);
    $('v2-theme-toggle').addEventListener('click', toggleTheme);
    $('v2-confirm-ok').addEventListener('click', function () { closeDialog($('v2-confirm-dialog')); finishConfirm(true); });
    $('v2-confirm-cancel').addEventListener('click', function () { closeDialog($('v2-confirm-dialog')); finishConfirm(false); });
    $('v2-confirm-dialog').addEventListener('cancel', function (event) { event.preventDefault(); closeDialog($('v2-confirm-dialog')); finishConfirm(false); });
    $('v2-modal').addEventListener('cancel', function (event) { event.preventDefault(); closeV2Modal(); });
    $('v2-search-dialog').addEventListener('cancel', function (event) { event.preventDefault(); closeDialog($('v2-search-dialog')); });
    qsa('dialog.v2-modal').forEach(function (dialog) {
      dialog.addEventListener('click', function (event) { if (event.target === dialog) closeDialog(dialog); });
      dialog.addEventListener('close', syncBodyModal);
    });
    document.addEventListener('questionbank:ready', onQuestionBankReady);
    document.addEventListener('questionbank:marks-changed', function () {
      if (!ready) return;
      if (currentView === 'dashboard') renderDashboard();
    });
    window.addEventListener('hashchange', function () {
      const view = currentViewFromHash();
      if (view && view !== currentView) go(view, { fromHash: true, keepScroll: true });
    });
    window.addEventListener('resize', function () {
      window.requestAnimationFrame(updateNavIndicator);
      if (currentView === 'flashcards') fitFlashcardHeight();
    });
    window.addEventListener('storage', function (event) {
      if (!event.key || event.key.indexOf(STORAGE_PREFIX) !== 0) return;
      if (event.key === KEYS.quiz) quizState = normalizeQuizState(readJSON(KEYS.quiz, null));
      if (event.key === KEYS.flash) flashState = normalizeFlashState(readJSON(KEYS.flash, null));
      if (event.key === KEYS.prefs) prefs = Object.assign(defaultPrefs(), readJSON(KEYS.prefs, null) || {});
      updateNavCounts();
      if (currentView === 'dashboard') renderDashboard();
      else if (currentView === 'mistakes') renderMistakesView();
      else if (currentView === 'data') renderDataView();
    });
  }
  function init() {
    setTheme(prefs.theme, false);
    bindStaticEvents();
    setTopStatus('载入中', '');
    // 原题库 app.js 先初始化；若它在本脚本绑定之前已就绪（极少见），这里补一次。
    if (window.__APP_READY__) onQuestionBankReady();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
