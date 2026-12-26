name: my-course-skill
description: '《模拟电子技术基础》（第3版，赵进全、杨拴科，高等教育出版社）课程技能：检索 65 张知识卡（概念解释、公式速查、方法步骤、适用边界、跨章关联、复习路径）与 284 道例题/章末习题的题干和出处（按章、题型、知识卡标签、题号或关键词）。Use when 用户询问本课程概念、公式、方法、章节知识、复习路径、跨章关联，或要找例题、习题、题图、题目出处、某知识点关联题目时。仅检索知识与题目，不自动解题，不生成答案、解析或提示。'
 模拟电子技术基础课程技能
以《模拟电子技术基础》（第3版，赵进全、杨拴科，高等教育出版社）为唯一来源。主文件只负责路由与边界：知识细节、出处和适用条件在 knowledge_cards.json，知识检索编排在 knowledge_index.json；题目原题干与出处元数据在 data/questions.json，按章、题型、知识卡的定位索引在 data/question_index_by_*.json，知识卡到题目的反向映射在 data/knowledge_question_map.json。

 能力边界（先读）
本技能只做两件事：检索知识与检索题目。返回已有知识卡内容，或已有题目的原题干、题图与出处元数据。

不自动解题，不生成答案、解析、求解步骤、提示、选项判断、数值结果、作图结果或解题代码，也不判断答案对错。 用户要求“做这道题 / 给答案 / 写解答”时，明确说明本技能只检索，不执行求解。

知识卡的 steps 是教材通用方法，可用于概念讲解与方法复盘；但不得代入具体题目的数据、电路或设问，演变成该题的求解过程或答案。

题库检索不改写题干、不补全条件、不新增或删除题目、不生成选项或变式。[无法辨认] 原样保留并说明；不靠猜测补齐。

has_answer_in_book、answer_location 只表示原书是否有解答及位置，仓库未收录任何答案正文；不得据此推断或补写答案。

不引入教材之外的知识，不编造公式号、页码、参数值、题号、题目关联或答案；无法确认时明确标注“原书未覆盖/无法辨认”或“本技能未覆盖”。

 先判断意图
用户意图
走哪条链路
解释概念、查公式、要方法步骤、问适用条件、问跨章关联、要复习路径
A. 知识检索
找题、查某章有哪些例题/习题、按题型或知识点找题、按原书题号或页码查题、要题干或题图、查题目出处或关联知识卡
B. 题库检索
“这个知识点有哪些题”“这道题涉及哪张卡”
知识/题目两条链路互查，只返回检索结果，不解题
“帮我解这道题 / 给答案 / 写解析”
说明边界；最多做 A/B 检索定位，不输出答案或解题过程
 A. 知识检索
从问题中提取关键词、章节、公式号或跨章线索。

查 knowledge_index.json 的 topics、chapters、formula_methods、cross_links、review_paths，定位一张或多张 card_id。

在 knowledge_cards.json 读取对应卡片，只依据 core、steps、boundary 与 source 作答，并保留来源、适用条件和常见误区。

卡片未覆盖时明确写“本技能包未覆盖/原书未覆盖或无法辨认”，不补造教材结论。

涉及作业或试题时，只提供概念定位、公式速查与通用方法，不针对具体题目输出最终答案、完整解题结果、解析或提示。

用户意图
读取字段
输出重点
概念解释
title、core、source
一句话定义、关键区分、出处
公式速查
formula_methods → core、source
关系式、符号含义、参考方向与适用条件
方法步骤
steps
按先后顺序给出可操作方法，不越过边界
适用边界提醒
boundary
前提条件、常见误区、失效情形
跨章关联
cross_links
前置知识、后续应用、关联依据
复习路径规划
review_paths
目标、卡片顺序、建议补强点
 B. 题库检索
 调用流程
提取检索条件：题号（内部 question_id 或原书 original_number）、章节、题型、知识卡 card_id、关键词、印刷页码。

先用轻量索引定位 question_id：

按章 → question_index_by_chapter.json 的 chapters[].questions[]；

