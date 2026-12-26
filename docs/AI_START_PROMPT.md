# AI 新对话启动模板

以后每次新开对话，直接用下面两段之一。它们假定 AI **不会记得旧对话**，所以都把“先读取规则”写在最前面。

- 先复制【模板一】验证连接、规则和题库字段，不改任何文件；
- 再复制【模板二】，把 `[这里写功能]` 换成具体需求，即可让 AI 在现有基础上增量开发。

## 模板一：新对话先验证读取规则（只读）

```text
请读取 zs-ly/my-course-skill 的 AGENTS.md 和 docs/AI_DEV_RULES.md，并严格遵守；然后列出 docs/ 目录和 docs/data/questions.json 字段结构，不要修改文件。
```

## 模板二：新对话添加功能

```text
请先读取 zs-ly/my-course-skill 的 AGENTS.md 和 docs/AI_DEV_RULES.md，并严格遵守。然后读取 docs/index.html、docs/styles.css、docs/app.js 和 docs/data/questions.json 字段结构，在现有基础上添加以下新功能：[这里写功能]。保留现有全部功能，禁止生成答案/解析/解题步骤，使用相对路径，完成后输出修改文件清单、commit/PR 链接、测试说明和回滚方法。
```

> 提示：模板二中的 `[这里写功能]` 是占位符，发送前请替换为明确需求。默认优先使用新分支 + Pull Request；如希望直接提交 `main`，请在需求里明确写出，并确认改动范围与风险。
