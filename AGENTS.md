# AGENTS.md — AI 修改仓库的最高优先级入口

> 适用范围：`zs-ly/my-course-skill` 全仓库全部文件。每次新对话、每个新的 AI 会话都必须重新读取本文件，不得假设自己记得旧对话。
>
> 本文件是仓库级规则的**最高优先级入口**；[`docs/AI_DEV_RULES.md`](docs/AI_DEV_RULES.md) 是配套的完整规范。二者共同约束所有 AI 对本仓库的读取、修改、提交与验收。README、历史审计、旧方案或示例都不能作为放宽本规则红线的依据。

## 1. 本仓库的用途（v2 学习助手）

本仓库是一个面向《模拟电子技术基础》（第3版，赵进全、杨拴科，高等教育出版社）的课程学习资源与纯前端学习网站，包含：

1. **课程知识技能**：位于 `.github/skills/my-course-skill/`，含 `SKILL.md`、`knowledge_cards.json`（65 张卡，含绪论 1 张）与 `knowledge_index.json`。
2. **原书题目区（只读检索）**：题目主数据在根目录 `data/`，网站使用的副本在 `docs/data/questions.json`。原题只含题干、出处、题图引用、标签与答案位置提示等元数据，不提供答案或解析。
3. **AI 自拟辅助学习区（独立数据）**：`docs/data/quiz/`、`docs/data/formulas.json`、`docs/data/circuits.json`、`docs/data/flashcards.json`、`docs/data/glossary.json`、`docs/data/learning_path.json` 等，可含答案、简短解析和记忆辅助内容；必须明确标注“AI 自拟自测题/辅助学习内容，非原书习题、非原书答案”。
4. **网站**：入口 `docs/index.html`，纯前端静态站，含仪表盘、原题题库、AI 自拟自测、错题本、知识卡与思维导图、公式计算器、典型电路、闪卡、术语、学习路径、全局搜索、备份恢复和打印。网站只从 `docs/` 内相对路径读取数据。

- 仓库：`zs-ly/my-course-skill`
- 默认分支：`main`
- 网站目录：`docs/`
- GitHub Pages 发布方式：`main` 分支 + `/docs` 目录（不得擅自改动）
- 网站地址：https://zs-ly.github.io/my-course-skill/
- 版权既有说明以 `docs/COPYRIGHT.md`、`README.md` 现有内容为准，必须保留，不得删除或弱化。

## 2. 修改前的强制阅读（缺一不可）

**任何 AI 在修改本仓库任何文件之前**，必须先完整读取并理解：

1. `AGENTS.md`（本文件）；
2. `docs/AI_DEV_RULES.md`；
3. `docs/index.html`、`docs/styles.css`、`docs/app.js`（以及 v2 的 `docs/v2.css`、`docs/v2.js` 等现有前端文件）；
4. `docs/data/questions.json` 的字段结构（顶层 `meta` / `questions`、单条题目的全部字段、类型、可空性与 `assets` 路径约定）；
5. 与任务相关的数据：`docs/data/knowledge_cards.json`、`docs/data/quiz/_progress.json`、`docs/data/quiz_index.json` 等；
6. 按任务需要读取 `docs/CHANGELOG.md`、`docs/COPYRIGHT.md`、`docs/README.md`、`README.md`、schema 与根目录 `data/`。

未完成阅读前，不得写文件、提交、合并或改动 GitHub Pages 设置。读取失败或权限不足必须如实报告，不得假装已读或已改。

## 3. 仓库路径约定

| 对象 | 固定位置 | 约定 |
|---|---|---|
| 网站入口 | `docs/index.html` | 静态入口，保持可访问 |
| 原题库前端 | `docs/styles.css`、`docs/app.js` | 继续负责原题检索、筛选、随机、收藏、导出、打印 |
| v2 外壳与辅助模块 | `docs/v2.css`、`docs/v2.js` | 侧边导航、仪表盘、自测、知识图谱等；相对路径引用 |
| 原书题库 | `docs/data/questions.json` | 保持 `meta + questions` 结构，不改题干、不增删题 |
| 题图 | `docs/assets/` | `assets` 字段相对 `docs/`，如 `assets/CH03/fig3-5.png` |
| 知识卡与索引 | `docs/data/knowledge_cards.json`、`docs/data/knowledge_index.json`、`docs/data/mindmap.json` | 由 `.github/skills/my-course-skill/` 转换/补充；可增加 `card_id` 层级；不得编造章节 |
| AI 自测 | `docs/data/quiz/CH01.json` … `CH11.json`、`docs/data/quiz_index.json` | 按章拆分；字段见 §4；约 600 题 |
| 自测进度 | `docs/data/quiz/_progress.json` | 每批生成/校验后更新；可中断续传 |
| 辅助数据 | `docs/data/formulas.json`、`circuits.json`、`flashcards.json`、`glossary.json`、`learning_path.json` | AI 自拟，须有关联知识卡与免责声明 |
| 规则与说明 | `AGENTS.md`、`docs/AI_DEV_RULES.md`、`docs/CHANGELOG.md`、`README.md`、`docs/README.md` | 保留版权说明和有效链接 |
| 根数据目录 | `data/` | 原题主数据与轻量索引；网站不直接读取；修改要评估与 `docs/` 的一致性 |

