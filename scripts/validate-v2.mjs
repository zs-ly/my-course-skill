#!/usr/bin/env node
/**
 * v2 数据校验器（只读，不修改任何数据）
 * 用法：node scripts/validate-v2.mjs
 *
 * 校验内容：
 * - 原题 questions.json 未被改动（基线 SHA-256）
 * - 知识卡 / 导图 / 学习路径引用完整
 * - 公式、电路、闪卡、术语字段与引用有效
 * - 已生成的自测题字段、答案、ID、重复题干、章节归属
 * - quiz_index.json 与 quiz 文件数量、_progress.json 的完成章节状态一致
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();
const D = (...p) => path.join(ROOT, ...p);
const errors = [];
const warnings = [];
const stats = {};
const BASELINE_QUESTIONS_SHA256 = 'c74ec3b0391c878b2f415d3885693df4cbb4a7b4daa3b86d8bb3e5a316574aa2'.toUpperCase();
const REQUIRED_QUIZ_CHAPTERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const EXPECTED_TARGETS = { 1: 72, 2: 72, 3: 50, 4: 50, 5: 46, 6: 50, 7: 50, 8: 50, 9: 50, 10: 50, 11: 60 };
const QUIZ_TYPES = new Set(['single', 'multiple', 'fill', 'judge']);
const DIFFICULTIES = new Set(['基础', '中等', '综合']);

function fail(msg) { errors.push(msg); }
function warn(msg) { warnings.push(msg); }
function readJson(rel) {
  const full = D(rel);
  try { return JSON.parse(fs.readFileSync(full, 'utf8').replace(/^\uFEFF/, '')); }
  catch (e) { fail(`${rel}: JSON 无法解析/读取：${e.message}`); return null; }
}
function isNonEmptyString(v) { return typeof v === 'string' && v.trim().length > 0; }
function normStem(s) {
  return String(s).normalize('NFKC').toLowerCase().replace(/\s+/g, '')
    .replace(/[。？?；;：:，,、（）()【】\[\]“”"'']/g, '');
}

// ---------- 0) 原题保护 ----------
const questionsPath = D('docs', 'data', 'questions.json');
if (!fs.existsSync(questionsPath)) fail('缺少 docs/data/questions.json');
else {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(questionsPath)).digest('hex').toUpperCase();
  stats.questionsSha256 = hash;
  if (hash !== BASELINE_QUESTIONS_SHA256) fail(`docs/data/questions.json 原始快照哈希不符：${hash}（应保持 ${BASELINE_QUESTIONS_SHA256}）`);
  const bank = readJson('docs/data/questions.json');
  if (bank) {
    if (!bank.meta || !Array.isArray(bank.questions)) fail('questions.json 顶层结构损坏');
    stats.originalQuestions = Array.isArray(bank.questions) ? bank.questions.length : 0;
    if (stats.originalQuestions !== 284) fail(`原题数量应为 284，实际 ${stats.originalQuestions}`);
  }
}

// ---------- 1) 知识卡 / 索引 / 导图 / 路径 ----------
const kc = readJson('docs/data/knowledge_cards.json');
const ki = readJson('docs/data/knowledge_index.json');
const mm = readJson('docs/data/mindmap.json');
const lp = readJson('docs/data/learning_path.json');
const cardChapters = new Map();
if (kc) {
  if (!Array.isArray(kc.cards) || kc.cards.length !== 65) fail('knowledge_cards.json 应含 65 张知识卡');
  const ids = new Set();
  for (const c of kc.cards || []) {
    if (!isNonEmptyString(c.card_id)) fail('知识卡缺少 card_id');
    if (ids.has(c.card_id)) fail(`知识卡 card_id 重复：${c.card_id}`);
    ids.add(c.card_id);
    cardChapters.set(c.card_id, Number(c.chapter));
  }
  stats.cards = ids.size;
  if (mm) {
    let mmCount = 0;
    const seen = new Set();
    if (!Array.isArray(mm.chapters)) fail('mindmap.json 缺少 chapters');
    for (const ch of mm.chapters || []) {
      const chNum = Number(ch.chapter);
      for (const sec of ch.sections || []) {
        for (const n of sec.nodes || []) {
          mmCount += 1;
          if (!n.card_id || !ids.has(n.card_id)) fail(`mindmap 节点引用未知 card_id：${n.card_id}`);
          if (seen.has(n.card_id)) fail(`mindmap 节点重复：${n.card_id}`);
          seen.add(n.card_id);
          if (cardChapters.get(n.card_id) !== chNum) fail(`mindmap 节点 ${n.card_id} 章号不一致`);
        }
      }
    }
    if (mmCount !== ids.size) fail(`mindmap 节点数 ${mmCount} != 知识卡数 ${ids.size}`);
    stats.mindmapNodes = mmCount;
  }
  if (lp) {
    const lpIds = new Set();
    for (const n of lp.nodes || []) {
      if (!n.id || !ids.has(n.id)) fail(`learning_path 节点引用未知 ID：${n.id}`);
      if (lpIds.has(n.id)) fail(`learning_path 节点重复：${n.id}`);
      lpIds.add(n.id);
    }
    for (const e of lp.edges || []) {
      if (!ids.has(e.from)) fail(`learning_path 边起点未知：${e.from}`);
      if (!ids.has(e.to)) fail(`learning_path 边终点未知：${e.to}`);
    }
    if (lpIds.size !== ids.size) fail(`learning_path 节点数 ${lpIds.size} != 知识卡数 ${ids.size}`);
    stats.learningPathEdges = (lp.edges || []).length;
  }
}

// ---------- 2) 公式 ----------
const fData = readJson('docs/data/formulas.json');
if (fData) {
  if (!Array.isArray(fData.formulas) || !fData.formulas.length) fail('formulas.json 缺少 formulas 数组');
  const seen = new Set();
  let calcs = 0;
  for (const f of fData.formulas || []) {
    if (!isNonEmptyString(f.id) || seen.has(f.id)) fail(`公式 id 缺失或重复：${f.id}`);
    seen.add(f.id);
    for (const key of ['name', 'formula', 'conditions', 'pitfalls']) if (!isNonEmptyString(f[key])) fail(`公式 ${f.id} 缺字段 ${key}`);
    if (!Array.isArray(f.variables) || !f.variables.length) fail(`公式 ${f.id} 缺 variables`);
    if (!Array.isArray(f.card_ids) || !f.card_ids.length) fail(`公式 ${f.id} 缺 card_ids`);
    for (const c of f.card_ids || []) if (!cardChapters.has(c)) fail(`公式 ${f.id} 引用未知知识卡 ${c}`);
    if (f.calculator) {
      calcs += 1;
      if (!Array.isArray(f.calculator.inputs) || !f.calculator.inputs.length) fail(`公式 ${f.id} 计算器缺 inputs`);
      const keys = (f.calculator.inputs || []).map((i) => i.key);
      if (new Set(keys).size !== keys.length) fail(`公式 ${f.id} 计算器输入 key 重复`);
      try {
        const scope = Object.fromEntries((f.calculator.inputs || []).map((i) => [i.key, Number(i.default)]));
        const fn = new Function(...keys, `"use strict"; return (${f.calculator.expression});`);
        const value = fn(...keys.map((k) => scope[k]));
        if (!Number.isFinite(value)) fail(`公式 ${f.id} 计算器默认值结果不是有限数：${value}`);
        for (const sec of f.calculator.secondary || []) {
          const sfn = new Function(...keys, `"use strict"; return (${sec.expression});`);
          const sv = sfn(...keys.map((k) => scope[k]));
          if (!Number.isFinite(sv)) fail(`公式 ${f.id} 计算器副输出 ${sec.label} 不是有限数：${sv}`);
        }
      } catch (e) { fail(`公式 ${f.id} 计算器表达式无法执行：${e.message}`); }
    }
  }
  stats.formulas = seen.size;
  stats.formulaCalculators = calcs;
}

// ---------- 3) 典型电路 / 闪卡 / 术语 ----------
const circuitData = readJson('docs/data/circuits.json');
if (circuitData) {
  if (!Array.isArray(circuitData.circuits) || !circuitData.circuits.length) fail('circuits.json 缺少 circuits 数组');
  const seen = new Set();
  for (const c of circuitData.circuits || []) {
    if (!isNonEmptyString(c.id) || seen.has(c.id)) fail(`电路卡 id 缺失或重复：${c.id}`);
    seen.add(c.id);
    for (const key of ['name', 'summary']) if (!isNonEmptyString(c[key])) fail(`电路卡 ${c.id} 缺字段 ${key}`);
    for (const key of ['features', 'static_steps', 'dynamic_steps', 'applications', 'common_mistakes', 'card_ids', 'related_question_ids']) {
      if (!Array.isArray(c[key]) || !c[key].length) fail(`电路卡 ${c.id} 缺非空数组 ${key}`);
    }
    for (const card of c.card_ids || []) if (!cardChapters.has(card)) fail(`电路卡 ${c.id} 引用未知知识卡 ${card}`);
  }
  stats.circuits = seen.size;
}
const flashData = readJson('docs/data/flashcards.json');
if (flashData) {
  if (!Array.isArray(flashData.cards) || !flashData.cards.length) fail('flashcards.json 缺少 cards 数组');
  const seen = new Set();
  for (const c of flashData.cards || []) {
    if (!isNonEmptyString(c.id) || seen.has(c.id)) fail(`闪卡 id 缺失或重复：${c.id}`);
    seen.add(c.id);
    if (!['concept', 'compare'].includes(c.kind)) fail(`闪卡 ${c.id} kind 非法：${c.kind}`);
    for (const key of ['front', 'back']) if (!isNonEmptyString(c[key])) fail(`闪卡 ${c.id} 缺字段 ${key}`);
    if (!Array.isArray(c.card_ids) || !c.card_ids.length) fail(`闪卡 ${c.id} 缺 card_ids`);
    for (const card of c.card_ids || []) if (!cardChapters.has(card)) fail(`闪卡 ${c.id} 引用未知知识卡 ${card}`);
    if (c.kind === 'compare') {
      if (!Array.isArray(c.columns) || c.columns.length < 2) fail(`对比闪卡 ${c.id} 缺 columns`);
      if (!Array.isArray(c.rows) || c.rows.length < 2) fail(`对比闪卡 ${c.id} 缺 rows`);
      for (const row of c.rows || []) if (row.length !== (c.columns || []).length) fail(`对比闪卡 ${c.id} 行列数不匹配`);
    }
  }
  stats.flashcards = seen.size;
  stats.compareFlashcards = (flashData.cards || []).filter((c) => c.kind === 'compare').length;
}
const glossaryData = readJson('docs/data/glossary.json');
if (glossaryData) {
  if (!Array.isArray(glossaryData.glossary) || !glossaryData.glossary.length) fail('glossary.json 缺少 glossary 数组');
  const seen = new Set();
  for (const g of glossaryData.glossary || []) {
    if (!isNonEmptyString(g.id) || seen.has(g.id)) fail(`术语 id 缺失或重复：${g.id}`);
    seen.add(g.id);
    for (const key of ['term_en', 'term_zh', 'description']) if (!isNonEmptyString(g[key])) fail(`术语 ${g.id} 缺字段 ${key}`);
    if (!Array.isArray(g.chapters) || !g.chapters.length) fail(`术语 ${g.id} 缺 chapters`);
  }
  stats.glossary = seen.size;
}

// ---------- 4) 自测题 ----------
const progress = readJson('docs/data/quiz/_progress.json');
const index = readJson('docs/data/quiz_index.json');
const completed = new Set((progress && Array.isArray(progress.completed_chapters) ? progress.completed_chapters : []).map(Number));
const quizDir = D('docs', 'data', 'quiz');
const quizFiles = fs.existsSync(quizDir) ? fs.readdirSync(quizDir).filter((f) => /^CH\d{2}\.json$/i.test(f)).sort() : [];
const allQuizIds = new Set();
const allStems = new Map();
const observedCounts = {};
const observedTypes = {};
let totalQuiz = 0;
const perCard = {};
for (const file of quizFiles) {
  const chNum = Number(file.slice(2, 4));
  const data = readJson(`docs/data/quiz/${file}`);
  if (!data) continue;
  const list = Array.isArray(data) ? data : data.questions;
  if (!Array.isArray(list)) { fail(`docs/data/quiz/${file} 缺少 questions 数组`); continue; }
  if (Number(data.chapter) !== chNum) fail(`${file} 的 chapter 与文件名不一致`);
  if (!String(data.disclaimer || '').includes('AI 自拟')) fail(`${file} 缺少“AI 自拟”免责声明`);
  if (data.count !== undefined && data.count !== list.length) fail(`${file} count=${data.count} 与题目数 ${list.length} 不一致`);
  observedCounts[chNum] = list.length;
  observedTypes[chNum] = { single: 0, multiple: 0, fill: 0, judge: 0 };
  for (let i = 0; i < list.length; i += 1) {
    const q = list[i];
    const where = `${file}[${i}] ${q && q.id ? q.id : '(no id)'}`;
    if (!q || typeof q !== 'object') { fail(`${where}: 不是对象`); continue; }
    for (const key of ['id', 'chapter', 'section', 'knowledge_card_id', 'type', 'stem', 'explanation', 'difficulty']) {
      if (q[key] === undefined || q[key] === null || q[key] === '') fail(`${where}: 缺字段 ${key}`);
    }
    if (!/^Q-CH\d{2}-\d{4}$/.test(String(q.id || ''))) fail(`${where}: id 不符合 Q-CHxx-nnnn`);
    else if (Number(String(q.id).slice(4, 6)) !== chNum) fail(`${where}: id 章前缀与章节不符`);
    if (allQuizIds.has(q.id)) fail(`${where}: 自测 ID 全局重复`);
    allQuizIds.add(q.id);
    if (Number(q.chapter) !== chNum) fail(`${where}: chapter 与文件章号不符`);
    const card = String(q.knowledge_card_id || '');
    if (!cardChapters.has(card)) fail(`${where}: 引用未知知识卡 ${card}`);
    else if (cardChapters.get(card) !== chNum) fail(`${where}: 知识卡 ${card} 的章号与题目章号不一致`);
    if (!QUIZ_TYPES.has(q.type)) fail(`${where}: type 非法 ${q.type}`);
    if (!DIFFICULTIES.has(q.difficulty)) fail(`${where}: difficulty 非法 ${q.difficulty}`);
    if (!isNonEmptyString(q.stem)) fail(`${where}: 题干为空`);
    const ns = normStem(q.stem || '');
    if (ns && allStems.has(ns)) fail(`${where}: 题干与 ${allStems.get(ns)} 重复（归一化后）`);
    else if (ns) allStems.set(ns, q.id);
    if (!isNonEmptyString(q.explanation)) fail(`${where}: 解析为空`);
    if (!Array.isArray(q.tags) || !q.tags.length || q.tags.some((t) => !isNonEmptyString(t))) fail(`${where}: tags 为空或格式非法`);
    if (!Array.isArray(q.options)) fail(`${where}: options 不是数组`);
    const options = Array.isArray(q.options) ? q.options : [];
    if (q.type !== 'fill') {
      if (options.length < 2) fail(`${where}: 选择题选项少于 2 个`);
      const keys = options.map((o) => o && o.key);
      if (new Set(keys).size !== keys.length) fail(`${where}: options key 重复`);
      for (const o of options) {
        if (!o || !isNonEmptyString(o.key) || !isNonEmptyString(o.text)) fail(`${where}: options 项缺 key/text`);
      }
      const keySet = new Set(keys);
      if (q.type === 'single' || q.type === 'judge') {
        if (typeof q.answer !== 'string') fail(`${where}: ${q.type} answer 应为单个 key 字符串`);
        else if (!keySet.has(q.answer)) fail(`${where}: answer ${q.answer} 不在 options 中`);
        if (q.type === 'judge') {
          const a = options.find((o) => o.key === 'A'), b = options.find((o) => o.key === 'B');
          if (options.length !== 2 || !a || !b || a.text !== '正确' || b.text !== '错误') fail(`${where}: judge 应为 A=正确、B=错误 两项`);
        }
      }
      if (q.type === 'multiple') {
        if (!Array.isArray(q.answer) || q.answer.length < 2) fail(`${where}: multiple answer 应为至少两个 key 的数组`);
        else {
          if (new Set(q.answer).size !== q.answer.length) fail(`${where}: multiple answer 有重复 key`);
          for (const a of q.answer) if (!keySet.has(a)) fail(`${where}: multiple answer ${a} 不在 options 中`);
        }
      }
    } else {
      if (options.length !== 0) fail(`${where}: fill 的 options 应为空数组`);
      if (!Array.isArray(q.answer) || !q.answer.length) fail(`${where}: fill answer 应为非空数组`);
      else {
        if (q.answer.some((a) => !isNonEmptyString(a))) fail(`${where}: fill answer 含空值/非字符串`);
        if (new Set(q.answer.map((a) => String(a).trim())).size !== q.answer.length) warn(`${where}: fill 可接受答案有重复`);
      }
    }
    observedTypes[chNum][q.type] = (observedTypes[chNum][q.type] || 0) + 1;
    if (!perCard[card]) perCard[card] = { count: 0, ids: [], types: { single: 0, multiple: 0, fill: 0, judge: 0 } };
    perCard[card].count += 1;
    perCard[card].ids.push(q.id);
    if (perCard[card].types[q.type] !== undefined) perCard[card].types[q.type] += 1;
  }
  totalQuiz += list.length;
  const ch = REQUIRED_QUIZ_CHAPTERS.includes(chNum) ? chNum : null;
  if (!ch) fail(`${file}: 非预期章节文件`);
  else if (list.length > 0 && !completed.has(chNum) && progress && progress.status === 'complete') fail(`完成状态下 ${file} 未列入 completed_chapters`);
  if (completed.has(chNum) && list.length === 0) fail(`${file} 标为完成却为空`);
}
stats.quizTotal = totalQuiz;
stats.quizByChapter = Object.fromEntries(REQUIRED_QUIZ_CHAPTERS.map((ch) => [ch, observedCounts[ch] || 0]));
stats.quizTypesByChapter = observedTypes;

if (index) {
  if (index.total !== totalQuiz) fail(`quiz_index.json total=${index.total} != 实际 ${totalQuiz}`);
  for (const ch of REQUIRED_QUIZ_CHAPTERS) {
    const expectFile = `data/quiz/CH${String(ch).padStart(2, '0')}.json`;
    if (!index.files || index.files[ch] !== expectFile) fail(`quiz_index.json files[${ch}] 应为 ${expectFile}`);
    const row = index.by_chapter && index.by_chapter[ch];
    if (!row) fail(`quiz_index.json 缺 by_chapter[${ch}]`);
    else if (row.count !== (observedCounts[ch] || 0)) fail(`quiz_index.json by_chapter[${ch}].count=${row.count} 与实际 ${observedCounts[ch] || 0} 不一致`);
    else if (JSON.stringify(row.types || {}) !== JSON.stringify(observedTypes[ch] || { single: 0, multiple: 0, fill: 0, judge: 0 })) fail(`quiz_index.json by_chapter[${ch}].types 与实际不一致`);
  }
  // by_card 必须与实际题目一一对应（数量、ID 列表与题型分布）。
  for (const [cardId, direct] of Object.entries(perCard)) {
    const row = index.by_card && index.by_card[cardId];
    if (!row) { fail(`quiz_index.json by_card 缺少 ${cardId}`); continue; }
    if (row.count !== direct.count || JSON.stringify(row.ids || []) !== JSON.stringify(direct.ids)) fail(`quiz_index.json by_card[${cardId}] 与实际题目不一致`);
    if (row.types && JSON.stringify(row.types) !== JSON.stringify(direct.types)) fail(`quiz_index.json by_card[${cardId}].types 与实际不一致`);
  }
  for (const cardId of Object.keys(index.by_card || {})) {
    if (!perCard[cardId] && index.by_card[cardId].count > 0) fail(`quiz_index.json by_card 多出 ${cardId}`);
  }
  stats.quizIndexTotal = index.total;
}
if (progress) {
  if (progress.total_written !== totalQuiz) fail(`_progress.json total_written=${progress.total_written} != 实际 ${totalQuiz}`);
  if (progress.counts && JSON.stringify(progress.counts) !== JSON.stringify(Object.fromEntries(REQUIRED_QUIZ_CHAPTERS.map((ch) => [ch, observedCounts[ch] || 0])))) {
    // count 顺序可能不同，比较数值
    for (const ch of REQUIRED_QUIZ_CHAPTERS) if (Number(progress.counts[ch] || 0) !== (observedCounts[ch] || 0)) fail(`_progress.json counts[${ch}]=${progress.counts[ch]} != 实际 ${observedCounts[ch] || 0}`);
  }
  const pendingExpected = REQUIRED_QUIZ_CHAPTERS.filter((ch) => !completed.has(ch));
  if (Array.isArray(progress.pending_chapters) && progress.pending_chapters.map(Number).join(',') !== pendingExpected.join(',')) {
    fail(`_progress.json pending_chapters 与 completed_chapters 不一致：${progress.pending_chapters.join(',')} vs ${pendingExpected.join(',')}`);
  }
  if (progress.status === 'complete') {
    if (completed.size !== 11) fail('_progress.json status=complete 但完成章节不足 11');
    if (totalQuiz < 570 || totalQuiz > 630) fail(`完成状态总题量应约 600，实际 ${totalQuiz}`);
    for (const ch of REQUIRED_QUIZ_CHAPTERS) {
      const n = observedCounts[ch] || 0;
      if (n < 40 || n > 80) fail(`第${ch}章题量 ${n} 不在 40–80 范围`);
      const t = observedTypes[ch] || {};
      const choice = (t.single || 0) + (t.multiple || 0) + (t.judge || 0);
      const ratio = n ? choice / n : 0;
      if (ratio < 0.5 || ratio > 0.7) warn(`第${ch}章选择类占比 ${(ratio * 100).toFixed(1)}% 偏离约 60%`);
      for (const typ of ['single', 'multiple', 'fill', 'judge']) if (!t[typ]) warn(`第${ch}章没有 ${typ} 题`);
    }
  } else {
    for (const ch of completed) {
      const n = observedCounts[ch] || 0;
      if (n < 40 || n > 80) fail(`已完成第${ch}章题量 ${n} 不在 40–80 范围`);
    }
  }
  stats.quizCompletedChapters = [...completed].sort((a, b) => a - b);
  stats.quizStatus = progress.status;
}
if (circuitData) {
  const badQuizRefs = [];
  for (const c of circuitData.circuits || []) {
    for (const id of c.related_quiz_ids || []) if (!allQuizIds.has(id)) badQuizRefs.push(`${c.id}:${id}`);
  }
  if (badQuizRefs.length) fail(`circuits.json related_quiz_ids 引用了不存在的自测题：${badQuizRefs.slice(0, 5).join(', ')}`);
  if (progress && progress.status === 'complete') {
    const missing = (circuitData.circuits || []).filter((c) => (c.card_ids || []).some((card) => perCard[card] && perCard[card].count > 0) && !(c.related_quiz_ids || []).length);
    if (missing.length) fail(`circuits.json 在完成状态下仍有未关联自测题的电路卡：${missing.map((c) => c.id).join(', ')}`);
  }
}

// ---------- 5) 静态入口与相对路径 ----------
const indexPath = D('docs', 'index.html');
if (fs.existsSync(indexPath)) {
  const html = fs.readFileSync(indexPath, 'utf8');
  const refs = Array.from(html.matchAll(/(?:src|href)="([^"]*)"/g)).map((m) => m[1]).filter(Boolean);
  for (const ref of refs) {
    if (ref.startsWith('#') || ref.startsWith('//') || /^(?:[a-z][a-z0-9+.-]*:)/i.test(ref)) continue;
    if (ref.startsWith('/')) { fail(`index.html 使用了以 / 开头的运行资源路径：${ref}`); continue; }
    const local = ref.split('#')[0].split('?')[0];
    if (local && !fs.existsSync(D('docs', decodeURIComponent(local)))) fail(`index.html 引用的本地资源不存在：${ref}`);
  }
  for (const req of ['./styles.css', './v2.css', './app.js', './v2.js']) {
    if (!html.includes(req)) fail(`index.html 缺少相对引用 ${req}`);
  }
  stats.indexRelativeRefs = refs.filter((r) => !r.startsWith('#') && !/^(?:[a-z][a-z0-9+.-]*:)/i.test(r)).length;
}
for (const rel of ['docs/app.js', 'docs/v2.js', 'docs/styles.css', 'docs/v2.css']) {
  if (!fs.existsSync(D(rel))) { fail(`缺少前端文件 ${rel}`); continue; }
  const src = fs.readFileSync(D(rel), 'utf8');
  if (/fetch\(\s*['"`]\//.test(src)) fail(`${rel} 存在以 / 开头的 fetch 路径`);
  if (/['"`]\/my-course-skill\//.test(src)) fail(`${rel} 硬编码了 /my-course-skill/ 根路径`);
}

console.log(JSON.stringify(stats, null, 2));
if (warnings.length) {
  console.log('\nWARNINGS:');
  for (const w of warnings) console.log('  - ' + w);
}
if (errors.length) {
  console.error('\nVALIDATION ERRORS:');
  for (const e of errors) console.error('  - ' + e);
  console.error(`\nFAILED: ${errors.length} error(s), ${warnings.length} warning(s)`);
  process.exit(1);
}
console.log(`\nOK: 0 errors, ${warnings.length} warning(s)`);
