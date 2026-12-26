# AI 开发规则与工作流（v2.0）

- 版本：2.0（学习助手升级）
- 生效日期：2026-12-26
- 适用范围：`zs-ly/my-course-skill` 全仓库的所有 AI 会话与协作者
- 最高优先级入口：[`AGENTS.md`](../AGENTS.md)；本文件是配套完整规范，二者一起遵守。

> 规则优先于旧方案、历史说明与方便性考虑。若需求与本规则冲突，应说明边界，不得自行放宽“原题不生成答案 / 不改题干 / 不泄露密钥”等红线。

## 0. 项目事实基线（v2）

- 仓库：`zs-ly/my-course-skill`，默认分支 `main`。
- 网站：https://zs-ly.github.io/my-course-skill/ ，GitHub Pages 保持 `main` + `/docs`。
- 纯前端静态站，无构建步骤、无框架、无外部 CDN/字体/后端依赖。原题前端为 `docs/app.js` + `docs/styles.css`；v2 外壳与模块为 `docs/v2.js` + `docs/v2.css`。
- 课件知识源：`.github/skills/my-course-skill/`，65 张知识卡（含绪论 1 张）与 `knowledge_index.json`。
- 网站原题：`docs/data/questions.json`（284 题，例题 48、章末习题 236，11 个有题章节，196 张题图，204 次引用）。**v2 不得改动该文件与 `docs/assets/`。**
- 自测题：`docs/data/quiz/CH01.json`…`CH11.json`，约 600 题，按章拆分、按需加载；索引 `docs/data/quiz_index.json`；进度 `docs/data/quiz/_progress.json`。
- 辅助数据：`knowledge_cards.json`、`knowledge_index.json`、`mindmap.json`、`formulas.json`、`circuits.json`、`flashcards.json`、`glossary.json`、`learning_path.json`，均位于 `docs/data/`。
- 版权与使用边界：保留 `docs/COPYRIGHT.md`、`README.md` 中已有说明；本仓库不是出版社授权版本。

目录职责：

| 位置 | 职责 | 修改边界 |
|---|---|---|
| `docs/index.html` | 静态入口、v2 导航/模块骨架、对话框 | 可增量升级；保留 v2 所需原题 ID 与相对引用 |
| `docs/styles.css`、`docs/app.js` | 原题检索、筛选、随机、收藏、进度、导出、打印、公式渲染 | 保留全部原功能；只做接入 v2 的最小补丁 |
| `docs/v2.css`、`docs/v2.js` | v2 外壳、仪表盘、自测、知识卡/导图、工具、主题、搜索、备份 | 新增；不把自测答案写入原题区域 |
| `docs/data/questions.json` | 原书题库运行时数据 | **禁止改动**；结构与题量保持 |
| `docs/data/quiz/` | AI 自拟自测题、进度 | 可新增；按章、可校验、带免责声明 |
| `docs/data/*.json` 辅助数据 | 知识卡、导图、公式、电路、闪卡、术语、路径 | 可新增；引用真实知识卡与章节 |
| `docs/assets/` | 原题图片 | 不无故增删或改名；`assets` 相对 `docs/` |
| `docs/CHANGELOG.md` | 阶段变更记录 | 每次阶段更新追加，不覆盖旧记录 |
| `AGENTS.md`、`docs/AI_DEV_RULES.md`、`README.md`、`docs/README.md` | 规则与说明 | 随 v2 更新，保留版权说明与旧链接 |

---

## A. 原书题目区：只读检索（红线不变）

### A.1 必须保留的功能