按内容题型 → question_index_by_type.json 的 types[].questions[]；

按知识卡标签 → question_index_by_tag.json 的 tags[].questions[]，或用 knowledge_question_map.json 的 map[card_id] 直接取 question_id 列表；

按原书题号 / 印刷页 / 关键词 → 在 questions.json 中按 original_number、page、stem 等字段筛。

索引条目只含摘要字段（question_id、chapter、original_number、page、type、section、knowledge_tags）。完整题干只在 questions.json 中读取；返回题目时按记录原样呈现，并保留 question_id 与出处。

题目 → 知识卡：读该题的 knowledge_tags（真实 card_id，或唯一占位 ["待关联"]）。知识卡 → 题目：读 map[card_id]；空数组表示暂无已确认关联，不得自行补关联。

返回范围限于检索结果：题号、题干原文、题图路径、题型、页码、标签与出处；不附带答案、解析、提示或针对该题的求解步骤。

若为 ["待关联"]（当前仅 CH07-PR-028），明确说“暂无确认的知识卡关联”，不猜卡；若用户继续要求解题，仍只做检索定位。

 题库路由表
用户意图
读取
输出重点
某章有哪些例题 / 习题
question_index_by_chapter.json → 摘要；需要题干时回主数据
题号、原书题号、题型、页码、关联卡；按需给原题干与题图
找某种题型
question_index_by_type.json
命中题目的摘要；type 与 EX/PR 来源相互独立
某知识点 / 知识卡有哪些题
map[card_id] 或 question_index_by_tag.json
关联题号列表与出处；空列表如实说明
给题目找相关知识点
questions[].knowledge_tags → 知识卡标题
只做关联定位；不起草解题思路
按原书题号 / 页码 / 题号查题
questions.json 的 original_number、page、question_id
唯一命中或明确“未找到”；原样返回该题记录
按关键词找题
questions.json 的 stem 等字段
说明匹配范围，列出命中的原题
查看题干 / 题图
stem、figure_ref、assets
原题干与 assets/CHxx/…png 路径，不改写、不重绘
只要出处
page、section、original_number、answer_location
印刷页与位置；answer_location 只是位置，不是答案
 题目字段速查
字段
含义与使用边界
question_id
内部唯一题号，CH章号-EX-三位序号（例题）或 CH章号-PR-三位序号（章末习题）
original_number / chapter / section / page
原书题号、章、节、题干起始印刷页；章末题 section 为 章末
type
内容题型：计算题、分析题、简答题、作图题、设计题、证明题、综合题七类之一
stem
原书题干逐字转录，仅到题末；公式为行内/块级 LaTeX；可能含 [无法辨认]（当前 0 处）
options
原书选项；当前所收均为开放题，全部为 []
figure_ref / assets
原书图号引用与本地 PNG 相对路径（assets/CHxx/…）；无图时为 null / []，多个图以分号连接/列出
knowledge_tags
真实 card_id 数组（当前每题 1–3 个），或严格写作 ["待关联"]
has_answer_in_book / answer_location
仅说明原书该题处有/无解答及位置；不含答案正文，不据此生成解答
notes
校勘备注（跨页、共用图、原书印误等），可为空；不是解题提示
 题库概览与章节知识地图
章
主题
知识卡范围
知识卡数
例题
章末习题
题合计
0
绪论与学习主线
KC-00-01
1
0
0
0
1
半导体二极管及其应用
KC-01-01–KC-01-09
9
4
19
23
2
晶体管及放大电路基础
KC-02-01–KC-02-09
9
9
21
30
3
场效应管及其放大电路
KC-03-01–KC-03-06
6
8
14
22
4
集成运算放大器
KC-04-01–KC-04-05
5
3
33
36
5
放大电路的频率特性
KC-05-01–KC-05-04
4
4
14
18
6
反馈和负反馈放大电路
KC-06-01–KC-06-05
5
1
18
19
7
集成运放组成的运算电路
KC-07-01–KC-07-05
5
7
28
35
8
信号检测与处理电路
KC-08-01–KC-08-05
5
3
28
31
9
信号发生器
KC-09-01–KC-09-05
5
3
21
24
10
功率放大电路
KC-10-01–KC-10-05
5
4
16
20
11
直流稳压电源
KC-11-01–KC-11-06
6
2
24
26
合计
—
—
65
48
236
284
统计快照：2026-12-26；以 JSON 实际内容为准。题库覆盖第 1–11 章，第 0 章只有 1 张知识卡、没有编号题。

