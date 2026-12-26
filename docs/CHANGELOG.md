# 变更日志

本文件记录 `my-course-skill` 的规则、说明与网站变更。**每次修改网站后必须新增一条记录**；规则、流程、说明文件的重要变更也在此登记。最新记录放在最上方，不覆盖旧记录。

## 2026-12-26 — v2 阶段 5：600 道 AI 自拟自测题完成

- 类型：数据 / 校验
- 变更：按章生成 AI 自拟自测题并分批提交，最终 11 章共 600 题；题型合计 单选 250、多选 74、判断 24、填空 252（选择类 348 / 58%，填空 252 / 42%）。每题均含 ID、章节、小节、知识卡、题型、题干、选项、答案、简短解析、难度、标签。
- 分批提交（每批同步 `quiz_index.json`、`_progress.json` 与 `circuits.json` 的 `related_quiz_ids`）：
  - `a1e0ecf` — 第1章补足至 72 题 + 第2章 72 题（累计 144）
  - `a1e62b9` — 第3–4章各 50 题（累计 244）
  - `7e0efaa` — 第5–6章 46 + 50 题（累计 340）
  - `a7c87d3` — 第7–8章各 50 题（累计 440）
  - `f601fce` — 第9–10章各 50 题（累计 540）
  - `8cbeaa0` — 第11章 60 题；全部 600 题完成
- 各章题数：72 / 72 / 50 / 50 / 46 / 50 / 50 / 50 / 50 / 50 / 60。
- 验证：`node scripts/validate-v2.mjs` 通过（0 errors / 0 warnings）：ID 全局唯一、字段完整、答案合法、题干归一化去重、知识卡归属正确、章节分布合理、索引/进度/电路关联自测一致，`_progress.json` 状态 complete；`docs/data/questions.json` SHA-256 仍为 `C74EC3…74AA2`，原题未改动。未做人工逐题教研审校（AI 自拟内容可能仍有瑕疵，使用前请核对知识卡与教材）。
- 回滚：按相反顺序 `git revert 8cbeaa0 f601fce a7c87d3 7e0efaa a1e62b9 a1e0ecf`；或先 revert 后续提交再 revert 本阶段。回滚后重新运行校验器并同步 `_progress.json`。

## 2026-12-26 — v2 阶段 6–7：全模块联调、最终验证与文档

- 类型：功能 / 样式 / 文档 / 测试
- 变更：完成全部 v2 模块联调与测试；更新 `README.md`、`docs/README.md`、`docs/AI_START_PROMPT.md`，补充功能使用、数据位置、自测统计、校验/续传、能力边界、localStorage、部署与回滚说明；`docs/v2.css` 调整为细滚动条（Chromium ::-webkit-scrollbar，Firefox 标准属性）。`docs/data/questions.json` 与 `docs/assets/` 未改动。
- 验证：`node --check docs/app.js docs/v2.js scripts/validate-v2.mjs scripts/sync-quiz-data.mjs` 通过；`node scripts/validate-v2.mjs` 通过（0 errors / 0 warnings，quiz total 600，by_card/index/progress 一致，相对路径检查通过）。真实浏览器（ego-browser / Chromium）已验证：仪表盘、原题库加载与回归、随机自测（即时判分/交卷、题号导航、标记、结果面板、逐题回顾）、错题本、闪卡翻转与自评、知识卡详情、思维导图展开与搜索、公式选择/计算器、电路卡搜索、术语筛选、学习路径先验详情、全局搜索、主题切换、备份导出/导入、移动端导航与移动端仪表盘。实际系统打印对话框与 `file://` 本地读取未在当前自动化环境执行；用 `window.print` 桩验证了题目卷/答案卷内容与标题分开。最终文档提交哈希见交付说明与 Git 历史。
- 回滚：revert 本阶段文档提交；若回滚整个 v2，建议从 `8cbeaa0` 往前逐一 revert 到 `7eff35f`，最后保留原始 `a6f5fd1` 基线。

## 2026-12-26 — v2 阶段 3–4：学习助手前端、自测与错题闭环