| 编号 | 功能 | 验收点 |
|---|---|---|
| A1 | 关键词搜索 | 题干、原书/内部题号、知识点编号与名称；多关键词“同时包含”；保留选项/题型/小节/页码/图引用/资源名/备注索引与 NFKC 小写归一化 |
| A2 | 筛选 | 章节、题型、知识点标签、是否有图、是否有原书答案位置；全部/收藏/已掌握范围、筛选计数、移除单项、清空 |
| A3 | 题目卡片 | 题号、ID、例题/习题、题型、章节、小节、印刷页、题干、选项、题图与原图引用、校勘备注、知识点标签、原书答案位置 |
| A4 | 随机抽题 | 从当前筛选结果抽取；只展示题目（题干、选项、题图、备注），**不显示答案、答案位置、AI 解析或自测内容**；可再抽且尽量不连续重复 |
| A5 | 收藏/已掌握 | 只保存原题 ID；沿用 `my-course-skill:modian-question-bank:v1`；跨标签页同步、确认清空、存储不可用提示 |
| A6 | 学习进度 | 全库已掌握比例与数量，按章节/题型统计，点击行回到对应题目；可继续在 v2 仪表盘展示 |
| A7 | 导出 | 当前筛选结果（全部匹配）或全部收藏，JSON/CSV；CSV 带 UTF-8 BOM；只导出题目元数据与原书答案位置 |
| A8 | 分页/排序/打印 | 10/20/50 每页；六种排序；打印当前筛选的全部匹配题，含筛选摘要与免责声明 |
| A9 | 响应式 | 手机、平板、桌面可用；移动端筛选可折叠、卡片不溢出 |
| A10 | 题图/公式 | 按 `assets` 相对路径显示一或多张图，可放大、失败降级；`$...$`/`$$...$$` 可读显示 |
| A11 | 边界提示 | 页面显眼位置和页脚提示“原题区仅检索，不提供答案/解析/步骤”；随机窗口/导出/打印同样提示 |
| A12 | 基础行为 | 相对读取、失败重试、`file://` 下本地选择题库、空状态、Toast、灯箱、各弹窗、原生 dialog 与无障碍不回归 |

### A.2 原题字段（不得改名/删/改类型/改含义）

顶层 `meta` 对象 + `questions` 数组，不得改成顶层数组或另起键替代 `questions`。`meta` 含 `source_book/repo/copyright_note/book_title/authors/publisher/schema_version/compiled_on/page_convention/scope/total_questions/example_count/exercise_count`。

单题字段：

| 字段 | 类型 | 约定 |
|---|---|---|
| `question_id` | string | 唯一 ID，如 `CH01-EX-001` |
| `chapter` | number | 章号（1–11） |
| `section` | string | 小节或“章末” |
| `original_number` | string | 原书题号 |
| `page` | number | 印刷页 |
| `type` | string | 内容题型 |
| `stem` | string | 原题干，可含 `$...$` / `$$...$$`；禁止改写 |
| `options` | string[] | 可为空数组；不得改为对象 |
| `figure_ref` | string \| null | 原书图引用 |
| `assets` | string[] | 相对 docs 的路径，如 `assets/CH03/fig3-5.png`；无前导 `/`、`docs/`、`..` |
| `knowledge_tags` | string[] | 知识卡编号或“待关联” |
| `has_answer_in_book` | boolean | 原书是否有答案位置 |
| `answer_location` | string | 仅位置提示；不得写答案正文 |
| `notes` | string | 校勘/出处备注，可为空 |

原题区禁止：修改题干、增删题、改 ID/标签含义、在 `questions.json` 写答案/解析/步骤/提示、把自测数据并入原题 JSON。

---

## B. AI 自拟自测区：规则与例外

### B.1 允许内容

- 自测题可含：`id/chapter/section/knowledge_card_id/type/stem/options/answer/explanation/difficulty/tags`。
- 答案用于自动判分；解析简短，仅用于自测错题回顾。**不得放入原题库显示区。**
- 自测题、公式、电路卡、闪卡、术语、学习路径等页面及打印/导出必须显著标注：“AI 自拟自测题/辅助学习内容，非原书习题、非原书答案”。

### B.2 自测题字段规范

