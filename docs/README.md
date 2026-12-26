# 模拟电子技术基础 · 题库检索网站

面向《模拟电子技术基础》（第3版，赵进全、杨拴科，高等教育出版社）的纯前端题库检索站。网站只做**题目检索与展示**，不自动解题，不生成或展示 AI 答案、解析、解题步骤或提示。

- 仓库地址：<https://github.com/zs-ly/my-course-skill>
- GitHub Pages 地址（部署后）：<https://zs-ly.github.io/my-course-skill/>
- 网站入口：`docs/index.html`
- 默认分支：`main`
- 站点目录：`docs/`

## 页面文件

```text
docs/
├─ index.html                 # 网站入口
├─ styles.css                 # 响应式样式、公式排版与打印样式
├─ app.js                     # 数据读取、筛选、收藏、导出、进度、随机抽题
├─ data/
│  └─ questions.json          # 题库主数据（由仓库根目录 data/questions.json 复制）
├─ assets/                    # 题图（由仓库根目录 assets/ 复制，供 Pages 相对路径访问）
├─ README.md                  # 本说明
├─ COPYRIGHT.md               # 版权与使用边界
└─ …                          # 原有审计、字段说明等文档
```

网站全部使用相对路径：数据读取 `./data/questions.json`，题图读取 `./assets/CHxx/...`，样式与脚本分别为 `./styles.css`、`./app.js`。页面不依赖 CDN、外部字体或第三方脚本，部署在仓库子路径 `/my-course-skill/` 下也不需要改路径。

## 功能

- **关键词搜索**：匹配题干、题号（原书题号与 `question_id`）和知识点（知识卡编号与名称）；多个关键词用空格分隔，按“同时包含”匹配。
- **筛选**：章节、题型、知识点标签、是否有图、是否有原书答案位置；支持“全部 / 收藏 / 已掌握”范围切换与一键清空筛选。
- **题目卡片**：题干、选项（如有）、题图与图引用、出处（章节、小节、印刷页）、知识点标签、校勘备注、原书答案位置提示。题图可点击放大查看。
- **随机抽题**：从当前筛选结果中随机抽取一题；随机窗口只显示题干、选项、题图与校勘备注，**不显示原书答案位置**，也不提供答案或解析。
- **收藏与已掌握**：卡片右上角可独立切换；保存在当前浏览器的 `localStorage` 中，刷新后保留。
- **学习进度**：按章节、按题型统计已掌握数量与掌握率；点击统计行可回到对应题目。
- **导出**：将当前筛选结果或全部收藏导出为 JSON / CSV。CSV 带 UTF-8 BOM，可直接用 Excel 打开。
- **浏览工具**：六种排序、每页 10 / 20 / 50 题、分页；打印当前筛选结果的全部页（不是只打印当前页）。
- **响应式**：手机、平板与桌面均可使用；移动端筛选面板可收起。

## 本地打开方式

### 方式一：推荐，启动本地静态服务器

需要 Python 3。在仓库根目录执行：

```powershell
python -m http.server 8000
```

然后打开：

```text
http://localhost:8000/docs/
```

停止服务按 `Ctrl+C`。也可以进入 `docs/` 后在该目录运行 `python -m http.server 8000`，再打开 `http://localhost:8000/`；两种方式都使用相对路径，功能相同。

### 方式二：直接双击 `docs/index.html`

直接双击打开后，页面会显示“请载入本地题库文件”：点击“选择题库 JSON”，选择本目录的 `data/questions.json` 即可。题图仍从同目录 `assets/` 读取，不需要联网。这是浏览器对 `file://` 的安全限制，网站已用显式文件选择来支持这种离线打开方式。

> 日常使用更推荐方式一，替换数据后刷新即可生效。直接通过文件选择载入的题库只影响当前页面，刷新后需重新选择。

## 部署到 GitHub Pages

1. 确认 `docs/index.html`、`docs/styles.css`、`docs/app.js`、`docs/data/questions.json` 和 `docs/assets/` 均已提交并推送到 `zs-ly/my-course-skill` 的 `main` 分支。
2. 打开仓库页面，进入 **Settings → Pages**。
3. **Source 选 `main` 分支，Folder 选 `/docs`**（GitHub 当前界面先选择 **Deploy from a branch**，再选择 Branch: `main`、Folder: `/docs`），点击 **Save**。
4. 等待 Pages 构建完成；以后每次向 `main` 推送，网站会自动重新部署。
5. 部署后访问：<https://zs-ly.github.io/my-course-skill/>。