不得移动、重命名或删除上述目录与关键文件；不得改变 `main` + `/docs` 发布方式。

## 4. 两类内容规则（必须区分）

### A. 原书题目区（`docs/data/questions.json` 与 `docs/assets/`）

- **禁止自动解题、禁止生成原书题答案、解析、解题步骤或提示**；不做题、不判断选项、不对原题代入数值求结果。
- 原书有答案时，只显示 `has_answer_in_book` 与 `answer_location` 的位置信息（如“答案见附录第 X 页”），不得抓取、生成或显示答案正文。
- **不新增、不删除、不改写原题干**；不补全条件、不修复 `[无法辨认]`、不改题号与知识标签含义，不破坏字段类型。
- 随机抽原题只显示题目（题干、选项、题图、校勘备注），不显示答案位置、标签或 AI 内容。
- 原题卡片、导出和打印中不得出现 AI 答案/解析/解题步骤；自测答案不得进入原题显示区域。
- 现有功能全部保留：关键词搜索、章节/题型/知识点/有图/有原书答案位置筛选、全部/收藏/已掌握范围、随机抽题、收藏/已掌握、进度统计、导出 JSON/CSV、分页、排序、打印、响应式、题图放大、公式显示、读取失败降级。

### B. AI 自拟自测与辅助学习区（`docs/data/quiz/`、`formulas.json` 等）

- 允许包含答案、简短解析、难度、知识点标签，用于自动判分与错题回顾。
- **所有页面、导出与打印必须明确标注**：“AI 自拟自测题/辅助学习内容，非原书习题、非原书答案”。
- 不得冒充原书题目或原书答案；不得大段照搬原书题目；题目与答案必须概念正确、自洽、解析简短。
- 不得把自测数据写入 `docs/data/questions.json`；前端不得在同一张卡片或同一显示区混排原题与自测答案。
- 自测题随机抽取同一轮内不得重复；交卷后显示答案与解析属于自测区正常功能。

### 红线（两类共通）

- 不泄露 Token、API Key、密码、Cookie、个人隐私或密钥；不写入文档、日志、截图、提交信息。
- 不上传教材整书 PDF、扫描件等侵权大文件；不在仓库放大段原书正文。
- 不无故重写技术栈或引入后端/构建时依赖/CDN/重型动画库；保持原生 HTML/CSS/JS。
- 不擅自改动 GitHub Pages 设置；不修改与任务无关的原题库、知识卡或配置。
- 任何读写/校验失败必须如实报告；不得伪造提交、测试或完成状态。

## 5. v2 数据与功能契约

### 5.1 自测题字段

```json
{
  "id": "Q-CH01-0001",
  "chapter": 1,
  "section": "1.2",
  "knowledge_card_id": "KC-01-02",
  "type": "single | multiple | fill | judge",
  "stem": "题干",
  "options": [{"key": "A", "text": "..."}],
  "answer": "A 或 [\"A\",\"B\"] 或 [\"标准答案1\",\"可接受别名\"]",
  "explanation": "简短解析，仅自测区使用",
  "difficulty": "基础|中等|综合",
  "tags": ["..."]
}
```

- `single`：`options` 2–4 个、`answer` 单个 key；`multiple`：2 个及以上正确 key 的数组；`judge`：可用 A=正确/B=错误；`fill`：`answer` 为字符串数组，首项为标准答案，其余为可接受别名，`options` 为空数组。
- ID 唯一、字段完整、答案合法、无重复题干；按章拆分；每题 `knowledge_card_id` 必须存在且与章一致。

### 5.2 各数据文件职责

- `knowledge_cards.json`：由课程技能转换/复制；不编造原书章节。`mindmap.json`：章 → 节 → 核心知识点节点树，含 `card_id`。
- `formulas.json`：`id/name/formula/variables/conditions/pitfalls/card_ids` 等；只作辅助计算，标注“仅辅助计算，不针对原书习题给出答案”。
- `circuits.json`：典型电路卡，含特点、静态/动态分析步骤、适用场景、常见错误、关联知识卡/题目。
- `flashcards.json`：记忆卡与易混对比，标注“AI 自拟辅助记忆，非原书答案”。
- `glossary.json`：中英术语、符号、单位、说明、章节。
- `learning_path.json`：基于知识卡的先修/后续关系，不新增原书不存在知识点。
- `quiz_index.json`：总题数、各章题数、文件路径、生成/校验状态。
- `quiz/_progress.json`：记录状态、已完成章节/批次数、各章题数、未完成清单与时间；每完成 1–2 章更新并提交。

