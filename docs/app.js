(function () {
  'use strict';

  // ================================================================
  //  基础常量
  // ================================================================
  const STORAGE_KEY = 'my-course-skill:modian-question-bank:v1';
  const TYPE_ORDER = ['计算题', '分析题', '简答题', '作图题', '设计题', '证明题', '综合题'];
  const SCOPE_LABELS = { all: '全部题目', favorites: '收藏', mastered: '已掌握' };
  const SORT_LABELS = {
    textbook: '教材顺序（例题在前）',
    'chapter-asc': '章节升序',
    'chapter-desc': '章节降序',
    type: '按题型归类',
    'page-asc': '印刷页升序',
    'page-desc': '印刷页降序'
  };
  const CHAPTER_TITLES = {
    0: '绪论',
    1: '半导体二极管及其应用',
    2: '晶体管及放大电路基础',
    3: '场效应管及其放大电路',
    4: '集成运算放大器',
    5: '放大电路的频率特性',
    6: '反馈和负反馈放大电路',
    7: '集成运放组成的运算电路',
    8: '信号检测与处理电路',
    9: '信号发生器',
    10: '功率放大电路',
    11: '直流稳压电源'
  };
  const KC_TITLES = {
    'KC-00-01': '课程定位与学习主线',
    'KC-01-01': '本征与杂质半导体及两种载流子',
    'KC-01-02': 'PN 结的形成与单向导电性',
    'KC-01-03': 'PN 结伏安关系与热电压',
    'KC-01-04': 'PN 结反向击穿与结电容效应',
    'KC-01-05': '半导体二极管的特性、参数与温度影响',
    'KC-01-06': '二极管模型及分析选用',
    'KC-01-07': '二极管整流、检波、限幅与钳位电路',
    'KC-01-08': '硅稳压二极管参数与稳压电路',
    'KC-01-09': '变容二极管与电调谐',
    'KC-02-01': '晶体管结构、载流子传输与电流关系',
    'KC-02-02': '共射伏安特性、主要参数与温度影响',
    'KC-02-03': '共射放大电路组成与工作原理',
    'KC-02-04': '静态工作点的图解与估算法',
    'KC-02-05': '晶体管 H 参数微变等效模型与 r_be',
    'KC-02-06': '共射放大电路的动态指标',
    'KC-02-07': '静态工作点稳定与分压式偏置',
    'KC-02-08': '共集与共基放大电路及三种组态比较',
    'KC-02-09': '多级放大电路的耦合与动态指标',
    'KC-03-01': '结型场效应管的结构、原理与特性',
    'KC-03-02': '增强型与耗尽型 MOSFET 及使用注意',
    'KC-03-03': 'FET 主要参数、跨导与小信号模型',
    'KC-03-04': '场效应管偏置与共源放大电路静态分析',
    'KC-03-05': '共源与共漏放大电路的动态指标',
    'KC-03-06': 'FET 恒流源、压控电阻与自动增益控制',
    'KC-04-01': '集成运放的典型结构、符号与传输特性',
    'KC-04-02': '差分放大、恒流源与集成运放内部电路',
    'KC-04-03': 'CMOS 集成运放与简化低频等效电路',
    'KC-04-04': '集成运放主要参数与压摆率',
    'KC-04-05': '特殊用途、跨导与电流模集成运放',
    'KC-05-01': '频率响应、线性失真与分析方法',
    'KC-05-02': '晶体管高频混合 π 模型与密勒等效',
    'KC-05-03': '晶体管频率参数与单管放大电路频率响应',
    'KC-05-04': '增益带宽积与多级放大电路频率响应',
    'KC-06-01': '反馈概念、正负判别与四种负反馈组态',
    'KC-06-02': '负反馈放大电路的一般表达式与反馈深度',
    'KC-06-03': '负反馈对放大电路性能的影响',
    'KC-06-04': '反馈组态选择与深度负反馈近似分析',
    'KC-06-05': '负反馈放大电路的自激振荡与相位补偿',
    'KC-07-01': '理想运放假设与反相/同相加法运算',
    'KC-07-02': '减法（差分）运算电路',
    'KC-07-03': '积分与微分运算电路',
    'KC-07-04': '对数、反对数与模拟乘法器',
    'KC-07-05': '集成运放使用中的选型、调零、消振、保护与单电源供电',
    'KC-08-01': '电子系统信号链、测量放大、隔离放大与程控增益',
    'KC-08-02': '有源滤波器基础与一阶低通滤波器',
    'KC-08-03': '二阶、高通、带通、带阻、全通与开关电容滤波器',
    'KC-08-04': '线性检波与采样保持电路',
    'KC-08-05': '电压比较器与迟滞比较器',
    'KC-09-01': '正弦波自激振荡条件、起振与稳幅',
    'KC-09-02': 'RC 文氏电桥正弦波振荡器',
    'KC-09-03': 'LC 谐振、三点式与石英晶体振荡器',
    'KC-09-04': '方波、三角波、锯齿波、PWM 与压控振荡器',
    'KC-09-05': '锁相环结构与频率合成应用',
    'KC-10-01': '功率放大电路的特点、分类与图解法',
    'KC-10-02': '乙类互补推挽与甲乙类功率放大原理',
    'KC-10-03': '互补推挽功放的输出功率、效率与管耗',
    'KC-10-04': '单电源、变压器耦合、桥式与集成功率放大器',
    'KC-10-05': '功率器件与散热',
    'KC-11-01': '直流稳压电源组成与性能指标',
    'KC-11-02': '单相桥式整流电路指标与器件选择',
    'KC-11-03': '电容滤波电路与工程估算',
    'KC-11-04': '倍压整流电路',
    'KC-11-05': '串联反馈线性稳压、基准源与集成三端稳压器',
    'KC-11-06': '开关型稳压电路'
  };
  const ICONS = {
    star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"></path></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m5 12 4.5 4.5L19 7"></path></svg>',
    book: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"></path><path d="M4 5.5v16"></path></svg>',
    expand: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M8 3H3v5M16 3h5v5M8 21H3v-5M21 16v5h-5"></path></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M20 11a8 8 0 1 0-2.3 5.7"></path><path d="M20 4v7h-7"></path></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="m6 6 12 12M18 6 6 18"></path></svg>'
  };

  // ================================================================
  //  状态与通用工具
  // ================================================================
  const state = {
    ready: false,
    loading: false,
    questions: [],
    byId: new Map(),
    meta: {},
    filters: emptyFilters(),
    sort: 'textbook',
    scope: 'all',
    page: 1,
    pageSize: 10,
    favorites: new Set(),
    mastered: new Set(),
    storageOK: true,
    storageWarned: false,
    progressKind: 'chapter',
    lastRandomId: null
  };

  function $(id) { return document.getElementById(id); }
  function emptyFilters() {
    return { keyword: '', chapter: '', type: '', tag: '', figure: '', answer: '' };
  }
  const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(value) {
    return String(value === null || value === undefined ? '' : value).replace(/[&<>"']/g, function (ch) { return HTML_ESCAPES[ch]; });
  }
  function str(value) { return value === null || value === undefined ? '' : String(value).trim(); }
  function normalizeText(value) {
    const text = String(value === null || value === undefined ? '' : value);
    return (text.normalize ? text.normalize('NFKC') : text).toLowerCase();
  }
  function chapterLabel(ch) { return Number(ch) === 0 ? '绪论' : '第 ' + ch + ' 章'; }
  function chapterTitle(ch) { return CHAPTER_TITLES[ch] || ''; }
  function chapterDisplay(ch) {
    const title = chapterTitle(ch);
    return chapterLabel(ch) + (title && Number(ch) !== 0 ? ' · ' + title : '');
  }
  function tagTitle(tag) { return KC_TITLES[tag] || (tag === '待关联' ? '待关联' : tag); }
  function questionSource(q) { return /-EX-/.test(q.question_id) ? 'EX' : 'PR'; }
  function hasFigure(q) { return q.assets.length > 0 || Boolean(q.figure_ref); }
  function sortArray(list) { return Array.isArray(list) ? list.slice() : []; }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function pad2(value) { return String(value).padStart(2, '0'); }
  function formatDateTime(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate()) + ' ' +
      pad2(date.getHours()) + ':' + pad2(date.getMinutes()) + ':' + pad2(date.getSeconds());
  }
  function formatFileStamp(date) {
    return '' + date.getFullYear() + pad2(date.getMonth() + 1) + pad2(date.getDate()) + '-' + pad2(date.getHours()) + pad2(date.getMinutes());
  }
  function scrollToResults() {
    const el = $('results');
    if (!el) return;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const top = el.getBoundingClientRect().top + window.pageYOffset - 78;
    window.scrollTo({ top: Math.max(0, top), behavior: reduce ? 'auto' : 'smooth' });
  }

  // ================================================================
  //  轻量 LaTeX 排版（只负责把题干中的公式显示得可读）
  //  采用白名单解析：所有输入字符先转义，再生成受控的 span。
  // ================================================================
  const TEX_LOWER_GREEK = {
    alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', epsilon: 'ε', varepsilon: 'ε', zeta: 'ζ',
    eta: 'η', theta: 'θ', vartheta: 'ϑ', iota: 'ι', kappa: 'κ', lambda: 'λ', mu: 'μ', nu: 'ν',
    xi: 'ξ', pi: 'π', rho: 'ρ', sigma: 'σ', tau: 'τ', upsilon: 'υ', phi: 'ϕ', varphi: 'φ',
    chi: 'χ', psi: 'ψ', omega: 'ω'
  };
  const TEX_UPPER_GREEK = {
    Gamma: 'Γ', Delta: 'Δ', Theta: 'Θ', Lambda: 'Λ', Xi: 'Ξ', Pi: 'Π', Sigma: 'Σ',
    Upsilon: 'Υ', Phi: 'Φ', Psi: 'Ψ', Omega: 'Ω'
  };
  const TEX_SYMBOLS = {
    pm: '±', mp: '∓', times: '×', div: '÷', cdot: '·', ldots: '…', cdots: '⋯', vdots: '⋮',
    sim: '∼', approx: '≈', ne: '≠', neq: '≠', le: '≤', leq: '≤', ge: '≥', geq: '≥',
    geqslant: '≥', leqslant: '≤', ll: '≪', gg: '≫', to: '→', rightarrow: '→', leftarrow: '←',
    infty: '∞', angle: '∠', circ: '∘', degree: '°', propto: '∝', partial: '∂', nabla: '∇',
    sum: '∑', prod: '∏', in: '∈', notin: '∉', perp: '⊥', parallel: '∥', prime: '′'
  };
  const TEX_SPACES = { ',': '\u2009', ':': '\u2005', ';': '\u2004', ' ': '\u00a0', quad: '\u2003', qquad: '\u2003\u2003', '!': '', '~': '\u00a0' };
  const TEX_FUNCTIONS = new Set(['sin', 'cos', 'tan', 'cot', 'sec', 'csc', 'arcsin', 'arccos', 'arctan', 'sinh', 'cosh', 'tanh', 'ln', 'log', 'lg', 'exp', 'lim', 'max', 'min', 'det', 'gcd']);
  const TEX_ACCENTS = new Set(['bar', 'dot', 'hat', 'tilde', 'vec']);

  function tokenizeTex(input) {
    const tokens = [];
    let i = 0;
    while (i < input.length) {
      const ch = input[i];
      if (ch === '\\') {
        const next = input[i + 1];
        if (next === undefined) { tokens.push({ type: 'cmd', value: '\\' }); i += 1; continue; }
        if (/[A-Za-z]/.test(next)) {
          let j = i + 1;
          while (j < input.length && /[A-Za-z]/.test(input[j])) j += 1;
          tokens.push({ type: 'cmd', value: input.slice(i + 1, j) });
          i = j;
        } else {
          tokens.push({ type: 'cmd', value: next });
          i += 2;
        }
      } else if (ch === '{') { tokens.push({ type: 'open' }); i += 1; }
      else if (ch === '}') { tokens.push({ type: 'close' }); i += 1; }
      else if (ch === '^') { tokens.push({ type: 'sup' }); i += 1; }
      else if (ch === '_') { tokens.push({ type: 'sub' }); i += 1; }
      else if (/\s/.test(ch)) { i += 1; }
      else { tokens.push({ type: 'char', value: ch }); i += 1; }
    }
    return tokens;
  }

  class TexParser {
    constructor(tex) {
      this.tokens = tokenizeTex(tex);
      this.i = 0;
      this.upright = 0;
    }
    peek() { return this.tokens[this.i]; }
    next() { return this.tokens[this.i++]; }
    parseSequence(stop) {
      let out = '';
      while (this.i < this.tokens.length) {
        const tok = this.peek();
        if (stop === 'brace' && tok.type === 'close') break;
        if (stop === 'right' && tok.type === 'cmd' && tok.value === 'right') break;
        if (tok.type === 'close') { this.next(); continue; }
        if (tok.type === 'sup' || tok.type === 'sub') { this.next(); continue; }
        const atom = this.parseAtom();
        out += this.parseScripts(atom);
      }
      return out;
    }
    parseArgument() {
      const tok = this.peek();
      if (!tok) return '';
      if (tok.type === 'open') {
        this.next();
        const inner = this.parseSequence('brace');
        if (this.peek() && this.peek().type === 'close') this.next();
        return inner;
      }
      if (tok.type === 'close') return '';
      return this.parseAtom();
    }
    parseScripts(base) {
      let sup = '';
      let sub = '';
      while (this.peek() && (this.peek().type === 'sup' || this.peek().type === 'sub')) {
        const kind = this.next().type;
        const arg = this.parseArgument();
        if (kind === 'sup') sup += arg; else sub += arg;
      }
      if (!sup && !sub) return base;
      if (sup && sub) {
        return base + '<span class="tex-scripts tex-both"><span class="tex-sup">' + sup + '</span><span class="tex-sub">' + sub + '</span></span>';
      }
      return base + (sup ? '<span class="tex-sup">' + sup + '</span>' : '<span class="tex-sub">' + sub + '</span>');
    }
    parseAtom() {
      const tok = this.next();
      if (!tok) return '';
      if (tok.type === 'open') {
        const inner = this.parseSequence('brace');
        if (this.peek() && this.peek().type === 'close') this.next();
        return inner;
      }
      if (tok.type === 'char') return this.charAtom(tok.value);
      if (tok.type === 'cmd') return this.commandAtom(tok.value);
      return '';
    }
    charAtom(ch) {
      if (ch === '-') return '<span class="tex-op">−</span>';
      if (ch === '*') return '<span class="tex-op">∗</span>';
      if (ch === '+' || ch === '=' || ch === '<' || ch === '>') return '<span class="tex-op">' + esc(ch) + '</span>';
      if (ch === '~') return '<span class="tex-spacer"></span>';
      if (ch === ',') return '<span class="tex-punct">,</span>';
      if (ch === "'") return '<span class="tex-sup">′</span>';
      if (/[A-Za-z]/.test(ch)) return this.upright ? esc(ch) : '<i class="tex-var">' + esc(ch) + '</i>';
      return esc(ch);
    }
    delimiterText(tok) {
      if (!tok) return '';
      if (tok.type === 'char') return tok.value === '.' ? '' : esc(tok.value);
      if (tok.type === 'open') return '{';
      if (tok.type === 'close') return '}';
      if (tok.type === 'cmd') {
        if (tok.value === '{' || tok.value === '}') return esc(tok.value);
        if (tok.value === '|') return '‖';
        if (tok.value === 'lvert' || tok.value === 'rvert') return '|';
        if (tok.value === 'langle' || tok.value === 'rangle') return tok.value === 'langle' ? '⟨' : '⟩';
        if (tok.value === 'lbrace' || tok.value === 'rbrace') return tok.value === 'lbrace' ? '{' : '}';
      }
      return '';
    }
    commandAtom(name) {
      if (Object.prototype.hasOwnProperty.call(TEX_SPACES, name)) {
        const space = TEX_SPACES[name];
        return space ? '<span class="tex-spacer">' + space + '</span>' : '';
      }
      if (Object.prototype.hasOwnProperty.call(TEX_LOWER_GREEK, name)) {
        return this.upright ? esc(TEX_LOWER_GREEK[name]) : '<i class="tex-var">' + esc(TEX_LOWER_GREEK[name]) + '</i>';
      }
      if (Object.prototype.hasOwnProperty.call(TEX_UPPER_GREEK, name)) return esc(TEX_UPPER_GREEK[name]);
      if (Object.prototype.hasOwnProperty.call(TEX_SYMBOLS, name)) return '<span class="tex-op">' + esc(TEX_SYMBOLS[name]) + '</span>';
      if (TEX_FUNCTIONS.has(name)) return '<span class="tex-fn">' + esc(name) + '</span>';
      if (TEX_ACCENTS.has(name)) return '<span class="tex-accent tex-' + name + '">' + this.parseArgument() + '</span>';
      if (name === 'frac' || name === 'dfrac' || name === 'tfrac') {
        const numerator = this.parseArgument();
        const denominator = this.parseArgument();
        return '<span class="tex-frac"><span class="tex-num">' + numerator + '</span><span class="tex-den">' + denominator + '</span></span>';
      }
      if (name === 'sqrt') {
        return '<span class="tex-sqrt"><span class="tex-radicand">' + this.parseArgument() + '</span></span>';
      }
      if (name === 'mathrm' || name === 'operatorname' || name === 'mathsf' || name === 'mathtt' || name === 'mathbf') {
        this.upright += 1;
        const inner = this.parseArgument();
        this.upright -= 1;
        return '<span class="tex-rm">' + inner + '</span>';
      }
      if (name === 'mathit') return '<span class="tex-var">' + this.parseArgument() + '</span>';
      if (name === 'left') {
        const open = this.delimiterText(this.next());
        const inner = this.parseSequence('right');
        let close = '';
        if (this.peek() && this.peek().type === 'cmd' && this.peek().value === 'right') {
          this.next();
          close = this.delimiterText(this.next());
        }
        return '<span class="tex-fence">' + (open ? '<span class="tex-delim">' + open + '</span>' : '') + inner +
          (close ? '<span class="tex-delim">' + close + '</span>' : '') + '</span>';
      }
      if (name === 'right') {
        const stray = this.next();
        return this.delimiterText(stray);
      }
      if (name === 'int') return '<span class="tex-int">∫</span>';
      if (name === 'oint') return '<span class="tex-int">∮</span>';
      if (name === '\\') return '<br>';
      if (name === '%' || name === '$' || name === '#' || name === '&' || name === '_') return esc(name);
      if (name === '{' || name === '}') return esc(name);
      if (name === '|') return '‖';
      if (name === 'langle') return '⟨';
      if (name === 'rangle') return '⟩';
      if (name === 'neq') return '<span class="tex-op">≠</span>';
      return '<span class="tex-rm">' + esc(name) + '</span>';
    }
  }

  function renderMath(tex, display) {
    try {
      const body = new TexParser(tex).parseSequence('');
      return '<span class="tex ' + (display ? 'tex-block' : 'tex-inline') + '" role="math" aria-label="' + esc(tex) + '">' + body + '</span>';
    } catch (error) {
      return '<code class="tex-source">' + esc(tex) + '</code>';
    }
  }

  function renderRichText(text) {
    const source = String(text === null || text === undefined ? '' : text);
    const re = /\$\$([\s\S]*?)\$\$|\$([^$\n]*?)\$/g;
    let out = '';
    let last = 0;
    let match;
    while ((match = re.exec(source)) !== null) {
      out += esc(source.slice(last, match.index));
      if (match[1] !== undefined) out += renderMath(match[1], true);
      else out += renderMath(match[2], false);
      last = re.lastIndex;
    }
    out += esc(source.slice(last));
    return out;
  }

  // ================================================================
  //  数据规范化：只保留题目展示与导出白名单字段
  // ================================================================
  function normalizeAssetPath(value) {
    let asset = str(value).replace(/\\/g, '/');
    while (asset.startsWith('./')) asset = asset.slice(2);
    if (!asset) return '';
    if (asset.startsWith('/') || /^[a-z][a-z0-9+.-]*:/i.test(asset)) return '';
    if (asset.split('/').some(function (part) { return part === '..' || part === '.' || part === ''; })) return '';
    return asset;
  }

  function normalizeQuestion(raw, index) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new Error('第 ' + (index + 1) + ' 条题目不是对象');
    }
    const questionId = str(raw.question_id);
    const stem = str(raw.stem);
    if (!questionId) throw new Error('第 ' + (index + 1) + ' 条题目缺少 question_id');
    if (!stem) throw new Error('第 ' + (index + 1) + ' 条题目「' + questionId + '」缺少题干');
    const hasAnswer = raw.has_answer_in_book === true;
    const knowledgeTags = Array.isArray(raw.knowledge_tags) ? raw.knowledge_tags.map(str).filter(Boolean) : [];
    const assets = Array.isArray(raw.assets) ? raw.assets.map(normalizeAssetPath).filter(Boolean) : [];
    const options = Array.isArray(raw.options) ? raw.options.map(function (item) { return str(item); }).filter(Boolean) : [];
    const chapterNumber = Number(raw.chapter);
    const pageNumber = Number(raw.page);
    return {
      question_id: questionId,
      chapter: Number.isFinite(chapterNumber) ? chapterNumber : 0,
      section: str(raw.section),
      original_number: str(raw.original_number) || questionId,
      page: Number.isFinite(pageNumber) ? pageNumber : 0,
      type: str(raw.type) || '未分类',
      stem: stem,
      options: options,
      figure_ref: str(raw.figure_ref) || null,
      assets: assets,
      knowledge_tags: knowledgeTags.length ? Array.from(new Set(knowledgeTags)) : ['待关联'],
      has_answer_in_book: hasAnswer,
      answer_location: hasAnswer ? str(raw.answer_location) : '',
      notes: str(raw.notes)
    };
  }

  function normalizeBank(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('questions.json 顶层不是对象');
    if (!Array.isArray(raw.questions)) throw new Error('questions.json 缺少 questions 数组');
    const metaRaw = raw.meta && typeof raw.meta === 'object' && !Array.isArray(raw.meta) ? raw.meta : {};
    const meta = {
      book_title: str(metaRaw.book_title) || '模拟电子技术基础',
      authors: Array.isArray(metaRaw.authors) ? metaRaw.authors.map(str).filter(Boolean) : [],
      publisher: str(metaRaw.publisher),
      compiled_on: str(metaRaw.compiled_on),
      page_convention: str(metaRaw.page_convention),
      copyright_note: str(metaRaw.copyright_note)
    };
    const seen = new Set();
    const questions = raw.questions.map(function (item, index) {
      const q = normalizeQuestion(item, index);
      if (seen.has(q.question_id)) throw new Error('question_id 重复：' + q.question_id);
      seen.add(q.question_id);
      q._order = index;
      q._search = normalizeText(buildSearchText(q));
      return q;
    });
    return { meta: meta, questions: questions };
  }

  function buildSearchText(q) {
    const tagText = q.knowledge_tags.map(function (tag) { return tag + ' ' + tagTitle(tag); }).join(' ');
    return [
      q.question_id, q.original_number, q.stem, q.options.join(' '), q.type, q.section,
      q.page, q.figure_ref || '', q.assets.join(' '), tagText, q.notes
    ].join('\n');
  }

  function toExportQuestion(q) {
    return {
      question_id: q.question_id,
      chapter: q.chapter,
      section: q.section,
      original_number: q.original_number,
      page: q.page,
      type: q.type,
      stem: q.stem,
      options: q.options.slice(),
      figure_ref: q.figure_ref,
      assets: q.assets.slice(),
      knowledge_tags: q.knowledge_tags.slice(),
      has_answer_in_book: q.has_answer_in_book,
      answer_location: q.answer_location,
      notes: q.notes
    };
  }

  // ================================================================
  //  本地存储（收藏、已掌握）
  // ================================================================
  function readMarksFromStorage(showWarning) {
    state.favorites = new Set();
    state.mastered = new Set();
    let raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      state.storageOK = false;
      if (showWarning) notifyStorageIssue();
      return;
    }
    if (!raw) return;
    try {
      const saved = JSON.parse(raw);
      const valid = function (id) { return typeof id === 'string' && state.byId.has(id); };
      if (saved && Array.isArray(saved.favorites)) state.favorites = new Set(saved.favorites.filter(valid));
      if (saved && Array.isArray(saved.mastered)) state.mastered = new Set(saved.mastered.filter(valid));
    } catch (error) {
      // 损坏的本地记录不阻挡题库加载；保持空标记即可。
    }
  }

  function writeMarksToStorage() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 1,
        favorites: Array.from(state.favorites).sort(),
        mastered: Array.from(state.mastered).sort()
      }));
      state.storageOK = true;
      return true;
    } catch (error) {
      state.storageOK = false;
      notifyStorageIssue();
      return false;
    }
  }

  function notifyStorageIssue() {
    if (state.storageWarned) return;
    state.storageWarned = true;
    showToast('浏览器未允许本地存储，标记仅在本次打开期间保留。');
  }

  // ================================================================
  //  教师/数据元信息与筛选控件
  // ================================================================
  function applyMetadata() {
    const rawTitle = state.meta.book_title || '模拟电子技术基础';
    const match = rawTitle.match(/^(.*?)[（(]([^（）()]+)[）)]\s*$/);
    const mainTitle = match ? match[1].trim() : rawTitle;
    const edition = match ? match[2].trim() : '';
    const parts = [edition].concat(state.meta.authors.length ? [state.meta.authors.join(' / ')] : []).concat(state.meta.publisher ? [state.meta.publisher] : []).filter(Boolean);
    document.title = mainTitle + ' · 题库检索';
    $('book-title').textContent = mainTitle;
    $('hero-edition').textContent = parts.join(' · ') || '课程教材题库';
    $('footer-book').textContent = rawTitle + ' · 纯前端静态站';
    $('footer-date').textContent = state.meta.compiled_on ? '数据快照：' + state.meta.compiled_on : '数据快照：当前加载';
  }

  function optionHtml(value, label) {
    return '<option value="' + esc(value) + '">' + esc(label) + '</option>';
  }

  function initFilterOptions() {
    const chapterCounts = new Map();
    const typeCounts = new Map();
    const tagCounts = new Map();
    let figureCount = 0;
    let answerCount = 0;

    state.questions.forEach(function (q) {
      chapterCounts.set(q.chapter, (chapterCounts.get(q.chapter) || 0) + 1);
      typeCounts.set(q.type, (typeCounts.get(q.type) || 0) + 1);
      if (hasFigure(q)) figureCount += 1;
      if (q.has_answer_in_book) answerCount += 1;
      q.knowledge_tags.forEach(function (tag) { tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1); });
    });

    const chapters = Array.from(chapterCounts.keys()).sort(function (a, b) { return a - b; });
    $('filter-chapter').innerHTML = optionHtml('', '全部章节') + chapters.map(function (ch) {
      return optionHtml(String(ch), chapterDisplay(ch) + '（' + chapterCounts.get(ch) + '）');
    }).join('');

    const types = Array.from(typeCounts.keys()).sort(function (a, b) {
      const ai = TYPE_ORDER.indexOf(a);
      const bi = TYPE_ORDER.indexOf(b);
      if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
      return a.localeCompare(b, 'zh-CN');
    });
    $('filter-type').innerHTML = optionHtml('', '全部题型') + types.map(function (type) {
      return optionHtml(type, type + '（' + typeCounts.get(type) + '）');
    }).join('');

    const tags = Array.from(tagCounts.keys()).sort(function (a, b) {
      if (a === '待关联') return 1;
      if (b === '待关联') return -1;
      return a.localeCompare(b, 'en', { numeric: true });
    });
    $('filter-tag').innerHTML = optionHtml('', '全部知识点') + tags.map(function (tag) {
      const label = tag === '待关联' ? '待关联' : tag + ' · ' + tagTitle(tag);
      return optionHtml(tag, label + '（' + tagCounts.get(tag) + '）');
    }).join('');

    const figureSelect = $('filter-figure');
    figureSelect.options[1].textContent = '有图（' + figureCount + '）';
    figureSelect.options[2].textContent = '无图（' + (state.questions.length - figureCount) + '）';
    const answerSelect = $('filter-answer');
    answerSelect.options[1].textContent = '有位置提示（' + answerCount + '）';
    answerSelect.options[2].textContent = '无位置提示（' + (state.questions.length - answerCount) + '）';
  }

  function syncKeywordClear() {
    $('kw-clear').hidden = $('q-kw').value.length === 0;
  }

  function syncFilterControls() {
    $('q-kw').value = state.filters.keyword;
    $('filter-chapter').value = state.filters.chapter;
    $('filter-type').value = state.filters.type;
    $('filter-tag').value = state.filters.tag;
    $('filter-figure').value = state.filters.figure;
    $('filter-answer').value = state.filters.answer;
    $('sort-select').value = state.sort;
    $('page-size').value = String(state.pageSize);
    syncKeywordClear();
  }

  function activeFilterEntries() {
    const entries = [];
    const f = state.filters;
    if (f.keyword.trim()) {
      const keyword = f.keyword.trim();
      entries.push({ key: 'keyword', label: '关键词：' + keyword, shortLabel: keyword.length > 24 ? keyword.slice(0, 24) + '…' : keyword });
    }
    if (f.chapter !== '') entries.push({ key: 'chapter', label: '章节：' + chapterDisplay(f.chapter), shortLabel: chapterLabel(f.chapter) });
    if (f.type !== '') entries.push({ key: 'type', label: '题型：' + f.type, shortLabel: f.type });
    if (f.tag !== '') entries.push({ key: 'tag', label: '知识点：' + (f.tag === '待关联' ? '待关联' : f.tag + ' · ' + tagTitle(f.tag)), shortLabel: f.tag === '待关联' ? '待关联' : f.tag });
    if (f.figure !== '') entries.push({ key: 'figure', label: '题图：' + (f.figure === 'yes' ? '有图' : '无图'), shortLabel: f.figure === 'yes' ? '有图' : '无图' });
    if (f.answer !== '') entries.push({ key: 'answer', label: '答案位置：' + (f.answer === 'yes' ? '有位置提示' : '无位置提示'), shortLabel: f.answer === 'yes' ? '有答案位置' : '无答案位置' });
    return entries;
  }

  function setFilterCollapsed(collapsed) {
    $('search-panel').classList.toggle('is-collapsed', Boolean(collapsed));
    $('filter-toggle').setAttribute('aria-expanded', String(!collapsed));
    $('filter-toggle-label').textContent = collapsed ? '展开筛选' : '收起筛选';
  }

  // ================================================================
  //  过滤、排序与分页
  // ================================================================
  function typeRank(type) {
    const index = TYPE_ORDER.indexOf(type);
    return index === -1 ? TYPE_ORDER.length : index;
  }

  function originalCompare(a, b) { return a._order - b._order; }

  function sortQuestions(list, sortKey) {
    const sorted = list.slice();
    if (sortKey === 'chapter-asc') sorted.sort(function (a, b) { return (a.chapter - b.chapter) || originalCompare(a, b); });
    else if (sortKey === 'chapter-desc') sorted.sort(function (a, b) { return (b.chapter - a.chapter) || originalCompare(a, b); });
    else if (sortKey === 'type') sorted.sort(function (a, b) { return (typeRank(a.type) - typeRank(b.type)) || originalCompare(a, b); });
    else if (sortKey === 'page-asc') sorted.sort(function (a, b) { return (a.page - b.page) || originalCompare(a, b); });
    else if (sortKey === 'page-desc') sorted.sort(function (a, b) { return (b.page - a.page) || originalCompare(a, b); });
    else sorted.sort(originalCompare);
    return sorted;
  }

  function getFilteredQuestions() {
    const f = state.filters;
    const terms = normalizeText(f.keyword).trim().split(/\s+/).filter(Boolean);
    const list = state.questions.filter(function (q) {
      if (state.scope === 'favorites' && !state.favorites.has(q.question_id)) return false;
      if (state.scope === 'mastered' && !state.mastered.has(q.question_id)) return false;
      if (f.chapter !== '' && String(q.chapter) !== f.chapter) return false;
      if (f.type !== '' && q.type !== f.type) return false;
      if (f.tag !== '' && q.knowledge_tags.indexOf(f.tag) === -1) return false;
      const figure = hasFigure(q);
      if (f.figure === 'yes' && !figure) return false;
      if (f.figure === 'no' && figure) return false;
      if (f.answer === 'yes' && !q.has_answer_in_book) return false;
      if (f.answer === 'no' && q.has_answer_in_book) return false;
      for (let i = 0; i < terms.length; i += 1) {
        if (q._search.indexOf(terms[i]) === -1) return false;
      }
      return true;
    });
    return sortQuestions(list, state.sort);
  }

  function countMastered() {
    let count = 0;
    state.mastered.forEach(function (id) { if (state.byId.has(id)) count += 1; });
    return count;
  }

  function percentText(part, whole) {
    if (!whole || !part) return '0%';
    if (part === whole) return '100%';
    return (Math.round((part / whole) * 1000) / 10).toFixed(1).replace(/\.0$/, '') + '%';
  }

  function scopeCount(scope) {
    if (scope === 'favorites') return state.favorites.size;
    if (scope === 'mastered') return state.mastered.size;
    return state.questions.length;
  }

  function pageTokens(current, total) {
    if (total <= 7) {
      const all = [];
      for (let n = 1; n <= total; n += 1) all.push(n);
      return all;
    }
    const wanted = new Set([1, total, current, current - 1, current + 1]);
    if (current <= 3) [2, 3, 4].forEach(function (n) { wanted.add(n); });
    if (current >= total - 2) [total - 1, total - 2, total - 3].forEach(function (n) { wanted.add(n); });
    const numbers = Array.from(wanted).filter(function (n) { return n >= 1 && n <= total; }).sort(function (a, b) { return a - b; });
    const tokens = [];
    numbers.forEach(function (n, index) {
      if (index > 0 && n - numbers[index - 1] > 1) tokens.push('gap');
      tokens.push(n);
    });
    return tokens;
  }

  function paginationHtml(current, total) {
    const tokens = pageTokens(current, total);
    const numberButtons = tokens.map(function (token) {
      if (token === 'gap') return '<span class="pager-gap" aria-hidden="true">…</span>';
      const currentAttr = token === current ? ' aria-current="page"' : '';
      return '<button class="pager-btn" type="button" data-page="' + token + '"' + currentAttr + ' aria-label="第 ' + token + ' 页">' + token + '</button>';
    }).join('');
    return '<span class="pager-info">第 ' + current + ' / ' + total + ' 页</span>' +
      '<div class="pager">' +
      '<button class="pager-btn pager-arrow" type="button" data-page="' + (current - 1) + '" aria-label="上一页"' + (current <= 1 ? ' disabled' : '') + '>← 上一页</button>' +
      numberButtons +
      '<button class="pager-btn pager-arrow" type="button" data-page="' + (current + 1) + '" aria-label="下一页"' + (current >= total ? ' disabled' : '') + '>下一页 →</button>' +
      '</div>';
  }

  // ================================================================
  //  题目卡片、题图与空状态
  // ================================================================
  function splitFigureRefs(ref) {
    return str(ref).split(/[；;]/).map(function (part) { return part.trim(); }).filter(Boolean);
  }

  function assetUrl(asset) {
    return './' + asset.split('/').map(encodeURIComponent).join('/');
  }

  function figureCaption(q, refs, index, assetCount) {
    if (refs.length === 0) return '题图 ' + (index + 1);
    if (refs.length === 1 && assetCount > 1) return refs[0] + ' · 图 ' + (index + 1);
    return refs[index] || refs[0];
  }

  function renderFigures(q, mode) {
    const refs = splitFigureRefs(q.figure_ref);
    if (!q.assets.length) {
      if (!refs.length) return '';
      return '<div class="question-figures"><div class="figure-text-only"><span><strong>图引用：</strong>' + esc(q.figure_ref) + '</span><small>题库未附对应题图文件。</small></div></div>';
    }
    const figures = q.assets.map(function (asset, index) {
      const label = figureCaption(q, refs, index, q.assets.length);
      const caption = q.original_number + ' · ' + label;
      const source = assetUrl(asset);
      const alt = q.original_number + ' 题图 ' + label;
      if (mode === 'print') {
        return '<figure class="question-figure"><div class="figure-media"><img src="' + esc(source) + '" alt="' + esc(alt) + '" loading="eager"></div>' +
          '<figcaption class="figure-caption"><span class="figure-ref">' + esc(label) + '</span></figcaption></figure>';
      }
      return '<figure class="question-figure">' +
        '<button class="figure-open" type="button" data-action="open-figure" data-asset="' + esc(asset) + '" data-caption="' + esc(caption) + '" aria-label="放大查看 ' + esc(caption) + '">' +
        '<span class="figure-media"><img src="' + esc(source) + '" alt="' + esc(alt) + '" loading="lazy" decoding="async"></span>' +
        '<span class="figure-caption"><span class="figure-ref">' + esc(label) + '</span><span class="figure-zoom">' + ICONS.expand + '点击放大</span></span>' +
        '</button></figure>';
    }).join('');
    return '<div class="question-figures' + (q.assets.length > 1 ? ' is-multiple' : '') + '">' + figures + '</div>';
  }

  function markButtonHtml(q, kind, active) {
    const isFavorite = kind === 'favorite';
    const action = isFavorite ? 'toggle-favorite' : 'toggle-mastered';
    const cls = isFavorite ? 'mark-favorite' : 'mark-mastered';
    const icon = isFavorite ? ICONS.star : ICONS.check;
    const label = isFavorite ? (active ? '已收藏' : '收藏') : (active ? '已掌握' : '标记掌握');
    let ariaLabel;
    if (isFavorite) ariaLabel = active ? '取消收藏 ' + q.original_number : '收藏 ' + q.original_number;
    else ariaLabel = active ? '取消 ' + q.original_number + ' 的已掌握标记' : '将 ' + q.original_number + ' 标记为已掌握';
    return '<button class="mark-btn ' + cls + '" type="button" data-action="' + action + '" data-id="' + esc(q.question_id) + '" aria-pressed="' + (active ? 'true' : 'false') + '" aria-label="' + esc(ariaLabel) + '" title="' + esc(ariaLabel) + '">' + icon + '<span>' + label + '</span></button>';
  }

  function tagChipHtml(tag, mode) {
    const pending = tag === '待关联';
    const code = pending ? '待关联' : tag;
    const title = pending ? '暂无确认的知识点关联' : tagTitle(tag);
    const inner = '<span class="tag-code">' + esc(code) + '</span><span class="tag-title">' + esc(title) + '</span>';
    if (mode === 'card') {
      return '<button class="tag-chip' + (pending ? ' is-pending' : '') + '" type="button" data-action="filter-tag" data-tag="' + esc(tag) + '" aria-label="按知识点 ' + esc(code + ' ' + title) + ' 筛选">' + inner + '</button>';
    }
    return '<span class="tag-chip' + (pending ? ' is-pending' : '') + '">' + inner + '</span>';
  }

  function answerLocationHtml(q) {
    if (!q.has_answer_in_book) {
      return '<p class="answer-location is-empty">' + ICONS.book + '<span class="answer-label">原书答案位置</span><span class="answer-text">未标注</span></p>';
    }
    return '<p class="answer-location">' + ICONS.book + '<span class="answer-label">原书答案位置</span><span class="answer-text">' +
      esc(q.answer_location || '原书标注有答案位置，但未注明页码') + '</span></p>';
  }

  function optionLetter(index) {
    return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
  }

  function questionCardHtml(q, options) {
    const opts = options || {};
    const mode = opts.mode || 'card';
    const source = questionSource(q);
    const sections = [];
    sections.push('<header class="question-head">');
    sections.push('<div class="question-ident">');
    sections.push('<div class="question-number-row"><h3 class="question-number">' + esc(q.original_number) + '</h3><span class="question-id">' + esc(q.question_id) + '</span></div>');
    sections.push('<div class="question-badges">');
    sections.push('<span class="badge ' + (source === 'EX' ? 'badge-example' : 'badge-exercise') + '">' + (source === 'EX' ? '教材例题' : '章末习题') + '</span>');
    sections.push('<span class="badge badge-type">' + esc(q.type) + '</span>');
    if (hasFigure(q)) sections.push('<span class="badge badge-outline">含题图</span>');
    sections.push('</div></div>');
    if (mode === 'card') {
      sections.push('<div class="card-actions">' +
        markButtonHtml(q, 'favorite', state.favorites.has(q.question_id)) +
        markButtonHtml(q, 'mastered', state.mastered.has(q.question_id)) + '</div>');
    }
    sections.push('</header>');

    sections.push('<div class="question-meta">');
    sections.push('<span>' + esc(chapterDisplay(q.chapter)) + '</span>');
    if (q.section) sections.push('<span>' + (q.section === '章末' ? '章末练习' : '§ ' + esc(q.section)) + '</span>');
    sections.push('<span>印刷页 ' + esc(q.page) + '</span>');
    sections.push('</div>');

    sections.push('<div class="question-body">');
    sections.push('<div class="question-stem">' + renderRichText(q.stem) + '</div>');
    if (q.options.length) {
      sections.push('<ol class="question-options">' + q.options.map(function (option, index) {
        return '<li class="question-option"><span class="option-marker">' + optionLetter(index) + '</span><span class="option-text">' + renderRichText(option) + '</span></li>';
      }).join('') + '</ol>');
    }
    sections.push(renderFigures(q, mode));
    if (q.notes) sections.push('<p class="question-note"><span class="note-label">校勘备注</span><span>' + renderRichText(q.notes) + '</span></p>');
    sections.push('</div>');

    if (mode !== 'random') {
      sections.push('<footer class="question-foot">');
      sections.push('<div class="tag-row"><span class="tag-label">知识点</span>' + q.knowledge_tags.map(function (tag) { return tagChipHtml(tag, mode); }).join('') + '</div>');
      sections.push('<div class="card-answer-row">' + answerLocationHtml(q) + '</div>');
      sections.push('</footer>');
    }

    const classes = 'question-card' + (mode === 'random' ? ' random-card' : '') + (mode === 'print' ? ' print-card' : '');
    return '<article class="' + classes + '" data-question-id="' + esc(q.question_id) + '">' + sections.join('') + '</article>';
  }

  function emptyStateHtml() {
    const total = state.questions.length;
    const hasFilters = activeFilterEntries().length > 0;
    const actions = [];
    let mark = '检';
    let title = '没有符合条件的题目';
    let copy = '可以缩短关键词、减少筛选条件，或切换到其他范围再试。';
    if (total === 0) {
      mark = '空';
      title = '题库里还没有题目';
      copy = '请检查 docs/data/questions.json 是否包含非空的 questions 数组。';
    } else if (state.scope === 'favorites' && state.favorites.size === 0) {
      mark = '藏';
      title = '还没有收藏题目';
      copy = '在题目卡片右上角点亮星标，收藏会保存在当前浏览器中，并可以单独导出。';
      actions.push('<button class="btn primary" type="button" data-action="show-all">浏览全部题目</button>');
    } else if (state.scope === 'mastered' && state.mastered.size === 0) {
      mark = '习';
      title = '还没有已掌握标记';
      copy = '在题目卡片右上角点击“标记掌握”，这里就会汇总你的进度，并按章节与题型统计。';
      actions.push('<button class="btn primary" type="button" data-action="show-all">浏览全部题目</button>');
    } else {
      if (hasFilters) actions.push('<button class="btn primary" type="button" data-action="clear-filters">清空筛选</button>');
      if (state.scope !== 'all') actions.push('<button class="btn" type="button" data-action="show-all">查看全部题目</button>');
    }
    return '<div class="empty-state"><span class="empty-mark" aria-hidden="true">' + mark + '</span><h3>' + esc(title) + '</h3><p>' + esc(copy) + '</p>' +
      (actions.length ? '<div class="empty-actions">' + actions.join('') + '</div>' : '') + '</div>';
  }

  // ================================================================
  //  界面渲染
  // ================================================================
  function renderChrome() {
    const total = state.questions.length;
    const examples = state.questions.filter(function (q) { return questionSource(q) === 'EX'; }).length;
    const figures = state.questions.filter(hasFigure).length;
    $('stat-total').textContent = String(total);
    $('stat-examples').textContent = String(examples);
    $('stat-exercises').textContent = String(total - examples);
    $('stat-figures').textContent = String(figures);

    const masteredCount = countMastered();
    const percent = total ? (masteredCount / total) * 100 : 0;
    $('top-progress').textContent = percentText(masteredCount, total);
    $('progress-top').title = '学习进度：已掌握 ' + masteredCount + ' / ' + total + ' 题';
    $('progress-top').setAttribute('aria-label', '学习进度：已掌握 ' + masteredCount + ' / ' + total + ' 题');

    document.querySelectorAll('[data-scope-count]').forEach(function (el) {
      el.textContent = String(scopeCount(el.getAttribute('data-scope-count')));
    });
    document.querySelectorAll('.scope-tab').forEach(function (tab) {
      tab.setAttribute('aria-selected', tab.getAttribute('data-scope') === state.scope ? 'true' : 'false');
    });

    const activeCount = activeFilterEntries().length;
    $('filter-count').hidden = activeCount === 0;
    $('filter-count').textContent = String(activeCount);
    $('filter-toggle').setAttribute('aria-label', (activeCount ? '筛选，已启用 ' + activeCount + ' 项条件' : '展开或收起筛选'));
  }

  function renderActiveFilters() {
    const entries = activeFilterEntries();
    const box = $('active-filters');
    if (!entries.length) {
      box.innerHTML = '<span class="active-empty">当前未启用筛选</span>';
      return;
    }
    box.innerHTML = entries.map(function (entry) {
      return '<span class="active-chip" title="' + esc(entry.label) + '"><span>' + esc(entry.shortLabel) + '</span>' +
        '<button type="button" data-action="clear-filter" data-key="' + esc(entry.key) + '" aria-label="移除筛选：' + esc(entry.label) + '" title="移除筛选">' +
        ICONS.close + '</button></span>';
    }).join('');
  }

  function resultsSummaryText(list, scopeTotal, start, end) {
    const parts = [];
    if (state.scope === 'all') {
      parts.push('全库 ' + scopeTotal + ' 题');
      if (list.length !== scopeTotal) parts.push('筛选后 ' + list.length + ' 题');
    } else {
      parts.push(SCOPE_LABELS[state.scope] + ' ' + scopeTotal + ' 题');
      if (list.length !== scopeTotal) parts.push('当前匹配 ' + list.length + ' 题');
    }
    if (list.length > 0) parts.push('第 ' + (start + 1) + '–' + end + ' 题');
    return parts.join(' · ');
  }

  function renderResults() {
    const list = getFilteredQuestions();
    const total = state.questions.length;
    const scopeTotal = scopeCount(state.scope);
    $('results-title').textContent = state.scope === 'all' ? '题目索引' : (state.scope === 'favorites' ? '我的收藏' : '已掌握题目');
    $('print-btn').disabled = list.length === 0;
    $('export-top').disabled = total === 0;

    if (list.length === 0) {
      $('results-summary').textContent = resultsSummaryText(list, scopeTotal, 0, 0);
      $('questions-list').innerHTML = emptyStateHtml();
      $('questions-list').setAttribute('aria-busy', 'false');
      $('pagination').innerHTML = '';
      return;
    }

    const totalPages = Math.max(1, Math.ceil(list.length / state.pageSize));
    state.page = clamp(state.page, 1, totalPages);
    const start = (state.page - 1) * state.pageSize;
    const end = Math.min(list.length, start + state.pageSize);
    const slice = list.slice(start, end);
    $('results-summary').textContent = resultsSummaryText(list, scopeTotal, start, end);
    $('questions-list').innerHTML = slice.map(function (q) { return questionCardHtml(q, { mode: 'card' }); }).join('');
    $('questions-list').setAttribute('aria-busy', 'false');
    $('pagination').innerHTML = totalPages > 1 ? paginationHtml(state.page, totalPages) : '';
  }

  function renderAll() {
    renderChrome();
    renderActiveFilters();
    renderResults();
  }

  function syncVisibleMarks() {
    document.querySelectorAll('.questions-list [data-action="toggle-favorite"], .questions-list [data-action="toggle-mastered"]').forEach(function (btn) {
      const id = btn.getAttribute('data-id');
      const q = state.byId.get(id);
      if (!q) return;
      const isFavorite = btn.getAttribute('data-action') === 'toggle-favorite';
      const active = isFavorite ? state.favorites.has(id) : state.mastered.has(id);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const text = isFavorite ? (active ? '已收藏' : '收藏') : (active ? '已掌握' : '标记掌握');
      const labelSpan = btn.querySelector('span');
      if (labelSpan) labelSpan.textContent = text;
      let ariaLabel;
      if (isFavorite) ariaLabel = active ? '取消收藏 ' + q.original_number : '收藏 ' + q.original_number;
      else ariaLabel = active ? '取消 ' + q.original_number + ' 的已掌握标记' : '将 ' + q.original_number + ' 标记为已掌握';
      btn.setAttribute('aria-label', ariaLabel);
      btn.title = ariaLabel;
    });
  }

  // ================================================================
  //  收藏 / 已掌握 / 空状态动作
  // ================================================================
  function toggleMark(kind, id) {
    const q = state.byId.get(id);
    if (!q) return;
    const isFavorite = kind === 'favorite';
    const set = isFavorite ? state.favorites : state.mastered;
    const wasActive = set.has(id);
    if (wasActive) set.delete(id); else set.add(id);
    writeMarksToStorage();

    const removesFromScope = (isFavorite && state.scope === 'favorites' && wasActive) ||
      (!isFavorite && state.scope === 'mastered' && wasActive);
    if (removesFromScope) {
      renderAll();
    } else {
      syncVisibleMarks();
      renderChrome();
    }
    if ($('progress-dialog').open) renderProgress();
    let message = isFavorite ? (wasActive ? '已取消收藏' : '已收藏') : (wasActive ? '已取消掌握标记' : '已标记为掌握');
    showToast('「' + q.original_number + '」' + message);
    document.dispatchEvent(new CustomEvent('questionbank:marks-changed'));
  }

  function clearFiltersOnly() {
    state.filters = emptyFilters();
    state.page = 1;
    syncFilterControls();
    renderAll();
  }

  function clearSingleFilter(key) {
    if (!Object.prototype.hasOwnProperty.call(state.filters, key)) return;
    state.filters[key] = '';
    state.page = 1;
    syncFilterControls();
    renderAll();
    if (key === 'keyword') $('q-kw').focus();
  }

  function showAllQuestions() {
    state.filters = emptyFilters();
    state.scope = 'all';
    state.page = 1;
    syncFilterControls();
    renderAll();
    scrollToResults();
  }

  function applyTagFilter(tag) {
    state.filters.tag = tag;
    state.page = 1;
    syncFilterControls();
    renderAll();
    scrollToResults();
    showToast('已按知识点「' + (tag === '待关联' ? '待关联' : tag + ' · ' + tagTitle(tag)) + '」筛选');
  }

  // ================================================================
  //  随机抽题（随机模式不渲染答案位置、标签与收藏按钮）
  // ================================================================
  function randomIndex(length) {
    if (length <= 1) return 0;
    if (window.crypto && window.crypto.getRandomValues) {
      const buffer = new Uint32Array(1);
      window.crypto.getRandomValues(buffer);
      return buffer[0] % length;
    }
    return Math.floor(Math.random() * length);
  }

  function openRandomDialog() {
    if (!state.ready) return;
    const pool = getFilteredQuestions();
    if (!pool.length) {
      showToast('当前筛选没有题目，请先调整筛选条件。');
      return;
    }
    $('random-dialog').scrollTop = 0;
    openModal($('random-dialog'));
    drawRandom();
  }

  function drawRandom() {
    const pool = getFilteredQuestions();
    const content = $('random-content');
    if (!pool.length) {
      content.innerHTML = '<div class="empty-state"><span class="empty-mark" aria-hidden="true">空</span><h3>当前筛选没有可抽取的题目</h3><p>请关闭本窗口，调整筛选条件后再抽题。</p></div>';
      $('random-pool-note').textContent = '当前筛选范围内没有题目。';
      $('random-again').disabled = true;
      return;
    }
    let candidates = pool;
    if (pool.length > 1 && state.lastRandomId) {
      const withoutPrevious = pool.filter(function (q) { return q.question_id !== state.lastRandomId; });
      if (withoutPrevious.length) candidates = withoutPrevious;
    }
    const chosen = candidates[randomIndex(candidates.length)];
    state.lastRandomId = chosen.question_id;
    content.innerHTML = questionCardHtml(chosen, { mode: 'random' });
    $('random-dialog').scrollTop = 0;
    $('random-pool-note').textContent = '抽题范围：' + SCOPE_LABELS[state.scope] +
      (activeFilterEntries().length ? '（含当前筛选条件）' : '') + ' · 共 ' + pool.length + ' 题 · 只展示题目，不显示答案位置。';
    $('random-again').disabled = false;
  }

  // ================================================================
  //  学习进度
  // ================================================================
  function renderProgress() {
    const total = state.questions.length;
    const masteredCount = countMastered();
    const percent = total ? (masteredCount / total) * 100 : 0;
    $('progress-ring').style.setProperty('--pct', String(percent));
    $('progress-percent').textContent = percentText(masteredCount, total);
    $('progress-mastered').textContent = String(masteredCount);
    $('progress-remaining').textContent = String(Math.max(0, total - masteredCount));
    $('progress-favorites').textContent = String(state.favorites.size);
    $('clear-marks-btn').disabled = state.favorites.size === 0 && state.mastered.size === 0;
    document.querySelectorAll('.progress-tab').forEach(function (tab) {
      tab.setAttribute('aria-selected', tab.getAttribute('data-progress-kind') === state.progressKind ? 'true' : 'false');
    });

    const groups = new Map();
    state.questions.forEach(function (q) {
      let key;
      let label;
      let sub = '';
      if (state.progressKind === 'chapter') {
        key = String(q.chapter);
        label = chapterLabel(q.chapter);
        sub = chapterTitle(q.chapter);
      } else {
        key = q.type;
        label = q.type;
      }
      if (!groups.has(key)) groups.set(key, { key: key, label: label, sub: sub, total: 0, mastered: 0 });
      const group = groups.get(key);
      group.total += 1;
      if (state.mastered.has(q.question_id)) group.mastered += 1;
    });

    const rows = Array.from(groups.values()).sort(function (a, b) {
      if (state.progressKind === 'chapter') return Number(a.key) - Number(b.key);
      return (typeRank(a.key) - typeRank(b.key)) || a.label.localeCompare(b.label, 'zh-CN');
    });

    $('progress-list').innerHTML = rows.map(function (group) {
      const ratio = group.total ? Math.round((group.mastered / group.total) * 100) : 0;
      const complete = group.total > 0 && group.mastered === group.total;
      const name = state.progressKind === 'chapter' ? group.label + (group.sub ? '<small>' + esc(group.sub) + '</small>' : '') : esc(group.label);
      const aria = '查看' + (state.progressKind === 'chapter' ? group.label + (group.sub ? ' ' + group.sub : '') : ' ' + group.label) +
        '题目，已掌握 ' + group.mastered + ' / ' + group.total + '，掌握率 ' + ratio + '%';
      return '<button class="progress-row" type="button" data-progress-kind="' + esc(state.progressKind) + '" data-progress-value="' + esc(group.key) + '" data-complete="' + (complete ? 'true' : 'false') + '" aria-label="' + esc(aria) + '">' +
        '<span class="progress-row-head"><span class="progress-name">' + name + '</span><span class="progress-numbers"><strong>' + group.mastered + '</strong> / ' + group.total + '<span class="progress-percent">' + ratio + '%</span></span></span>' +
        '<span class="progress-track"><span class="progress-fill" style="width:' + ratio + '%"></span></span></button>';
    }).join('') || '<div class="empty-state"><h3>还没有可统计的题目</h3><p>题库为空，暂时无法按章节或题型查看进度。</p></div>';
  }

  function openProgressDialog() {
    if (!state.ready) return;
    renderProgress();
    $('progress-dialog').scrollTop = 0;
    openModal($('progress-dialog'));
  }

  function applyProgressFilter(kind, value) {
    state.filters = emptyFilters();
    state.scope = 'all';
    state.sort = 'textbook';
    state.page = 1;
    if (kind === 'chapter') state.filters.chapter = value;
    else state.filters.type = value;
    syncFilterControls();
    renderAll();
    closeModal($('progress-dialog'));
    scrollToResults();
    const label = kind === 'chapter' ? chapterDisplay(value) : value;
    showToast('已定位到「' + label + '」题目');
  }

  function clearAllMarks() {
    if (state.favorites.size === 0 && state.mastered.size === 0) return;
    const confirmed = window.confirm('确定清空当前浏览器里的全部收藏与“已掌握”标记吗？此操作不可撤销。');
    if (!confirmed) return;
    state.favorites.clear();
    state.mastered.clear();
    writeMarksToStorage();
    renderAll();
    renderProgress();
    showToast('已清空收藏与已掌握记录');
    document.dispatchEvent(new CustomEvent('questionbank:marks-changed'));
  }

  // ================================================================
  //  导出 JSON / CSV
  // ================================================================
  function csvCell(value) {
    let text = value === null || value === undefined ? '' : String(value);
    if (typeof value === 'boolean') text = value ? 'true' : 'false';
    if (/[",\r\n]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
    return text;
  }

  function exportFilterSnapshot() {
    const f = state.filters;
    return {
      keyword: f.keyword.trim() || null,
      chapter: f.chapter === '' ? null : Number(f.chapter),
      type: f.type || null,
      knowledge_tag: f.tag || null,
      has_figure: f.figure === '' ? null : f.figure === 'yes',
      has_answer_location: f.answer === '' ? null : f.answer === 'yes',
      scope: state.scope,
      sort: state.sort
    };
  }

  function exportJsonText(items, scope) {
    const payload = {
      exported_at: new Date().toISOString(),
      scope: scope === 'favorites' ? 'favorites' : 'filtered',
      count: items.length,
      book: {
        title: state.meta.book_title,
        authors: state.meta.authors.slice(),
        publisher: state.meta.publisher
      },
      filters: scope === 'favorites' ? null : exportFilterSnapshot(),
      notice: '仅含题目与出处元数据，不含答案、解析或解题步骤。',
      questions: items.map(toExportQuestion)
    };
    return JSON.stringify(payload, null, 2);
  }

  function exportCsvText(items) {
    const columns = [
      ['question_id', '题号ID'],
      ['original_number', '原书题号'],
      ['chapter', '章号'],
      ['section', '小节'],
      ['type', '题型'],
      ['page', '印刷页码'],
      ['stem', '题干'],
      ['options', '选项'],
      ['figure_ref', '图引用'],
      ['assets', '题图资源'],
      ['knowledge_tags', '知识点标签'],
      ['has_answer_in_book', '有原书答案位置'],
      ['answer_location', '原书答案位置'],
      ['notes', '校勘备注']
    ];
    const header = columns.map(function (column) { return csvCell(column[1]); }).join(',');
    const rows = items.map(function (q) {
      return columns.map(function (column) {
        const value = q[column[0]];
        if (Array.isArray(value)) return csvCell(JSON.stringify(value));
        return csvCell(value);
      }).join(',');
    });
    return '\uFEFF' + header + '\r\n' + rows.join('\r\n') + '\r\n';
  }

  function downloadText(filename, text, mimeType) {
    const blob = new Blob([text], { type: mimeType + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 1800);
  }

  function prepareExportDialog() {
    const current = getFilteredQuestions();
    const favorites = state.questions.filter(function (q) { return state.favorites.has(q.question_id); });
    const currentRadio = $('export-current');
    const favoritesRadio = $('export-favorites');
    $('export-current-count').textContent = current.length + ' 题';
    $('export-favorites-count').textContent = favorites.length + ' 题';
    currentRadio.disabled = current.length === 0;
    favoritesRadio.disabled = favorites.length === 0;
    const currentChoice = currentRadio.closest('.choice');
    const favChoice = favoritesRadio.closest('.choice');
    if (currentChoice) currentChoice.classList.toggle('is-disabled', currentRadio.disabled);
    if (favChoice) favChoice.classList.toggle('is-disabled', favoritesRadio.disabled);
    if (currentRadio.disabled && favoritesRadio.disabled) {
      showToast('当前没有可导出的题目。');
      return false;
    }
    if (currentRadio.disabled) favoritesRadio.checked = true;
    else currentRadio.checked = true;
    const csvRadio = $('export-csv');
    if (csvRadio) csvRadio.checked = true;
    $('export-error').hidden = true;
    updateExportFormState();
    return true;
  }

  function updateExportFormState() {
    const scopeInput = document.querySelector('input[name="export-scope"]:checked');
    const formatInput = document.querySelector('input[name="export-format"]:checked');
    const format = formatInput ? formatInput.value : 'csv';
    $('export-submit').textContent = '导出 ' + (format === 'json' ? 'JSON' : 'CSV');
    $('export-submit').disabled = !scopeInput || scopeInput.disabled || !formatInput;
  }

  function openExportDialog() {
    if (!state.ready) return;
    if (!prepareExportDialog()) return;
    $('export-dialog').scrollTop = 0;
    openModal($('export-dialog'));
  }

  function submitExport() {
    const scopeInput = document.querySelector('input[name="export-scope"]:checked');
    const formatInput = document.querySelector('input[name="export-format"]:checked');
    const errorBox = $('export-error');
    errorBox.hidden = true;
    if (!scopeInput || !formatInput || scopeInput.disabled) {
      errorBox.textContent = '请选择一个可用的导出范围。';
      errorBox.hidden = false;
      return;
    }
    const scope = scopeInput.value;
    const format = formatInput.value;
    const items = scope === 'favorites'
      ? state.questions.filter(function (q) { return state.favorites.has(q.question_id); })
      : getFilteredQuestions();
    if (!items.length) {
      errorBox.textContent = '所选范围内没有题目，请更换范围或先调整筛选。';
      errorBox.hidden = false;
      return;
    }
    const stamp = formatFileStamp(new Date());
    const label = scope === 'favorites' ? '收藏' : '筛选结果';
    let content;
    let mime;
    if (format === 'json') {
      content = exportJsonText(items, scope);
      mime = 'application/json';
    } else {
      content = exportCsvText(items);
      mime = 'text/csv';
    }
    try {
      downloadText('模电题库_' + label + '_' + items.length + '题_' + stamp + '.' + format, content, mime);
    } catch (error) {
      errorBox.textContent = '浏览器未能创建下载文件：' + (error && error.message ? error.message : String(error));
      errorBox.hidden = false;
      return;
    }
    closeModal($('export-dialog'));
    showToast('已导出 ' + items.length + ' 题（' + (scope === 'favorites' ? '收藏' : '当前筛选结果') + ' · ' + format.toUpperCase() + '）');
  }

  // ================================================================
  //  打印当前筛选结果（全部匹配题目，不受分页限制）
  // ================================================================
  function buildPrintArea(list) {
    const items = list || getFilteredQuestions();
    const now = new Date();
    const active = activeFilterEntries().map(function (entry) { return entry.label; }).join('；') || '无';
    const sortLabel = SORT_LABELS[state.sort] || state.sort;
    const summary = '范围：' + SCOPE_LABELS[state.scope] + ' · 共 ' + items.length + ' 题 · 排序：' + sortLabel + ' · 筛选：' + active;
    const cardHtml = items.length
      ? '<div class="print-list">' + items.map(function (q) { return questionCardHtml(q, { mode: 'print' }); }).join('') + '</div>'
      : '<p class="print-empty">当前筛选结果为空。</p>';
    $('print-area').innerHTML =
      '<header class="print-header">' +
        '<p class="print-overline">MY COURSE INDEX / QUESTION ARCHIVE</p>' +
        '<h1>' + esc(state.meta.book_title || '题库') + ' · 筛选结果</h1>' +
        '<p>' + esc([state.meta.authors.join(' / '), state.meta.publisher].filter(Boolean).join(' · ')) + '　生成时间：' + esc(formatDateTime(now)) + '</p>' +
        '<p class="print-summary">' + esc(summary) + '</p>' +
      '</header>' + cardHtml +
      '<footer class="print-footer">本打印稿只包含题目、出处与答案位置提示，不含答案、解析或解题步骤。仅限个人学习检索。原书内容版权归原作者与出版方所有。</footer>';
    $('print-area').setAttribute('aria-hidden', 'false');
  }

  function clearPrintArea() {
    $('print-area').innerHTML = '';
    $('print-area').setAttribute('aria-hidden', 'true');
  }

  function printFilteredResults() {
    if (!state.ready) return;
    const list = getFilteredQuestions();
    if (!list.length) {
      showToast('当前筛选没有可打印的题目。');
      return;
    }
    buildPrintArea(list);
    const images = Array.from($('print-area').querySelectorAll('img'));
    let called = false;
    const finish = function () {
      if (called) return;
      called = true;
      window.print();
    };
    const timer = window.setTimeout(finish, 1800);
    Promise.allSettled(images.map(function (image) {
      if (image.complete) return Promise.resolve();
      return new Promise(function (resolve) {
        image.addEventListener('load', resolve, { once: true });
        image.addEventListener('error', resolve, { once: true });
      });
    })).then(function () {
      window.clearTimeout(timer);
      finish();
    });
  }

  // ================================================================
  //  弹窗、提示与题图预览
  // ================================================================
  function openModal(dialog) {
    if (!dialog || dialog.open) return;
    const toastRegion = $('toast-region');
    if (toastRegion) Array.from(toastRegion.children).forEach(function (toast) { toast.remove(); });
    dialog.showModal();
    document.body.classList.add('modal-open');
  }

  function closeModal(dialog) {
    if (dialog && dialog.open) dialog.close();
  }

  function syncModalState() {
    if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
  }

  function showToast(message) {
    const region = $('toast-region');
    if (!region) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;
    region.appendChild(toast);
    while (region.children.length > 3) region.removeChild(region.firstElementChild);
    window.setTimeout(function () {
      toast.classList.add('is-leaving');
      window.setTimeout(function () { if (toast.parentNode) toast.parentNode.removeChild(toast); }, 220);
    }, 2700);
  }

  function openFigureDialog(asset, caption) {
    const localPath = normalizeAssetPath(asset);
    if (!localPath) return;
    const url = assetUrl(localPath);
    const title = caption || '题图';
    $('figure-preview').src = url;
    $('figure-preview').alt = title;
    $('figure-dialog-title').textContent = title;
    $('figure-caption').textContent = title;
    $('figure-link').href = url;
    openModal($('figure-dialog'));
  }

  // ================================================================
  //  数据加载与启动
  // ================================================================
  function setStage(stage) {
    $('app-loading').hidden = stage !== 'loading';
    $('data-gate').hidden = stage !== 'gate';
    $('load-error').hidden = stage !== 'error';
    $('app-content').hidden = stage !== 'ready';
    document.documentElement.setAttribute('data-app', stage);
  }

  function showGate(message) {
    setStage('gate');
    $('gate-status').textContent = message || '请选择本网站 docs/data/questions.json。';
  }

  function showLoadError(message) {
    state.ready = false;
    setStage('error');
    $('load-error-message').textContent = message;
    window.__APP_ERROR__ = message;
  }

  function bindStaticEvents() {
    const kw = $('q-kw');
    kw.addEventListener('input', function () {
      state.filters.keyword = kw.value;
      state.page = 1;
      syncKeywordClear();
      renderAll();
    });
    kw.addEventListener('search', function () {
      state.filters.keyword = kw.value;
      state.page = 1;
      syncKeywordClear();
      renderAll();
    });
    $('kw-clear').addEventListener('click', function () {
      kw.value = '';
      state.filters.keyword = '';
      state.page = 1;
      syncKeywordClear();
      renderAll();
      kw.focus();
    });
    $('filter-chapter').addEventListener('change', function (event) { state.filters.chapter = event.target.value; state.page = 1; renderAll(); });
    $('filter-type').addEventListener('change', function (event) { state.filters.type = event.target.value; state.page = 1; renderAll(); });
    $('filter-tag').addEventListener('change', function (event) { state.filters.tag = event.target.value; state.page = 1; renderAll(); });
    $('filter-figure').addEventListener('change', function (event) { state.filters.figure = event.target.value; state.page = 1; renderAll(); });
    $('filter-answer').addEventListener('change', function (event) { state.filters.answer = event.target.value; state.page = 1; renderAll(); });
    $('reset-filters').addEventListener('click', clearFiltersOnly);
    $('filter-toggle').addEventListener('click', function () {
      setFilterCollapsed(!$('search-panel').classList.contains('is-collapsed'));
    });
    $('sort-select').addEventListener('change', function (event) { state.sort = event.target.value; state.page = 1; renderResults(); });
    $('page-size').addEventListener('change', function (event) {
      const size = Number(event.target.value);
      state.pageSize = Number.isFinite(size) && size > 0 ? size : 10;
      state.page = 1;
      renderResults();
    });
    $('print-btn').addEventListener('click', printFilteredResults);
    $('random-top').addEventListener('click', openRandomDialog);
    $('random-again').addEventListener('click', drawRandom);
    $('progress-top').addEventListener('click', openProgressDialog);
    $('export-top').addEventListener('click', openExportDialog);
    $('clear-marks-btn').addEventListener('click', clearAllMarks);

    document.querySelector('.scope-tabs').addEventListener('click', function (event) {
      const target = event.target instanceof Element ? event.target.closest('[data-scope]') : null;
      if (!target || !state.ready) return;
      state.scope = target.getAttribute('data-scope');
      state.page = 1;
      renderAll();
    });

    $('progress-dialog').addEventListener('click', function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;
      const tab = target.closest('.progress-tab');
      if (tab) {
        state.progressKind = tab.getAttribute('data-progress-kind') || 'chapter';
        renderProgress();
        return;
      }
      const row = target.closest('.progress-row');
      if (row) applyProgressFilter(row.getAttribute('data-progress-kind'), row.getAttribute('data-progress-value'));
    });

    $('export-form').addEventListener('change', function () {
      $('export-error').hidden = true;
      updateExportFormState();
    });
    $('export-form').addEventListener('submit', function (event) {
      event.preventDefault();
      submitExport();
    });

    document.addEventListener('click', function (event) {
      const target = event.target instanceof Element ? event.target : null;
      if (!target) return;

      const closeButton = target.closest('[data-close-dialog]');
      if (closeButton) {
        const dialog = closeButton.closest('dialog');
        closeModal(dialog);
        return;
      }

      const pageButton = target.closest('#pagination [data-page]');
      if (pageButton && !pageButton.disabled && state.ready) {
        const page = Number(pageButton.getAttribute('data-page'));
        if (Number.isFinite(page) && page >= 1) {
          state.page = page;
          renderResults();
          scrollToResults();
        }
        return;
      }

      const actionElement = target.closest('[data-action]');
      if (!actionElement || !state.ready) return;
      const action = actionElement.getAttribute('data-action');
      if (action === 'toggle-favorite') toggleMark('favorite', actionElement.getAttribute('data-id'));
      else if (action === 'toggle-mastered') toggleMark('mastered', actionElement.getAttribute('data-id'));
      else if (action === 'filter-tag') applyTagFilter(actionElement.getAttribute('data-tag'));
      else if (action === 'clear-filter') clearSingleFilter(actionElement.getAttribute('data-key'));
      else if (action === 'clear-filters') clearFiltersOnly();
      else if (action === 'show-all') showAllQuestions();
      else if (action === 'open-figure') openFigureDialog(actionElement.getAttribute('data-asset'), actionElement.getAttribute('data-caption'));
    });

    document.querySelectorAll('dialog').forEach(function (dialog) {
      dialog.addEventListener('click', function (event) {
        if (event.target === dialog) closeModal(dialog);
      });
      dialog.addEventListener('close', syncModalState);
      dialog.addEventListener('cancel', function () {
        window.setTimeout(syncModalState, 0);
      });
    });

    document.addEventListener('error', function (event) {
      const target = event.target;
      if (target instanceof HTMLImageElement) {
        const media = target.closest('.figure-media');
        if (media) media.classList.add('is-broken');
      }
    }, true);
    $('figure-preview').addEventListener('error', function () {
      if ($('figure-dialog').open) $('figure-caption').textContent = '题图未能加载，请检查 docs/assets/ 下的对应文件。';
    });

    window.addEventListener('beforeprint', function () {
      if (state.ready && !$('print-area').innerHTML.trim()) buildPrintArea();
    });
    window.addEventListener('afterprint', function () {
      window.setTimeout(clearPrintArea, 30);
    });

    window.addEventListener('storage', function (event) {
      if (event.key !== STORAGE_KEY || !state.ready) return;
      readMarksFromStorage(false);
      renderAll();
      if ($('progress-dialog').open) renderProgress();
      if ($('random-dialog').open) drawRandom();
      document.dispatchEvent(new CustomEvent('questionbank:marks-changed'));
    });

    $('gate-file').addEventListener('change', function (event) {
      const file = event.target.files && event.target.files[0];
      if (!file) return;
      $('gate-status').textContent = '正在读取并校验 JSON…';
      file.text().then(function (text) {
        let data;
        try { data = JSON.parse(text.replace(/^\uFEFF/, '')); }
        catch (error) { throw new Error('文件不是有效的 JSON：' + error.message); }
        boot(data, '本地文件');
        showToast('已从「' + file.name + '」载入题库');
      }).catch(function (error) {
        setStage('gate');
        $('gate-status').textContent = '读取失败：' + (error && error.message ? error.message : String(error));
      }).finally(function () {
        event.target.value = '';
      });
    });
    $('gate-retry').addEventListener('click', tryAutoLoad);
    $('load-retry').addEventListener('click', tryAutoLoad);
    $('load-pick').addEventListener('click', function () { showGate('请选择 docs/data/questions.json。'); });
  }

  async function tryAutoLoad() {
    state.loading = true;
    state.ready = false;
    setStage('loading');
    if (window.location.protocol === 'file:') {
      state.loading = false;
      showGate('直接打开本地文件时，请手动选择 docs/data/questions.json 以确认载入题库；无需联网。');
      return;
    }
    try {
      const response = await fetch('./data/questions.json', { cache: 'no-store' });
      if (!response.ok) throw new Error('HTTP ' + response.status + (response.statusText ? ' ' + response.statusText : ''));
      let data;
      try { data = await response.json(); }
      catch (error) { throw new Error('questions.json 不是有效的 JSON'); }
      boot(data, '自动读取');
    } catch (error) {
      const message = error && error.message ? error.message : String(error);
      window.__APP_ERROR__ = message;
      showLoadError('读取 ./data/questions.json 失败：' + message + '。请确认该文件存在，并与 index.html 一起部署。');
    } finally {
      state.loading = false;
    }
  }

  function boot(raw, sourceName) {
    const normalized = normalizeBank(raw);
    state.questions = normalized.questions;
    state.meta = normalized.meta;
    state.byId = new Map(state.questions.map(function (q) { return [q.question_id, q]; }));
    state.filters = emptyFilters();
    state.sort = 'textbook';
    state.scope = 'all';
    state.page = 1;
    state.pageSize = 10;
    state.lastRandomId = null;
    state.storageWarned = false;
    state.storageOK = true;
    readMarksFromStorage(false);

    applyMetadata();
    initFilterOptions();
    syncFilterControls();
    setFilterCollapsed(Boolean(window.matchMedia && window.matchMedia('(max-width: 760px)').matches));
    renderAll();

    const total = state.questions.length;
    $('random-top').disabled = total === 0;
    $('progress-top').disabled = total === 0;
    $('export-top').disabled = total === 0;
    state.ready = true;
    setStage('ready');
    window.__APP_READY__ = true;
    window.__APP_SOURCE__ = sourceName || 'unknown';
    window.QuestionBankApp = Object.freeze({
      getFilteredIds: function () { return getFilteredQuestions().map(function (q) { return q.question_id; }); },
      getStats: function () {
        const current = getFilteredQuestions();
        return {
          total: state.questions.length,
          filtered: current.length,
          favorites: state.favorites.size,
          mastered: state.mastered.size,
          page: state.page,
          pageSize: state.pageSize,
          scope: state.scope,
          sort: state.sort
        };
      },
      getQuestion: function (id) {
        const q = state.byId.get(id);
        return q ? toExportQuestion(q) : null;
      },
      getAllQuestions: function () {
        return state.questions.map(toExportQuestion);
      }
    });
    if (!state.storageOK) notifyStorageIssue();
    document.dispatchEvent(new CustomEvent('questionbank:ready', {
      detail: { total: total, source: sourceName || 'unknown' }
    }));
    document.dispatchEvent(new CustomEvent('questionbank:marks-changed'));
  }

  function init() {
    bindStaticEvents();
    tryAutoLoad();
  }

  init();
})();
