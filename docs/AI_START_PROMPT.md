# AI 新对话启动模板（v2）

以后每次新开对话，直接用下面两段之一。它们假定 AI **不会记得旧对话**，所以都把“先读取规则”写在最前面。

- 先复制【模板一】验证连接、规则、题库与 v2 数据，不改任何文件；
- 再复制【模板二】，把 `[这里写功能]` 换成具体需求，即可让 AI 在现有基础上增量开发。

## 模板一：新对话先验证读取规则（只读）

```text
请读取 zs-ly/my-course-skill 的 AGENTS.md 和 docs/AI_DEV_RULES.md，并严格遵守；然后读取 docs/index.html、docs/v2.css、docs/v2.js、docs/app.js、docs/styles.css、docs/data/questions.json 的字段结构、docs/data/quiz/_progress.json 与 docs/data/quiz_index.json，列出当前模块与自测题进度，不要修改文件。
```

## 模板二：新对话添加功能

```text
请先读取 zs-ly/my-course-skill 的 AGENTS.md、docs/AI_DEV_RULES.md，并严格遵守。再读取 docs/index.html、docs/v2.css、docs/v2.js、docs/app.js、docs/styles.css、docs/data/questions.json 的字段结构、docs/data/quiz/_progress.json 与相关数据。

在现有 v2 学习助手上添加以下功能：[这里写功能]。必须区分两类内容：A. 原书题目区（docs/data/questions.json）只检索，不生成/显示答案、解析、解题步骤或提示，不改题干、不增删题，随机抽题不显示答案位置；B. AI 自拟自测/辅助学习区（docs/data/quiz/、formulas.json 等）可含答案和简短解析，但必须标注“AI 自拟自测题/辅助学习内容，非原书习题、非原书答案”，不得冒充原书。保留现有全部功能与 localStorage 键；不实现失真波形演示、章节模拟考/限时自测、每日一练/打卡、个人笔记/错题备注、PWA 离线、分享自测卷链接。使用相对路径、不引入重型动画库并尊重 prefers-reduced-motion。

完成后运行 node scripts/validate-v2.mjs（先装 Node），同步自测索引/进度时用 scripts/sync-quiz-data.mjs；输出修改文件清单、真实 commit 哈希、测试步骤与回滚方法。直接提交 main。
```

> 提示：`[这里写功能]` 是占位符，发送前请替换为明确需求。默认优先新分支 + Pull Request；如希望直接提交 `main`，请在需求里明确写出并确认范围与风险。修改前先看 `docs/data/quiz/_progress.json` 是否 complete；如未完成，只续做缺失章节，不重写已完成内容。
