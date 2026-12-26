# my-course-skill · 模拟电子技术基础学习助手

## AI 开发规则入口

> **任何 AI 在修改本仓库前，必须先完整读取 [`AGENTS.md`](AGENTS.md) 和 [`docs/AI_DEV_RULES.md`](docs/AI_DEV_RULES.md)，并严格遵守；未读规则不得修改仓库。**

- [`AGENTS.md`](AGENTS.md)：v2 最高优先级规则入口，说明原题区与 AI 自拟自测区的边界、v2 数据与动效规范、提交与回滚流程。
- [`docs/AI_DEV_RULES.md`](docs/AI_DEV_RULES.md)：完整开发规范，含两类内容规则、字段约定、相对路径、功能验收与动效规范。
- [`docs/AI_START_PROMPT.md`](docs/AI_START_PROMPT.md)：新对话启动模板。
- [`docs/CHANGELOG.md`](docs/CHANGELOG.md)：分阶段变更记录（含 commit 哈希）。

面向《模拟电子技术基础》（第3版，赵进全、杨拴科，高等教育出版社）的纯前端学习网站。网站保留 **284 道原书题目只读检索**，并新增 **65 张知识卡、600 道 AI 自拟自测题、错题本、思维导图、公式计算器、典型电路卡、闪卡、术语与学习路径**。

| 项目 | 信息 |
|---|---|
| 仓库地址 | https://github.com/zs-ly/my-course-skill |
| 默认分支 / 发布方式 | `main` / GitHub Pages `main` + `/docs`（不要改动设置） |
| 网站地址 | https://zs-ly.github.io/my-course-skill/ |
| 网站入口 | [`docs/index.html`](docs/index.html) |
| 教材 | 《模拟电子技术基础》（第3版），赵进全 / 杨拴科，高等教育出版社 |
| 数据快照 | 2026-12-26 v2：284 道原题（例题 48、章末习题 236）；65 张知识卡（含绪论 1 张）；600 道 AI 自拟自测题；38 条公式（36 个计算器）；19 张电路卡；40 张闪卡（含 10 张对比卡）；60 条术语 |

> **使用边界**：本仓库仅用于个人学习，原书内容版权归原作者 / 出版方所有；不是出版社授权版本，不鼓励公开分发原题全文。详见 [docs/COPYRIGHT.md](docs/COPYRIGHT.md)。

## 两类内容必须先分清

| 区域 | 位置 | 可以做什么 | 绝不可以做什么 |
|---|---|---|---|
| **A. 原书题目区（只读检索）** | `docs/data/questions.json`、`docs/assets/` | 关键词搜索；章节/题型/知识点/有图/答案位置筛选；收藏/已掌握；进度统计；随机抽题；JSON/CSV 导出；分页排序；打印；题图放大；原书答案**位置**提示 | 不自动解题；不生成或显示原书题答案、解析、步骤、提示；不改题干、不增删题、不破坏 schema；随机抽题不显示答案位置；不把自测答案混入原题区域 |
| **B. AI 自拟自测/辅助学习区** | `docs/data/quiz/`、`formulas.json`、`circuits.json`、`flashcards.json`、`glossary.json`、`learning_path.json`、`knowledge_cards.json`、`mindmap.json` | 自测题可含答案、简短解析、难度、标签，用于自动判分和错题回顾；公式可作通用辅助计算；电路/闪卡/术语/路径可作记忆参考 | 不得冒充原书习题或原书答案；不得大段照搬原书题目；自测数据不写入 `questions.json`；所有相关页面/打印/导出必须标注 **“AI 自拟自测题/辅助学习内容，非原书习题、非原书答案”** |

`docs/data/questions.json` 在 v2 中**保持原始快照，未改动一字节**（SHA-256：`C74EC3B0391C878B2F415D3885693DF4CBB4A7B4DAA3B86D8BB3E5A316574AA2`）。

## 网站功能（v2）