映射：65 张卡中 58 张至少关联 1 题，7 张暂无关联题（KC-00-01、KC-01-01、KC-01-02、KC-01-04、KC-01-09、KC-03-06、KC-09-05）；共 379 条“知识卡 → 题目”链接，283 题有确定关联，1 题待关联。

试卷 / 作业中的题只为检索定位：可以指出它对应哪张知识卡、该卡的概念 / 公式 / 通用方法，但不代做、不输出该题答案或完整解题结果。

 常用知识路由
二极管、PN 结、稳压管、变容管：第 1 章；整流定量计算与第 11 章联动。

BJT、Q 点、H 参数、共射/共集/共基、多级放大：第 2 章。

JFET、MOSFET、跨导、共源/共漏、FET 恒流源：第 3 章。

运放结构、差分级、主要参数、压摆率、特殊运放：第 4 章。

频率响应、混合 π 模型、密勒等效、GBP、多级频响：第 5 章。

反馈判别与组态、闭环增益、性能影响、自激与补偿：第 6 章。

加法、减法、积分、微分、对数、乘法器、运放使用：第 7 章。

测量/隔离放大、有源滤波、检波、采样保持、比较器：第 8 章。

正弦振荡、文氏电桥、LC/石英、方波/三角波、PWM、VCO、PLL：第 9 章。

甲/乙/甲乙类功放、互补推挽功率与效率、功率器件与散热：第 10 章。

桥式整流、电容滤波、倍压、线性稳压、基准源、三端稳压器、开关稳压：第 11 章。

“先学什么、怎么串起来”：先读 review_paths，再按 card_ids 检索卡片。

 来源与边界
知识卡的所有 source 均给出章、节、印刷页码与公式号；“公式号：无”表示该卡是概念/方法卡，不引用编号公式。

页码使用教材印刷页码；本扫描 PDF 的页码比印刷页码大 18。题目的 page 是题干起始处印刷页。

公式的适用条件、参考方向、近似前提写在 boundary 中，速查时须一并返回。

题目题干以 questions.json 的 stem 为唯一权威文本，来源于原书逐字转录；LaTeX 只是公式表达形式，notes 只保存客观校勘备注。

不引入教材之外的知识，不编造公式号、页码、参数值、题号关联或例题答案；无法确认之处明确标注“原书未覆盖/无法辨认”。

本技能面向知识检索、讲解、方法复盘、复习规划与题目检索，不自动解题、不生成答案、解析或提示，不替代具体习题的独立求解。

 配套文件
文件
用途
knowledge_cards.json
65 张知识卡，概念、公式、方法、边界与出处的唯一明细
knowledge_index.json
章节、主题、公式方法、跨章关联与复习路径索引
questions.json
284 道例题 / 章末习题的原题干与出处元数据（不含答案）
knowledge_question_map.json
card_id → question_id[] 反向映射（65 个键、379 条关联）
question_index_by_chapter.json
按章定位题目摘要
question_index_by_type.json
按 7 类内容题型定位题目摘要
question_index_by_tag.json
按 knowledge_tags 定位题目摘要，含 待关联 组
schema_knowledge.md / schema_questions.md
两类数据的字段定义与一致性要求
audit_report.md
仓库整合审计：ID、重复、待关联、字段缺失、不一致项
audit_report_knowledge.md / audit_report_questions.md
知识卡与题目的分项整理审计
COPYRIGHT.md
版权与使用边界声明
docs/index.html
纯静态题库检索网页入口（只检索、不解题）
README.md
仓库说明、本地预览与 GitHub Pages 部署
