# my-course-skill

## AI 开发规则入口

> **任何 AI 在修改本仓库前，必须先完整读取 [`AGENTS.md`](AGENTS.md) 和 [`docs/AI_DEV_RULES.md`](docs/AI_DEV_RULES.md)，并严格遵守；未读规则不得修改仓库。**

- [`AGENTS.md`](AGENTS.md)：仓库根目录的最高优先级规则入口，说明仓库用途、强制阅读、路径约定、红线禁止、修改流程、验收要求和新对话协议。
- [`docs/AI_DEV_RULES.md`](docs/AI_DEV_RULES.md)：完整开发规则与工作流，包含现有功能保留清单、数据字段约定、相对路径与 GitHub Pages 部署规则、禁止事项、修改流程、验收清单和变更日志模板。
- [`docs/AI_START_PROMPT.md`](docs/AI_START_PROMPT.md)：新对话可直接复制的启动模板，包含“先验证读取规则（只读）”与“在现有基础上添加功能”两段，使用时把 `[这里写功能]` 替换为具体需求。
- [`docs/CHANGELOG.md`](docs/CHANGELOG.md)：规则与网站变更日志；以后每次改网站都追加一条记录。

**新对话请先读规则**：AI 不得假设自己记得旧对话。收到“修改网站 / 添加功能”请求时，应先读取 `AGENTS.md` 和 `docs/AI_DEV_RULES.md`，再读取 `docs/index.html`、`docs/styles.css`、`docs/app.js` 及 `docs/data/questions.json` 的字段结构；未完成前不得改仓库。网站地址：https://zs-ly.github.io/my-course-skill/ ，发布方式保持 `main` 分支 + `/docs` 目录不变。

面向《模拟电子技术基础》（第3版，赵进全、杨拴科，高等教育出版社）的课程学习仓库：用 Skill 检索 65 张知识卡和 284 道例题 / 章末习题（只检索，不解题、不给答案），并附带一个可本地打开、可部署到 GitHub Pages 的静态题库网页。

| 项目 | 信息 |
|---|---|
| 仓库地址 | https://github.com/zs-ly/my-course-skill |
| 仓库名 / 默认分支 | `my-course-skill` / `main` |
| GitHub Pages 地址（部署后） | https://zs-ly.github.io/my-course-skill/ |
| 教材 | 《模拟电子技术基础》（第3版），赵进全、杨拴科，高等教育出版社 |
| 数据快照 | 2026-12-26：65 张知识卡；284 题（例题 48、章末习题 236）；196 张题图；379 条知识卡—题目关联 |

> **使用边界**：本仓库仅用于个人学习检索，原书内容版权归原作者 / 出版方所有；不提供答案，不自动解题，不鼓励公开分发原题全文。详见 [docs/COPYRIGHT.md](docs/COPYRIGHT.md)。

## 仓库里有什么

- **知识卡**：65 张（绪论 1 张 + 第 1–11 章 64 张），覆盖概念、公式、通用方法步骤、适用边界、跨章关联与复习路径；每张卡保留章、节、印刷页与公式号出处。
- **题库**：284 道（例题 48、章末习题 236），只收原题干与出处 / 资产元数据，**没有答案、解析或提示**；同时提供按章、按题型、按知识卡标签的三个轻量索引。
- **知识—题目映射**：[data/knowledge_question_map.json](data/knowledge_question_map.json)，`card_id → question_id[]`；65 个键（含 7 个空数组），379 条关联，283 题有确定关联，1 题 `待关联`。
- **Skill 入口**：[.github/skills/my-course-skill/SKILL.md](.github/skills/my-course-skill/SKILL.md)；知识检索 + 题库检索双路由，明确“只检索、不自动解题、不生成答案”。
- **题库网页**：[docs/index.html](docs/index.html)；纯前端静态站（入口、样式、脚本与本地数据都在 `docs/`），支持关键词、章节、题型、知识点、题图、答案位置筛选，以及随机抽题、收藏、已掌握进度、JSON / CSV 导出、分页、排序与打印。完整说明见 [docs/README.md](docs/README.md)。
- **审计与规范**：[docs/audit_report.md](docs/audit_report.md) 汇总 ID、重复、待关联、字段缺失、技能与题库不一致项；另有知识与题目的分项审计和两份 schema。

## 仓库结构