- **学习仪表盘**：原题总数 / 已掌握 / 收藏、自测总数 / 已做 / 正确率 / 错题数、各章原题掌握与自测已做进度、快捷入口（随机自测、错题本、思维导图、公式速查、闪卡、继续上次学习）、薄弱点推荐。
- **原书题目题库**：完整保留原有搜索、筛选、全部/收藏/已掌握范围、随机抽题（只显示题目）、收藏/已掌握、进度统计、导出 JSON/CSV、分页、排序、打印、题图放大、公式排版与响应式；原题区不显示 AI 答案或解析。
- **AI 自拟随机自测**：章节 / 知识点 / 题型 / 题量 / 随机或顺序 / 只练错题；单选、多选、填空、判断自动判分；交卷模式或即时反馈；上一题/下一题/题号导航/交卷；总分、正确率、逐题对错、正确答案与简短解析；本轮随机不重复；题目卷 / 答案卷分开打印。
- **错题本与薄弱点**：答错自动加入；按章节/知识点统计；正确率推荐；移除已掌握错题、重练单题/当前错题、打印、导出 JSON/CSV、清空。
- **知识点与交互思维导图**：65 张知识卡按章筛选/搜索；导图按章 → 节 → 知识点，可折叠/展开、缩放、拖动平移、搜索自动展开、点击节点查看知识卡详情（核心、触发场景、步骤、边界、关联原题/自测题）。
- **公式速查 + 交互计算器**：38 条公式覆盖 Q 点、r_be、增益、输入/输出电阻、负反馈、频带/GBW、运放运算、滤波、振荡、功放效率与整流滤波稳压；36 条带计算器，明确标注通用辅助计算、不针对原书习题。
- **典型电路速查卡**：19 张，覆盖共射/共集/共基、差分放大、集成运放、四种负反馈组态、功放、振荡器、直流电源等；含特点、静态/动态分析步骤、适用场景、常见错误、关联知识卡/原题/自测。
- **记忆闪卡与易混对比**：40 张（含 10 张对比卡：BJT/FET、三组态、电压/电流反馈、串联/并联反馈、四种负反馈组态、功放类、稳压类型等）；3D 翻转，自评记得/模糊/忘记，按章筛选，加入间隔复习队列（约 10 分钟 / 1 天 / 1·3·7·15·30·60·120·240 天）。
- **术语中英对照**：60 条，含英文、中文、符号、单位、说明与章节；搜索 + 章节 + 首字母筛选。
- **学习路径 / 先修关系**：65 个知识卡节点、70 条先修/衔接边，点击查看前置/后续知识与关联题目；不编造教材外章节。
- **全局搜索 / 快捷键**：顶层搜索框或 `Ctrl+K` 覆盖知识点、原题、自测题、公式、术语并跳转；自测中 `1–4` 选项、空格下一题、`F` 标记本题（输入框内不触发）。
- **主题、备份与恢复**：深浅主题切换；一键导出全部 `my-course-skill:*` 学习记录为 JSON；导入校验 + 再次确认恢复；清空前二次确认。
- **动效与可访问性**：纯 CSS / 原生 JS；模块淡入上滑、弹窗缩放淡入/退出、仪表盘数字滚动与进度填充、题目滑动切换、答对/答错柔和反馈、闪卡 3D 翻转、骨架加载、主题平滑；尊重 `prefers-reduced-motion`；打印隐藏导航并禁用动画。

### 本地存储（只在本机浏览器，不上传）

| 键 | 内容 |
|---|---|
| `my-course-skill:modian-question-bank:v1` | 原题收藏、已掌握（沿用旧键，升级不丢失） |
| `my-course-skill:modian-quiz:v1` | 自测统计、逐题记录、错题本、标记题、最近自测历史 |
| `my-course-skill:modian-flashcards:v1` | 闪卡间隔复习记录 |
| `my-course-skill:modian-prefs:v1` | 主题、最近一次非仪表盘学习页、时间 |

“备份恢复与说明”页只汇总 `my-course-skill:` 前缀的这四个键；导入前校验，导入后刷新页面。

## 仓库里有什么