Pages 只发布 `docs/` 目录，因此题图必须放在 `docs/assets/`；网站不读取仓库根目录的 `data/` 或 `assets/`。

## 如何替换题库数据

1. 用新的主数据覆盖 `docs/data/questions.json`。如果该文件来自仓库根目录的 `data/questions.json`，在仓库根目录执行：

   ```powershell
   Copy-Item .\data\questions.json .\docs\data\questions.json -Force
   ```

2. 同步题图到 `docs/assets/`。`questions.json` 中 `assets` 的路径相对于 `docs/`，例如 `assets/CH01/fig1-3-7.png` 对应 `docs/assets/CH01/fig1-3-7.png`。从仓库根目录同步根目录题图时执行：

   ```powershell
   if (Test-Path .\docs\assets) { Remove-Item .\docs\assets -Recurse -Force }
   Copy-Item .\assets .\docs\assets -Recurse
   ```

3. 重新载入页面（Pages 上要等新提交部署完成；本地服务器可用 `Ctrl+F5` 强制刷新）。章节、题型、知识点下拉选项与首页统计会按新数据自动重新计算。

替换时请注意：

- 保持现有 JSON 结构：顶层有 `meta` 和 `questions`，每个题目至少包含有效的 `question_id` 与非空 `stem`；字段格式见 [schema_questions.md](schema_questions.md)。
- 页面只读取并在导出时写出以下 14 个题目字段：`question_id`、`chapter`、`section`、`original_number`、`page`、`type`、`stem`、`options`、`figure_ref`、`assets`、`knowledge_tags`、`has_answer_in_book`、`answer_location`、`notes`。即使输入中多出 `answer`、`solution`、`analysis` 等字段，也不会在页面展示或导出；但仍建议从源头移除，遵守“不收录答案/解析”的边界。
- 知识点筛选值来自 `knowledge_tags`。知识点编号到中文名称的对照表位于 `docs/app.js` 的 `KC_TITLES`；新增编号未登记时，编号本身仍可搜索和筛选，只是不显示中文名称。章节名称表为 `CHAPTER_TITLES`。
- 仅复制题库数据，不要把原书 PDF、答案页扫描件或解题内容放进 `docs/`。
- `assets` 只接受相对 `docs/` 的安全路径；`/` 开头的路径、带协议名的外链或含 `..` 的路径会被忽略，对应题图位置退化为仅显示图引用文字。

## 数据格式与能力边界

- 题库主数据由 `data/questions.json` 复制而来，本次快照为 284 题（教材例题 48、章末习题 236），其中 201 题带图，48 题带原书随题解答的**位置提示**。
- 例题的 `has_answer_in_book` 为 `true` 时，页面只呈现 `answer_location`（例如“原书随题解答，第20页”或“答案见附录第X页”），不抓取、不存储也不显示其后的解答正文。章末题的 `answer_location` 为空，页面显示“原书答案位置：未标注”。
- **能力边界**：本网站只检索与展示题目，不做题，不自动解题，不生成答案、解析、解题思路、求解步骤或提示，也不提供在线作答或判分。随机抽题仅抽题干；打印和导出只含题目与出处元数据。
- 收藏与已掌握标记保存在当前浏览器的 `localStorage`，键名为 `my-course-skill:modian-question-bank:v1`；不上传、不同步。可在“学习进度”窗口清空。清除浏览器站点数据也会移除这些标记。
- 导出 JSON 时，顶层 `questions` 按字段白名单写出；`scope` 为 `filtered` 或 `favorites`，`filtered` 会附带 `filters` 快照（`has_figure`、`has_answer_location` 为 `true / false / null`）。CSV 的数组字段（选项、题图资源、知识点标签）以 JSON 数组字符串写入单元格，布尔值写为 `true` / `false`。
- 建议使用较新的 Chrome、Edge、Firefox 或 Safari，并启用 JavaScript。公式由页面内置的轻量排版器呈现，不依赖 MathJax CDN；若题干含未支持的 LaTeX 命令，仍会退回到可读的数学文本，不影响搜索与筛选。

版权与使用边界见 [COPYRIGHT.md](COPYRIGHT.md)。原书内容版权归原作者与出版方所有，仅限个人学习检索；公开部署前请自行确认相应授权。
