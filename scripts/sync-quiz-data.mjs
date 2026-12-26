#!/usr/bin/env node
/**
 * 根据 docs/data/quiz/CHxx.json 重算 quiz_index.json 与 _progress.json。
 * 用法示例：
 *   node scripts/sync-quiz-data.mjs --in-progress 1 --note "第1章30题样例题已接入验证" --validated
 *   node scripts/sync-quiz-data.mjs --completed "1,2" --note "第1–2章完成" --validated
 *   node scripts/sync-quiz-data.mjs --status complete --note "全部章节完成" --validated
 * 不传 --completed 时保留原完成列表；不传 --note 不追加批次记录。
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const D = (...p) => path.join(ROOT, ...p);
const args = process.argv.slice(2);
function arg(name) {
  const i = args.indexOf(`--${name}`);
  return i >= 0 && i + 1 < args.length && !args[i + 1].startsWith('--') ? args[i + 1] : null;
}
function flag(name) { return args.includes(`--${name}`); }
const now = new Date().toISOString();

const idxPath = D('docs/data/quiz_index.json');
const progressPath = D('docs/data/quiz/_progress.json');
const idx = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const progress = JSON.parse(fs.readFileSync(progressPath, 'utf8'));
const oldCompleted = new Set((progress.completed_chapters || []).map(Number));
let completed = oldCompleted;
if (arg('completed') !== null) {
  completed = new Set(arg('completed').split(',').map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n >= 1 && n <= 11));
}
const allChapters = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const quizDir = D('docs/data/quiz');
const counts = {};
const byChapter = {};
const files = {};
const byCard = {};
let total = 0;
const titles = {};
const targets = {};
for (const ch of allChapters) {
  const key = String(ch);
  const file = `data/quiz/CH${String(ch).padStart(2, '0')}.json`;
  files[key] = file;
  const old = idx.by_chapter && idx.by_chapter[key] ? idx.by_chapter[key] : {};
  targets[key] = old.target || 0;
  titles[key] = old.title || '';
  const full = D('docs', file);
  if (!fs.existsSync(full)) { counts[key] = 0; byChapter[key] = { chapter: ch, title: titles[key], target: targets[key], count: 0, status: 'pending', file, types: { single: 0, multiple: 0, fill: 0, judge: 0 } }; continue; }
  const data = JSON.parse(fs.readFileSync(full, 'utf8').replace(/^\uFEFF/, ''));
  const list = Array.isArray(data) ? data : data.questions || [];
  const types = { single: 0, multiple: 0, fill: 0, judge: 0 };
  for (const q of list) {
    if (types[q.type] !== undefined) types[q.type] += 1;
    if (!byCard[q.knowledge_card_id]) byCard[q.knowledge_card_id] = { count: 0, types: { single: 0, multiple: 0, fill: 0, judge: 0 }, ids: [] };
    byCard[q.knowledge_card_id].count += 1;
    if (byCard[q.knowledge_card_id].types[q.type] !== undefined) byCard[q.knowledge_card_id].types[q.type] += 1;
    byCard[q.knowledge_card_id].ids.push(q.id);
  }
  counts[key] = list.length;
  total += list.length;
  titles[key] = data.title || titles[key];
  byChapter[key] = {
    chapter: ch, title: titles[key], target: targets[key], count: list.length,
    status: completed.has(ch) ? 'completed' : (list.length ? 'in_progress' : 'pending'),
    file, types
  };
}
const pending = allChapters.filter((ch) => !completed.has(ch));
const inProgress = allChapters.filter((ch) => !completed.has(ch) && (counts[String(ch)] || 0) > 0);
const finalStatus = allChapters.every((ch) => completed.has(ch)) ? 'complete' : 'in_progress';
const newIdx = {
  ...idx,
  total,
  target_total: 600,
  validated: flag('validated'),
  generated_at: total > 0 ? now : idx.generated_at || null,
  files,
  by_chapter: byChapter,
  by_card: byCard,
  counts,
  progress_file: 'data/quiz/_progress.json',
  notes: total > 0 ? '按章按需加载；已通过 scripts/validate-v2.mjs 的章节以 validated 标记与 Git 历史为准。' : idx.notes
};
fs.writeFileSync(idxPath, JSON.stringify(newIdx, null, 2) + '\n');
const newProgress = {
  ...progress,
  status: arg('status') || finalStatus,
  target_total: 600,
  total_written: total,
  completed_chapters: Array.from(completed).sort((a, b) => a - b),
  in_progress_chapters: inProgress,
  pending_chapters: pending,
  counts,
  updated_at: now
};
if (arg('note')) {
  newProgress.batches = Array.isArray(newProgress.batches) ? newProgress.batches : [];
  newProgress.batches.push({ at: now, action: arg('action') || 'chapter-batch', note: arg('note'), total_after: total, completed_after: newProgress.completed_chapters.slice() });
  newProgress.notes = arg('note');
}
fs.writeFileSync(progressPath, JSON.stringify(newProgress, null, 2) + '\n');
// 同步电路卡的“关联自测题”字段：每张卡取前 4 道相关 AI 自拟自测题。
const circuitPath = D('docs/data/circuits.json');
if (fs.existsSync(circuitPath)) {
  const circuitData = JSON.parse(fs.readFileSync(circuitPath, 'utf8').replace(/^\uFEFF/, ''));
  for (const circuit of circuitData.circuits || []) {
    const ids = [];
    for (const cardId of circuit.card_ids || []) {
      for (const id of (byCard[cardId] && byCard[cardId].ids) || []) {
        if (!ids.includes(id)) ids.push(id);
        if (ids.length >= 4) break;
      }
      if (ids.length >= 4) break;
    }
    circuit.related_quiz_ids = ids;
  }
  fs.writeFileSync(circuitPath, JSON.stringify(circuitData, null, 2) + '\n');
}
console.log(JSON.stringify({ total, completed: newProgress.completed_chapters, in_progress: inProgress, pending, validated: newIdx.validated }, null, 2));