```text
my-course-skill/
├─ .github/
│  └─ skills/
│     └─ my-course-skill/
│        ├─ SKILL.md                    # 技能入口：路由、检索流程与能力边界
│        ├─ knowledge_cards.json        # 65 张知识卡（知识明细唯一来源）
│        └─ knowledge_index.json        # 章节 / 主题 / 公式方法 / 跨章关联 / 复习路径
├─ assets/
│  ├─ CH01/ … CH11/                     # 196 张原始扫描裁切题图 PNG（204 次题目引用）
├─ data/
│  ├─ questions.json                    # 284 题：原题干与元数据，无答案
│  ├─ knowledge_question_map.json       # card_id → question_id[]（本次整合新增）
│  ├─ question_index_by_chapter.json    # 按章检索摘要
│  ├─ question_index_by_type.json       # 按内容题型检索摘要
│  └─ question_index_by_tag.json        # 按知识卡标签检索摘要（含“待关联”组）
├─ docs/
│  ├─ index.html                        # 静态题库检索网页入口
│  ├─ styles.css                        # 响应式样式、公式排版与打印样式
│  ├─ app.js                            # 筛选、收藏、进度、导出、随机抽题等交互
│  ├─ README.md                         # 网站本地打开、Pages 部署与替换题库说明
│  ├─ data/
│  │  └─ questions.json                 # 网站使用的题库副本（由根目录 data/ 复制）
│  ├─ assets/CH01/ … CH11/              # 网站使用的题图副本（由根目录 assets/ 复制）
│  ├─ COPYRIGHT.md                      # 版权与使用边界声明
│  ├─ audit_report.md                   # 仓库整合审计报告
│  ├─ audit_report_knowledge.md         # 知识卡分项审计
│  ├─ audit_report_questions.md         # 题目分项审计
│  ├─ schema_knowledge.md               # 知识卡与知识索引字段说明
│  └─ schema_questions.md               # 题目与三个题目索引字段说明
├─ .gitignore                           # 排除原始 PDF 与临时文件
└─ README.md
```

说明：

