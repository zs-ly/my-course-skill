# 变更日志

本文件记录 `my-course-skill` 的规则、说明与网站变更。**每次修改网站后必须新增一条记录**；规则、流程、说明文件的重要变更也在此登记。最新记录放在最上方，不覆盖旧记录。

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