```json
{
  "id": "Q-CH01-0001",
  "chapter": 1,
  "section": "1.2",
  "knowledge_card_id": "KC-01-02",
  "type": "single",
  "stem": "题干",
  "options": [{"key": "A", "text": "..."}, {"key": "B", "text": "..."}],
  "answer": "A",
  "explanation": "简短解析，仅自测区使用",
  "difficulty": "基础",
  "tags": ["PN结", "单向导电"]
}
```

- `type`: `single | multiple | fill | judge`。
- `options`: `[{key,text}]`；`fill` 可为 `[]`。
- `answer`: single/judge 为单个 key 字符串；multiple 为有序/去重的 key 数组（至少两项）；fill 为字符串数组，**首项是标准答案，其余是等价可接受答案**。
- `difficulty`: `基础 | 中等 | 综合`。
- `tags`: 非空字符串数组；`knowledge_card_id` 必须为真实知识卡且章号一致；`section` 保留教材小节。
- 分布：每章 40–80 题，总量约 600；选择类（single/multiple/judge 合计）约 60%，填空约 40%。题目紧扣课程知识卡与教材实际章节目录，不超纲；不得大段照搬原书题目。
- 生成校验：ID 全局唯一、字段齐全、答案 key/答案文本合法、无重复题干（归一化后）、章节分布合理、总数接近 600、每题答案与解析自洽。

### B.3 按需加载与文件

- `docs/data/quiz/CH01.json` … `CH11.json`：每章自包含数组（推荐）或带 `meta+questions` 对象；索引记录实际字段；**具体格式在 `quiz_index.json` 与进度文件中固定说明，后续章节必须一致**。
- 首屏不加载全部 600 题；仅加载索引；进入自测或章节练习时按章懒加载并有加载/骨架提示。
- `docs/data/quiz_index.json`：`schema_version`, `disclaimer`, `total`, `by_chapter`, `files`, `progress_file`, `generated_at`, `validated` 等。
- `docs/data/quiz/_progress.json`：`status`（in_progress/complete）、`completed_chapters`、`counts`、`batch`、`updated_at`、`pending`、`notes`。每完成 1–2 章更新并提交；续做先读该文件和已有章节。

### B.4 辅助内容边界

- 公式、电路卡、闪卡、术语、学习路径只能引用真实知识卡/章节；不得编造原书没有的章节或“原书答案”。
- 公式计算器只做通用辅助计算，必须标注“仅辅助计算，不针对原书习题给出答案”；不得以原题输入自动求解。
- 闪卡自评只存 `localStorage`，不冒充原书结论；易混对比覆盖 BJT/FET、共射/共集/共基、电压/电流反馈、串联/并联反馈。
- 学习路径先修关系基于课程知识（如二极管 → BJT → 基本放大 → 差分/运放 → 反馈 → 功放/电源），仅提到已有知识卡。

---

## C. 路径、部署与本地存储

1. 所有运行时资源使用相对路径（`./...`），禁止 `/` 开头或硬编码 `/my-course-skill/`；GitHub Pages 子路径可用。
2. 入口保持 `docs/index.html`；Pages `main` + `/docs` 不改。
3. 原题从 `./data/questions.json` 读取；题图按 `assets` 相对 `docs/` 加载；知识卡/自测/辅助数据从 `./data/` 下相对路径按需 fetch。
4. 不改根 `data/` 题目与索引；如改会涉及一致性问题，但本次 v2 不允许改原题。
5. 外部普通超链接可以保留（GitHub/版权），运行所需 CSS/JS/数据/图片不依赖 CDN 或外站。
6. 本地存储键：
   - 原题：`my-course-skill:modian-question-bank:v1`（保留）；
   - 自测/错题：`my-course-skill:modian-quiz:v1`；
   - 闪卡：`my-course-skill:modian-flashcards:v1`；
   - 偏好/主题/最近学习：`my-course-skill:modian-prefs:v1`；
   - 备份只收集此前缀的键；导入前校验并二次确认；清空数据二次确认；不上传。
7. `file://` 直接打开时，由于浏览器阻止 fetch，显示数据载入说明或本地选择 JSON 的降级；本地 HTTP 服务器/GitHub Pages 为推荐方式。