- 原始教材 PDF 只作本地核对，**不纳入仓库**（`.gitignore` 已排除 `*.pdf`）；不要在公开仓库或 Pages 中上传原书 PDF。
- `LICENSE` 文件**尚未创建**，由仓库作者自选，见文末 [License 提示](#license-提示)。
- 根目录 `data/questions.json` 的资产路径相对于**仓库根目录**（如 `assets/CH01/fig1-3-7.png`）。网站发布目录 `docs/` 内另有一份同步副本：`docs/data/questions.json` 与 `docs/assets/`，网页按 `docs/` 为站点根读取相对路径；替换题库时需同步两处副本，见 [docs/README.md](docs/README.md)。

## 如何使用 Skill

`SKILL.md` 位于 [.github/skills/my-course-skill/SKILL.md](.github/skills/my-course-skill/SKILL.md)，符合“技能目录 + `SKILL.md` + 配套资源”的 Agent Skills 目录约定。支持该约定的客户端会从 `.github/skills/` 发现名为 `my-course-skill` 的技能；如果你的客户端不会自动发现，直接把该文件的路径告诉 agent，让它先读取 `SKILL.md` 并按其中的路由检索即可。

使用前保持以下相对位置不变（不要只复制 `SKILL.md`）：

- 技能文件与 `knowledge_cards.json`、`knowledge_index.json` 同在 `.github/skills/my-course-skill/`；
- 题库、索引、映射位于仓库根目录的 `data/`；
- 题图位于仓库根目录的 `assets/CHxx/`。

在对话中直接用自然语言提出检索需求即可，例如：

| 需求 | 示例提问 | 技能会返回 |
|---|---|---|
| 概念 / 边界 | “用 my-course-skill 解释密勒效应，并说明适用条件。” | 对应知识卡的 `core`、`steps`、`boundary`、`source` |
| 公式速查 | “反馈放大电路的一般闭环增益表达式是什么？参考方向与条件呢？” | 编号公式、符号含义、适用条件与出处 |
| 复习路径 | “按 my-course-skill 给我一条从晶体管放大到频率响应的复习顺序。” | `review_paths` 与按序知识卡 |
| 按章找题 | “列出第 7 章的例题、原书题号和印刷页。” | 题目摘要（可按需给原题干） |
| 按知识卡找题 | “KC-04-02 关联了哪些题？” | `map["KC-04-02"]` 中的 33 道题号及出处 |
| 查题干 / 题图 | “习题7.28 的题干、题图和印刷页是什么？” | 原题干、`assets/CH07/ex7-28.png`、印刷页 251（该题知识卡待关联） |

**能力边界（请务必知悉）**：

- 技能只做**知识检索**与**题目检索**：返回知识卡已有内容，或题目原题干、题图路径、题型、页码、标签与出处元数据。
- **不自动解题，不生成答案、解析、求解步骤、提示、选项判断、数值结果或作图结果。** 对具体题目，技能只做定位（对应知识卡、相关公式 / 通用方法），不会把方法套到该题数据上给出解答。
- 题库不改写题干、不补全条件、不新增题目；`[无法辨认]` 原样保留。例题的 `answer_location` 只说明原书随题解答所在页码，**仓库并未收录该解答正文**。
- 数据字段与编号规则见 [docs/schema_knowledge.md](docs/schema_knowledge.md)、[docs/schema_questions.md](docs/schema_questions.md)；本次完整校验见 [docs/audit_report.md](docs/audit_report.md)。

## 如何本地打开题库网站

网页入口是 [docs/index.html](docs/index.html)。网站的全部静态资源都在 `docs/` 内并使用相对路径：读取 `./data/questions.json`、`./assets/CHxx/...`、`./styles.css` 与 `./app.js`，无需构建、无需 CDN。完整说明见 [docs/README.md](docs/README.md)。

**方式一（推荐）**：在仓库根目录启动本地 HTTP 服务。需要 Python 3（或任意静态 HTTP 服务器）：

```powershell
python -m http.server 8000
```

然后用浏览器打开：

```text
http://localhost:8000/docs/
```

**方式二**：直接双击 `docs/index.html`。浏览器限制 `file://` 自动读取时，页面会提示选择 `docs/data/questions.json`；选择题库 JSON 后即可离线浏览，题图仍从同目录 `assets/` 相对读取。

- 端口可换，例如 `python -m http.server 8080` 后访问 `http://localhost:8080/docs/`；停止服务按 `Ctrl+C`。
- 页面功能：关键词、章节、题型、知识点、是否有图、是否有原书答案位置筛选；收藏、已掌握标记、按章节 / 题型的进度统计；随机抽题（只展示题目，不显示答案位置）、分页、排序、JSON / CSV 导出与当前筛选结果打印。仅检索与展示，不自动解题、不生成答案或解析。
- 公式由页面内置的轻量 LaTeX 排版器呈现，不依赖 MathJax CDN；未支持的命令会退回到可读的数学文本，不影响题干、筛选与题图。
- 本地预览读取当前工作区里的最新文件；替换题库时，请同步 `docs/data/questions.json` 与 `docs/assets/`。

## 如何部署到 GitHub Pages

前置条件：文件已在 `zs-ly/my-course-skill` 仓库的 `main` 分支；GitHub Pages 已在账户 / 仓库的可用范围内（公开仓库通常可直接使用；私有仓库的 Pages 取决于计划与访问设置）。

1. 把本仓库全部文件提交并推送到 `main` 分支。若还没有本地 Git 仓库，可在**仓库根目录**执行（不要 `git add` 原始 PDF；`.gitignore` 已排除 `*.pdf`）：

   ```powershell
   git init -b main
   git add .
   git commit -m "Add course skill, question bank and retrieval site"
   git remote add origin https://github.com/zs-ly/my-course-skill.git
   git push -u origin main
   ```

   已有仓库历史时，只需按你现有的流程 commit 并 push 到 `main`。

2. 打开仓库页面 → **Settings → Pages** → **Source 选 main 分支，Folder 选 /docs**（GitHub 当前界面：先选 **Deploy from a branch**，再选 **Branch: `main`**、**Folder: `/docs`**）→ **Save**。
3. 等待 Pages 构建完成（Pages 面板或 Actions 中会出现部署状态；通常约 1 分钟）。以后每次推送到 `main`，网站会自动重新部署。
4. 部署后访问地址：

   **https://zs-ly.github.io/my-course-skill/**

补充说明：

- 此模式只发布 `docs/` 目录；入口、样式、脚本、题库数据与题图都在 `docs/` 内，全部使用相对路径，网页不读取仓库根目录的 `data/`、`assets/`，也不调用 Raw 或 GitHub API。因此提交和部署时必须保留 `docs/data/questions.json` 与 `docs/assets/`。替换题库后请同步这两处副本。
- 如果仓库保持私有或不想公开原题全文，请不要开启公开 Pages；使用上面的本地预览即可。Pages 一旦公开，题干与题图即公开可见，请先确认版权与授权（见下）。
- 本工作区在审计时访问仓库和 Pages 地址均返回 404（可能尚未创建 / 推送，或仓库私有、Pages 未开启）；因此本次**没有**执行 `git push` 或实际部署，以上步骤由仓库作者执行。

## 数据口径与本次整合结果

- 统计：知识卡 **65**（绪论 1 + 第 1–11 章 64）；题目 **284**（例题 EX 48、章末习题 PR 236，覆盖第 1–11 章；第 0 章无编号题）；7 类内容题型；**196** 个独立题图 PNG、**204** 次题目引用（6 章存在跨题共用题图）；**379** 条 知识卡 → 题目 链接，283 题有确定关联，**1 题 `待关联`：`CH07-PR-028`（习题7.28，印刷页 251）**；**7 张知识卡暂无关联题**（`KC-00-01`、`KC-01-01`、`KC-01-02`、`KC-01-04`、`KC-01-09`、`KC-03-06`、`KC-09-05`）。
- 唯一性 / 连续性：`card_id` 65 个、`question_id` 284 个，均无重复、无断档、章号前缀一致；原书题号无重号、题干无完全重复；三个题目索引与主数据计数 / 摘要一致；必填字段缺失 0；题图缺失 / 孤立 0。
- 映射口径：`data/knowledge_question_map.json` 由 `questions.json` 的 `knowledge_tags` 反向汇总，不改题、不猜卡；`map` 覆盖全部 65 张卡（空数组保留），`待关联` 题不进入任何列表，另见审计报告 §3。
- 详细结论、遗留项与处理建议见 **[docs/audit_report.md](docs/audit_report.md)**；其中已记录：原 SKILL 缺题库路由（已修复）、`related_questions` 全为空与 379 条实际关联不同步、旧知识审计“未收录习题”口径、题型索引“综合题”描述含“章末问题”与实际 6 道例题不符、`meta.source_book` 为泛称、公开仓库 / Pages 的版权风险等。

## 版权与使用边界声明

**本仓库仅用于个人学习检索，原书内容版权归原作者/出版方所有；不提供答案，不鼓励公开分发原题全文。**

- 教材：《模拟电子技术基础》（第3版），赵进全、杨拴科，高等教育出版社。知识卡内容、题目题干、题图等衍生自该书的整理内容，其著作权归原作者、出版方或其他权利人所有；本仓库不是出版社授权版本，也不主张对原书内容享有著作权。
- 题库仅收录题干与出处元数据，**不提供答案、解析、提示或自动解题**；知识卡是面向检索的教学级整理，不是全书逐字转录，也不替代原书。
- 请仅用于个人学习、检索与复习；除非取得权利人许可，不要公开转载、批量分发、销售、商用或用于其他可能损害权利人权益的用途。若你公开仓库或启用 GitHub Pages，请先确认已获得相应授权，或先移除原题干 / 题图等原书内容。
- 权利人如认为某部分内容不宜公开，可通过仓库 Issues 或 GitHub 机制联系仓库所有者要求删除；仓库所有者应及时处理。
- 完整声明见 **[docs/COPYRIGHT.md](docs/COPYRIGHT.md)**。

## License 提示

**本仓库目前没有 `LICENSE` 文件**；是否采用以及采用哪一种许可证，由仓库作者自选。建议按内容类型分开考虑，而不是把整个仓库笼统地套一个许可证：

| 覆盖对象 | 建议 | 说明 |
|---|---|---|
| 自己编写的网页代码 `docs/index.html`、检索 / 校验脚本等软件 | **MIT** | 宽松、简短，适合复用代码；若选 MIT，请在根目录添加 `LICENSE` 并写明版权人 |
| 自己原创的知识卡编排、索引、映射、审计文字等（不含原书表达） | **CC BY-NC 4.0** | 适合非商业学习分享的文档 / 数据编排；署名—非商业性使用 |
| 原书题干、题图、公式及原书内容的整理转录 | **不由本仓库授权** | 无论选择 MIT、CC BY-NC 还是其他许可证，都**不能覆盖**原书内容；公开分发前需另行确认权利人许可或删除相关内容 |

- 选定后请：在仓库根目录添加 `LICENSE`（或 `LICENSE-MIT` / `LICENSE-CC-BY-NC-4.0` 并说明适用范围），并同步更新本节的“尚未创建”说明；双许可时建议在 README / `NOTICE` 中明确各自覆盖的文件范围。
- 如果你的用途只是个人学习且不打算公开，则无需对外授予任何许可；保留默认版权声明即可。
- 在未取得授权前，不要因为给代码加了 MIT 就公开原题干、题图或全书内容；若选择 CC BY-NC，也不得明示或暗示原作者 / 出版方为该整理背书。

## 进一步阅读

- [Skill 入口](.github/skills/my-course-skill/SKILL.md)
- [整合审计报告](docs/audit_report.md) · [知识分项审计](docs/audit_report_knowledge.md) · [题目分项审计](docs/audit_report_questions.md)
- [知识字段说明](docs/schema_knowledge.md) · [题目字段说明](docs/schema_questions.md)
- [版权与使用边界声明](docs/COPYRIGHT.md)
- [知识—题目映射](data/knowledge_question_map.json) · [题库主数据](data/questions.json) · [知识卡主数据](.github/skills/my-course-skill/knowledge_cards.json)
