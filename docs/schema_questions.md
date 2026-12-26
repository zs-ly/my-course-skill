# 题目字段说明（schema_questions）

## 1. 文件定位

| 文件 | 作用 |
|---|---|
| `data/questions.json` | 全书题目主数据；只含题干与出处/资产元数据，不含答案或解析 |
| `data/question_index_by_chapter.json` | 按章检索索引 |
| `data/question_index_by_type.json` | 按内容题型 `type` 检索索引 |
| `data/question_index_by_tag.json` | 按知识卡 `knowledge_tags` 检索索引 |
| `assets/CHxx/` | 按章保存的题图 PNG；由图号/习题号命名 |
| `docs/audit_report_questions.md` | 清点、差异、缺图、无法辨认与待关联报告 |

## 2. 主数据顶层结构

```json
{
  "meta": {
    "source_book": "我上传的课程教材",
    "repo": "https://github.com/zs-ly/my-course-skill",
    "copyright_note": "仅限个人学习检索，不提供答案"
  },
  "questions": []
}
```

当前 `meta` 另含书名、作者、出版社、模式版本、编译日期、页码换算、收录范围与计数。实际共 **284 题**：例题 48 题、章末习题 236 题。

## 3. 单题字段（固定 14 个键，按下列顺序）

| 字段 | 类型 | 含义与约束 |
|---|---|---|
| `question_id` | string | `CH章号-来源缩写-三位序号`；章内按原书出现顺序编号。`EX`=例题，`PR`=章末习题；三位序号章内连续。 |
| `chapter` | integer | 章号 1–11，与教材一致。 |
| `section` | string | 例题为所在小节号（如 `2.5`）；章末编号题统一为 `章末`。 |
| `original_number` | string | 原书题号：例题 `例1.3.1`，章末题 `习题1.1`；保留点分编号，不改写为章内序号。 |
| `page` | integer | 题干起始处教材**印刷页码**；本扫描件 PDF 页序号 = 印刷页码 + 18。跨页题在 `notes` 标注。 |
| `type` | string | 按题干任务划分的内容题型：计算题、分析题、简答题、作图题、设计题、证明题、综合题之一。 |
| `stem` | string | 原书题干，逐字转录；公式用行内 `$...$` 或块级 `$$...$$` LaTeX，保留分问、表值与标号；无法确认处为 `[无法辨认]`。**只到题末，不含解答。** |
| `options` | array | 原书选项；本书所列题目均为开放题，当前全部为 `[]`。若原题确有多项选项，逐项字符串收录。 |
| `figure_ref` | string \| null | 原书图号/图题引用，如 `图1.3.7`、`题1.2图`；多个以中文分号连接；无图为 `null`。 |
| `assets` | string[] | 与 `figure_ref` 对应的本地 PNG 相对路径，位于 `assets/CHxx/`；无图为 `[]`。 |
| `knowledge_tags` | string[] | `knowledge_cards.json` 中真实存在的 `card_id`，按直接相关度取 1–3 个；不能确定时严格写 `["待关联"]`，不混入虚构标签。 |
| `has_answer_in_book` | boolean | 仅表示原书本题处是否印有解答：例题为 `true`（随题 `[解]`），章末题为 `false`（本书无章末习题答案）。 |
| `answer_location` | string | 原书答案所在位置；例题记随题解答起页/页码，章末题为空字符串。该字段不含答案内容。 |
| `notes` | string | 客观校勘备注：跨页、卷面遮挡、OCR 限制、图表缺项等；无则空字符串，不写解题提示。 |

## 4. 编号、分类与来源判定

- **EX / PR**：本书正文中的“例 x.y.z”逐题收为 EX；“思考题及习题”章末小节内按 `章号.序号` 编号的题目逐题收为 PR。该书章末并非另设两套“思考题/习题”编号，因此没有虚构 TH 条目；也未见独立编号的 CO 组。
- **type 与 EX/PR 相互独立**：`type` 描述题干任务，`question_id` 的来源缩写描述原书位置。例如一道章末计算题的 ID 为 `CH01-PR-001`、`type` 为 `计算题`。
- **无答案原则**：例题在 `[解]` 标志处截断，仅记录解答所在页；章末题不添加任何答案、解析、步骤、提示、变式或补充条件。
- **题干保真**：中文、符号、单位、上下标与条件取原页图；公式统一为 LaTeX 仅为数据表达，不改变数学含义。原图裁切保存，不以重绘替代。

## 5. 索引结构

三个索引仅放检索摘要（`question_id`、`chapter`、`original_number`、`page`、`type`、`section`、`knowledge_tags`），完整题干只在主数据中。

### 5.1 按章 `question_index_by_chapter.json`

顶层 `meta`、`chapters[]`；每章含 `chapter/title/printed_pages/examples/exercises/total/with_figures/assets/untagged/unreadable/questions[]`。题序为例题在前、章末题在后。

### 5.2 按题型 `question_index_by_type.json`

顶层 `meta`、`types[]`；每项含 `type/description/count/questions[]`，按内容题型聚合。

### 5.3 按标签 `question_index_by_tag.json`

顶层 `meta`、`tags[]`；每项含 `tag/card_id/card_title/card_chapter/count/questions[]`。一题可关联多张卡而出现在多个组；`待关联` 单列。

## 6. 题图规范

- 目录：`assets/CHxx/`，两位章号。
- 例题常用 `figx-y-z.png`（按原书图号）；章末题常用 `ex章-题号.png`（如 `ex1-2.png`）。实际路径以各题 `assets` 字段为准。
- 每图应包含引用到的全部分图、参数标注及图题；纯像素裁自扫描原页，不重绘、不生成。

## 7. 一致性与校验

- 主数据计数：`len(questions) == 284`，其中 EX 48、PR 236。
- 每条记录键集合/顺序固定；ID 章内连续且唯一；章号与 ID 前缀一致。
- 每个 `knowledge_tags` 条目均为真实 `card_id` 或唯一的 `["待关联"]`。
- 每个 `assets` 路径存在、PNG 可解码、章目录匹配且被题记录引用；无未引用孤立图。
- 题干/备注通过禁答标记检查；例题 `has_answer_in_book=true` 且只含答案位置，章末题 `false`。
- 三个索引与主数据同次构建，摘要字段由主数据生成，不独立维护。
- 重新构建可运行内部构建脚本；校验失败时不写出半成品。