```text
my-course-skill/
├─ AGENTS.md                              # 最高优先级 AI 规则（v2）
├─ .github/skills/my-course-skill/         # 课程技能源：SKILL.md、65 张知识卡、知识索引
├─ data/                                   # 原题主数据与索引（网站不直接读取）
├─ docs/
│  ├─ index.html                           # 学习助手入口（v2 导航/模块骨架）
│  ├─ styles.css / app.js                  # 原题题库前端：检索、筛选、随机、收藏、导出、打印
│  ├─ v2.css / v2.js                       # 学习助手壳、仪表盘、自测、知识/工具模块、动效
│  ├─ data/
│  │  ├─ questions.json                    # 原题库（只读；与原快照一致）
│  │  ├─ knowledge_cards.json              # 65 张知识卡（技能源副本）
│  │  ├─ knowledge_index.json              # 章节 / 主题 / 错章关联 / 复习路径
│  │  ├─ mindmap.json                      # 章 → 节 → 核心知识点（65 节点）
│  │  ├─ learning_path.json                # 65 节点、70 条先修/衔接边
│  │  ├─ formulas.json / circuits.json     # 公式 38 / 电路卡 19
│  │  ├─ flashcards.json / glossary.json   # 闪卡 40 / 术语 60
│  │  ├─ quiz_index.json                   # 自测总索引：总题数、章节分布、逐卡 ID/题型
│  │  └─ quiz/
│  │     ├─ _progress.json                 # 生成进度（完成章节、批次数、各项计数）
│  │     └─ CH01.json … CH11.json          # 600 道 AI 自拟自测题，按章拆分
│  ├─ assets/                              # 原题题图（与 assets 字段一致的相对路径）
│  ├─ AI_DEV_RULES.md / AI_START_PROMPT.md / CHANGELOG.md / README.md / COPYRIGHT.md
├─ scripts/
│  ├─ validate-v2.mjs                      # v2 数据/路径/自测校验（只读）
│  └─ sync-quiz-data.mjs                   # 重算 quiz_index、_progress、circuits 关联自测
└─ README.md
```

- 原始教材 PDF 只作本地核对，**不纳入仓库**（`.gitignore` 已排除 `*.pdf`）；不要把 PDF 上传。
- GitHub Pages 只发布 `docs/`。网站运行时不会调用 GitHub API、后端、外站 CDN、外部字体或远程动画库。
- 所有运行时资源均使用相对路径：`./styles.css`、`./v2.css`、`./app.js`、`./v2.js`、`./data/...`、`./assets/...`；禁止 `/` 开头根路径或硬编码 `/my-course-skill/`。

## 本地打开

在仓库根目录启动静态服务器（需要 Python 3）：

```powershell
python -m http.server 8000
```

打开 <http://localhost:8000/docs/>。也可以进入 `docs/` 后运行 `python -m http.server 8000` 并打开 <http://localhost:8000/>。

> **直接双击 `docs/index.html`**：浏览器会阻止 `file://` 自动 `fetch`，页面会显示“请载入本地题库文件”，选择 `docs/data/questions.json` 后可继续原题检索；知识卡、自测、公式等 v2 模块需要通过本地 HTTP 服务器或 GitHub Pages 访问。

## 自测题数据与校验

自测题结构见 [`docs/AI_DEV_RULES.md`](docs/AI_DEV_RULES.md)：

- `docs/data/quiz/CHxx.json` 为每章对象：`{schema_version, chapter, title, disclaimer, count, questions[]}`；
- 单题字段：`id, chapter, section, knowledge_card_id, type, single|multiple|fill|judge, stem, options, answer, explanation, difficulty, tags`；
- 题目 ID 形如 `Q-CH01-0001`；填空答案首项为标准答案，后续为等价别名；
- 章节分布：第1–2章各72，第3–4章各50，第5章46，第6–10章各50，第11章60，共 **600** 题；
- 题型总量：选择类（单选+多选+判断）348 题（58%）、填空 252 题（42%）；每章至少 40 题、选择类约 56–59%；
- `quiz_index.json` 记录 `total=600`、`by_chapter`、`by_card`（题数/题型/ID）、文件路径与进度文件，`validated=true`；
- `_progress.json` 记录 `completed_chapters`、`pending_chapters`、`counts`、`batches`、`updated_at`、`questions_sha256`（原题指纹）。

改完自测题后运行：

```powershell
node scripts/validate-v2.mjs
```

校验器（只读）会检查：原题 `questions.json` 的 SHA-256 基线；知识卡/导图/路径引用；公式计算器表达式；电路/闪卡/术语字段；自测 ID 唯一、字段齐全、答案合法、无重复题干（NFKC/归一化）及知识卡归属；章节分布；索引与进度一致；电路关联自测引用；入口相对路径与必要文件。测试环境 Node 不在 PATH 时，可使用本机 Node 的绝对路径运行同一脚本。

需要同步索引/进度时（例如人工增补后）：