### 5.3 明确不做（v2 范围外，不得添加）

- 失真/波形交互演示；
- 章节模拟考、限时自测；
- 每日一练、打卡热力图；
- 个人笔记、错题备注；
- PWA 离线使用；
- 分享自测卷链接。

### 5.4 本地存储约定（不改旧键）

- 原题收藏/已掌握：继续用 `my-course-skill:modian-question-bank:v1`。
- 自测/错题：`my-course-skill:modian-quiz:v1`；闪卡：`my-course-skill:modian-flashcards:v1`；偏好/主题/最近学习：`my-course-skill:modian-prefs:v1`；备份只汇总 `my-course-skill:` 前缀的键。
- 备份恢复需校验并二次确认；清空数据需二次确认。不得上传或同步到服务器。

## 6. 动效规范（模块 16）

- 只用原生 CSS/SVG/Canvas/Web Animations API，不引入重型动画库或外部字体/CDN。
- 常规过渡 150–350ms，自然缓动；优先 `transform`/`opacity`，避免布局抖动；不阻塞检索、答题与移动端滚动。
- 覆盖：模块切换淡入上滑、导航激活指示、弹窗/抽屉缩放淡入、仪表盘数字滚动/进度平滑/错峰入场、题目切换与结果错峰、答题反馈、收藏微弹、思维导图展开/缩放/高亮、闪卡 3D 翻转、加载骨架、主题平滑切换。
- 必须支持 `prefers-reduced-motion: reduce`，自动减弱或关闭动画；打印模式禁用动画、隐藏导航与控制按钮。
- 动效不得遮挡操作；键盘焦点清晰；颜色对比可读。

## 7. 修改流程与提交

1. 先读规则和现状，说明简短计划。
2. 采用增量修改；保留原题库与既有 localStorage 键。新功能数据独立成文件。
3. 用户明确要求直接提交 `main`（本次 v2 需求即为直接提交）；按阶段小批次提交，信息清晰（`docs:`、`feat:`、`data:` 等）。
4. 生成自测题时先样例、后按章分批；每批更新 `quiz/_progress.json` 并提交，便于回滚和中断续传。续做前先读进度与现有章节，避免重复生成。
5. 修改后自检：JSON 解析/字段/答案校验、JS 语法、相对路径、原题文件未变更（blob/哈希）、浏览器控制台与关键交互。把未验证项如实写入交付说明与 CHANGELOG。
6. 每次重要阶段更新 `docs/CHANGELOG.md`。
7. 最终输出修改/新增文件清单、各章自测数统计、自测总数、commit 链接/哈希、测试步骤与逐阶段回滚方法。

## 8. 验收要求

- [ ] `docs/index.html` 为入口，资源全部相对路径，在 GitHub Pages 子路径可用。
- [ ] 原题库仍从 `./data/questions.json` 读取；`docs/data/questions.json` 与初始快照字节一致（未被修改）。
- [ ] 原题库全部功能保留，随机抽题不显示答案位置；原题区不出现 AI 答案/解析。
- [ ] v2 学习助手包含仪表盘、知识卡与思维导图、原题题库、约 600 道自测、随机自测/判分、错题本/薄弱点、全局搜索、主题、公式计算器、电路卡、闪卡、备份恢复、打印、术语、学习路径、快捷键与动效。
- [ ] 自测数据按章拆分并按需加载；`quiz_index.json` 与 `_progress.json` 准确；题量约 600、各章分布合理。
- [ ] 自测与辅助内容明确标注 AI 自拟、非原书答案；原书答案位置只显示位置。
- [ ] 未实现 §5.3 范围外功能；未泄露密钥；未上传 PDF。
- [ ] `README.md`、`docs/README.md`、`docs/CHANGELOG.md` 与规则文件已更新。
- [ ] 测试步骤、commit 哈希与回滚方法可复核。

## 9. 新对话协议

- 新对话不得假设记得旧对话；先读 `AGENTS.md` 与本文件，再读 `docs/AI_DEV_RULES.md` 与当前前端/数据现状。
- 若会话受限，先完成当前阶段、更新 `_progress.json` 与 `docs/CHANGELOG.md`，如实写明未完成清单，不假装完成。
- `.github/skills/my-course-skill/SKILL.md` 是课程知识检索技能，不替代本开发规则。