- 类型：功能 / 样式 / 交互
- 变更：将 `docs/index.html` 升级为“模拟电子技术基础学习助手”入口：新增侧边导航、全局搜索、深浅主题、学习仪表盘；把原题库包裹在独立视图并保留原 `app.js`/`styles.css` 的全部检索、筛选、随机、收藏/已掌握、进度、导出、分页、排序、打印与题图放大逻辑。新增 `docs/v2.css`、`docs/v2.js`：AI 自拟自测设置/作答/判分/即时或交卷模式/题号导航/标记/结果回顾、错题本（章节与知识点统计、推荐、移出、重练、JSON/CSV 导出、打印）、知识卡与思维导图、公式速查计算器、典型电路、闪卡间隔复习、术语、学习路径、备份恢复、自测题目卷/答案卷打印和快捷键。所有新模块均标注 AI 自拟辅助学习边界。
- 新增 / 修改文件：`docs/index.html`、`docs/v2.css`、`docs/v2.js`、`docs/app.js`（仅加只读 API、事件派发钩子，不改变原题呈现/导出）、`docs/data/quiz/CH01.json`（30 题样例题）、`docs/data/quiz_index.json`、`docs/data/quiz/_progress.json`、`docs/data/circuits.json`（同步关联自测）、`scripts/sync-quiz-data.mjs`、`scripts/validate-v2.mjs`。
- 验证：`node --check docs/app.js docs/v2.js` 通过；`scripts/validate-v2.mjs` 通过（30 道样例题的结构/答案/ID/重复检查）；真实浏览器验证了仪表盘、原题库 284 题加载、AI 自测（即时判分、交卷结果、历史统计）、错题本读写、闪卡翻转与自评、知识卡详情、思维导图展开/搜索、公式计算器、术语/电路/路径筛选、全局搜索、备份导出/导入、移动端导航、深色主题；原题库 `questions.json` 的 SHA-256 仍为基线，未发生改动。`file://` 与打印对话框受浏览器/测试环境限制，未做真实系统打印；打印 DOM 已用 `window.print` 桩验证题目卷不含答案、答案卷含答案。后续章节自测题分批追加并在各自阶段验证。
- 回滚：revert 本阶段 `feat: add v2 learning assistant shell and self-test flow` 提交；样例题与前端可用 `git revert` 恢复到 v2 规则/数据层状态（共 30 道样例题仅在 revert 该提交时移除）。

## 2026-12-26 — v2 阶段 2：知识辅助数据层

- 类型：数据 / 文档
- 变更：新增学习助手所需的辅助学习数据，全部位于 `docs/data/`；`questions.json` 保持原样（SHA-256 仍为基线 `C74EC3…74AA2`）。
- 新增文件：`knowledge_cards.json`、`knowledge_index.json`（课程技能源副本）、`mindmap.json`（65 个知识点，章→节→节点）、`learning_path.json`（65 节点 / 70 条先修与衔接边）、`formulas.json`（38 条，36 个带计算器）、`circuits.json`（19 张电路卡）、`flashcards.json`（40 张，含 10 张对比卡）、`glossary.json`（60 条术语）、`quiz_index.json` 与 `quiz/_progress.json` 初始骨架；新增 `scripts/validate-v2.mjs`。
- 验证：`node scripts/validate-v2.mjs` 通过（0 errors / 0 warnings）；公式计算器默认输入结果均为有限数值；JSON 可解析，知识卡/导图/路径引用完整；原题库哈希未变。未生成自测题（下一步先做第 1 章样例）。
- 回滚：revert 本阶段 `data: add v2 knowledge and auxiliary learning datasets` 提交。

## 2026-12-26 — AI 开发规则初始化

- 类型：规则 / 文档初始化
- 变更：建立长期有效的 AI 修改仓库规则与工作流，明确最高优先级入口、强制阅读、仓库路径、红线禁止、修改流程、现有功能保留清单、数据字段约定、验收清单与新对话启动模板。
- 新增文件：
  - `AGENTS.md`
  - `docs/AI_DEV_RULES.md`
  - `docs/AI_START_PROMPT.md`
  - `docs/CHANGELOG.md`
- 更新文件：`README.md`（在显眼位置增加“AI 开发规则入口”，附规则文件、启动模板用途与网站链接；保留原有内容与版权说明）。
- 未改动：`docs/index.html`、`docs/styles.css`、`docs/app.js`、`docs/data/questions.json`、`docs/assets/`、`.github/skills/my-course-skill/`、根目录 `data/`；未修改网站功能、未改题库、未做题。
- 验证：提交后核对本次 commit 只涉及上述 5 个文件；回读规则文件与 README 新增入口；通过 GitHub API 对比保护文件的 blob SHA 未变化。本次为纯文档变更，不需要网站功能回归。
- 提交：`chore: add AI development rules and workflow`（直接提交到 `main`，提交哈希见交付说明与 GitHub 提交记录）。
- 回滚：`git revert <本次提交哈希>`，或回滚对应的 main 提交，恢复 README 原内容并移除新增的四个规则/说明文件。

---

后续每次修改网站时，在此模板基础上新增记录：

```markdown
## YYYY-MM-DD — 简短标题

- 类型：功能 / 修复 / 样式 / 文档 / 配置
- 变更：做了什么、为什么、对用户的影响
- 涉及文件：`docs/...`
- 验证：运行的检查与结果；未验证项及原因
- 提交 / PR：真实链接或哈希
- 回滚：`git revert <提交哈希>` / 回滚 PR 的方式
```