```powershell
# 把所有章节标记为完成（数据文件必须已齐）
node scripts/sync-quiz-data.mjs --completed "1,2,3,4,5,6,7,8,9,10,11" --validated
# 或只重算现有文件、保留完成章节
node scripts/sync-quiz-data.mjs --validated
```

`sync-quiz-data.mjs` 会按实际章节文件重算 `quiz_index.json` 与 `_progress.json`，并给电路卡回填 `related_quiz_ids`（每卡最多 4 道）；校验通过前不要手工宣称 `validated=true`。

**中断续传**：先读 `docs/data/quiz/_progress.json` 的 `completed_chapters`、`pending_chapters` 与各章现有题号，只补缺失章节；不要把已完成章节重新生成覆盖。每完成 1–2 章就提交并更新进度。本次已一次性生成、经本地校验后按 CH01–02、CH03–04、CH05–06、CH07–08、CH09–10、CH11 六批提交，每个批次的索引/进度均可在该提交查看。

## 部署到 GitHub Pages

1. 确认 `docs/index.html`、`docs/v2.css`、`docs/v2.js`、`docs/data/` 与 `docs/assets/` 均已提交并推送到 `zs-ly/my-course-skill` 的 `main`。
2. Settings → Pages → Source `main`、Folder `/docs`（**保持现有设置，不要改**）→ Save。
3. 访问 <https://zs-ly.github.io/my-course-skill/>。所有资源相对路径，Pages 子路径可用。

## 课程 Skill 与数据口径

`.github/skills/my-course-skill/SKILL.md` 仍用于课程知识检索与题目定位，但不替代开发规则。65 张知识卡（绪论 + 第1–11章）；284 道原题（例题 48、章末习题 236；196 张独立题图、204 次引用）；网站只读取 `docs/` 内副本。

原题校验口径、题目/知识映射审计、schema 与历史报告保留在 [`docs/audit_report.md`](docs/audit_report.md)、[`docs/schema_questions.md`](docs/schema_questions.md)、[`docs/schema_knowledge.md`](docs/schema_knowledge.md) 等旧文档中，供参考；v2 以本 README、`docs/README.md` 与 `docs/CHANGELOG.md` 为准。

## 明确不做（v2 范围外）

- 失真/波形交互演示；
- 章节模拟考 / 限时自测；
- 每日一练 / 打卡热力图；
- 个人笔记 / 错题备注；
- PWA 离线使用；
- 分享自测卷链接。

## 版权与使用边界声明

**本仓库仅用于个人学习检索，原书内容版权归原作者/出版方所有；不提供原书答案，不鼓励公开分发原题全文。**

- 教材：《模拟电子技术基础》（第3版），赵进全、杨拴科，高等教育出版社。知识卡、原题题干、题图等衍生内容著作权归原作者、出版方或其他权利人所有；本仓库不是出版社授权版本。
- 原题区只收录题干与出处元数据，**不提供答案、解析、提示或自动解题**；知识卡、自测题、公式、电路卡、闪卡、术语、学习路径是 AI 辅助学习整理，不是原书逐字内容，也不是原书答案。
- 请仅用于个人学习、检索与复习；除非取得权利人许可，不要公开转载、批量分发、销售或商用。公开仓库或启用 Pages 前请确认授权，或移除原题干/题图等原书内容。
- 权利人如认为某部分内容不宜公开，可通过仓库 Issues 或 GitHub 机制联系仓库所有者。
- 完整声明见 [`docs/COPYRIGHT.md`](docs/COPYRIGHT.md)。

## License 提示

本仓库目前没有 `LICENSE` 文件；是否采用及采用哪一种许可证由仓库作者决定。代码可考虑 MIT；原创的知识卡编排、索引与说明文字可考虑 CC BY-NC 4.0；**原书题干、题图、公式等原书内容不由本仓库授权**，无论选择哪种许可证都不能覆盖原书内容。公开分发前请另行确认权利人许可或移除相关内容。

## 进一步阅读

- [网站使用说明](docs/README.md) · [v2 开发规则](docs/AI_DEV_RULES.md) · [变更日志](docs/CHANGELOG.md) · [版权与使用边界](docs/COPYRIGHT.md)
- [课程 Skill](.github/skills/my-course-skill/SKILL.md)
- [题库字段说明](docs/schema_questions.md) · [知识字段说明](docs/schema_knowledge.md)
- [网站入口](docs/index.html) · [站点地址](https://zs-ly.github.io/my-course-skill/)