---

## D. v2 功能验收范围

必须实现（详见用户需求）：

1. 学习仪表盘：原题总数、已掌握/收藏、自测总题数、已做自测数、正确率、错题数、各章进度；快捷入口随机自测、错题本、思维导图、公式速查、闪卡、继续上次学习。
2. 全书知识点与交互思维导图：`knowledge_cards.json`、`mindmap.json`（章→节→核心知识点，含 `card_id`）；折叠/展开、缩放/平移、搜索、节点点击详情（核心、触发、步骤、边界、关联原题/自测题）；知识卡列表按章筛选+搜索。
3. 原题题库全部原有功能。
4. 约 600 道 AI 自拟客观自测，按章 40–80、选择约 60%/填空约 40%，按章存储与索引/进度。
5. 随机自测与判分：章节/知识点/题型/题量/顺序或随机/只练错题；单选/多选/填空作答；上一题/下一题/题号导航/交卷；总分、正确率、逐题对错、正确答案与简短解析；即时或交卷模式；错题入错题本；同一轮随机不重复。
6. 错题本：按章节/知识点统计，移除已掌握、重练、导出 JSON/CSV，根据正确率推荐薄弱章节/知识点；本地存储可清空/备份。
7. 全局搜索：知识点、原题、自测题、公式、术语；主题深/浅切换；移动端适配；显著边界提示。
8. 公式速查+交互计算器：`formulas.json` 字段齐全，覆盖 Q 点、rbe、增益、输入/输出电阻、反馈系数、功放效率、整流滤波稳压等；仅通用计算并标注边界。
9. 电路速查卡：`circuits.json` 覆盖共射/共集/共基、差分、运放、负反馈四组态、功放、振荡器、直流电源等，含分析步骤、场景、常见错误、关联 ID。
10. 闪卡与易混对比：`flashcards.json`，3D 翻转、记得/模糊/忘记、按章筛选、间隔复习队列。
11. 备份恢复：导出/导入全部相关 localStorage 数据；清空二次确认。
12. 打印/导出试卷：自测“题目卷”和“答案卷”分开打印；错题本打印/导出；打印样式干净。
13. 术语中英对照与符号单位速查：`glossary.json` 搜索、按章/字母筛选。
14. 学习路径/先修关系：`learning_path.json`，点击看前置/后续/关联题目。
15. 快捷键与全局搜索增强：自测空格下一题、数字键选答案、F 收藏/标记（输入框内不触发）；全局搜索跳模块。
16. 交互动效与灵动界面：按 §E 实现，克制、可访问、性能优先。

明确不做（不得新增）：失真/波形交互演示；章节模拟考/限时自测；每日一练与打卡热力图；个人笔记与错题备注；PWA 离线使用；分享自测卷链接。

---

## E. 动效规范

- 只用原生 CSS/SVG/Canvas/Web Animations API；不引入重型动画库/外链。
- 常规 150–350ms；弹窗/闪卡可稍长（约 400–550ms）；缓动统一（如 `cubic-bezier(.2,.8,.2,1)`）。
- 优先 `transform`/`opacity`，必要时 `will-change` 受限使用；不触发大范围重排；动画不得阻塞检索、答题、移动端滚动与点击。
- 模块切换：内容淡入+轻微上滑；导航激活指示平滑。
- 弹窗/抽屉：缩放+淡入；遮罩渐显；关闭轻量退出。结果/错题列表错落渐显。
- 仪表盘：数字滚动（用 rAF，一次完成）、进度条/环平滑填充、卡片 stagger。
- 题目切换：滑动或淡入；交卷后逐题错落展示对错；选择高亮、答对轻弹绿光/对勾、答错柔和抖动+红色提示；填空柔和状态反馈。
- 收藏/已掌握/错题图标微弹跳/填充；思维导图节点展开收起/缩放平移顺滑、点击高亮；闪卡 3D 翻转、自评按钮反馈；骨架屏/加载动画。
- 主题切换颜色/背景平滑，不闪屏；打印模式禁用动画、隐藏导航与控制。
- 必须 `@media (prefers-reduced-motion: reduce)` 减弱/关闭动画，保留状态可见性；键盘焦点与对比度可读。

---

## F. 修改流程

1. 读取规则与现状：`AGENTS.md`、`docs/AI_DEV_RULES.md`、`docs/index.html`、`docs/styles.css`、`docs/app.js`、`docs/v2.css`、`docs/v2.js`（存在时）、`docs/data/questions.json` 结构、`docs/data/quiz/_progress.json`。
2. 输出简短计划与范围；说明不改题/不改部署。
3. 分阶段小提交：①规则文档；②知识数据；③v2 导航/外壳与统一样式；④第 1 章样例题+自测/判分/错题本接入；⑤逐章自测题（每 1–2 章提交，更新进度）；⑥其余模块/动效联调；⑦文档与最终校验。
4. 生成验证脚本（可放 `scripts/` 或临时本地），不得把凭据写入仓库。每次提交前跑 JSON/ID/字段/重复/答案/链接/相对路径检查与 JS 语法检查。
5. 更新 `docs/CHANGELOG.md`（每次阶段）；保留旧记录。
6. 交付：文件清单、各章自测数统计、总数、commit 哈希/链接、测试步骤、回滚方法、未验证项。

建议提交前缀：`docs:`、`feat:`、`data:`、`style:`、`fix:`、`chore:`。回滚用 `git revert <hash>`（多阶段可从后往前 revert 或 revert 到合并点）。

---

## G. 验收清单

### G.1 规则与安全

- [ ] 已读取规则和现状；只改任务授权文件；保留版权说明。
- [ ] `docs/data/questions.json` 未改动（比对 blob/哈希）；无新增/删除/改写原题。
- [ ] 原题区无答案/解析/步骤/提示/AI 自测答案；随机抽题不显示答案位置；原书只有位置。
- [ ] 自测区有 AI 自拟免责声明；未把原书答案冒充自测；未照搬整题。
- [ ] 无 Token/密钥/Cookie/隐私；无 PDF/整书扫描件。

### G.2 数据与路径

- [ ] 所有数据 JSON 可解析；自测 ID 唯一、字段完整、答案合法、无重复题干；各章 40–80、总数约 600、选择/填空约 6:4。
- [ ] `quiz_index.json`、`_progress.json` 与章节文件一致；按章按需加载，首屏不拉全量自测。
- [ ] 全部资源相对路径，无 `/` 开头运行资源、无硬编码 `/my-course-skill/`；Pages 子路径可用。
- [ ] 知识卡与导图引用真实 `card_id`；公式/电路/术语/路径不编造章节。

### G.3 功能与动效

- [ ] 原题库 A1–A12 回归通过：搜索、筛选、随机、收藏/已掌握、进度、导出、分页、排序、打印、看图、移动端。
- [ ] 仪表盘所有指标与快捷入口；v2 模块可导航；全局搜索可跳转。
- [ ] 自测设置/抽题/作答/判分/解析/即时与交卷模式/错题本/重练/导出；快捷键不干扰输入框。
- [ ] 思维导图折叠/缩放/平移/搜索/知识卡详情；知识卡列表筛选。
- [ ] 公式计算器只给通用辅助结果并标注不针对原书习题；电路卡、闪卡、术语、学习路径可用。
- [ ] 备份导出/导入/清空二次确认；自测题目卷/答案卷分开打印；打印隐藏导航。
- [ ] 动效流畅且 `prefers-reduced-motion` 生效；打印禁用动画；未引入重型库；未实现不做功能。
- [ ] `README.md`、`docs/README.md`、`docs/CHANGELOG.md` 已更新；CHANGELOG 记录每阶段。

### G.4 交付

- [ ] 真实 commit 哈希/链接；测试步骤/结果；回滚说明；未验证项如实报告。
