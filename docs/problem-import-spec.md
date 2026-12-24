# 题目导入规范（供批量整理使用）

目标：把 `work/pdf-extract/clean/NN.txt` 中的 PDF 题目转换成平台可用的 JSON，放到 `data/problems/NN-slug.json`。参考完整结构：`data/problems/01-light-cover.json`（不要修改它）。

## JSON 字段

```json
{
  "id": "od-03-team-lineup",
  "order": 3,
  "title": "球队阵容规划",
  "difficulty": "困难",
  "tags": ["DFS搜索", "回溯", "剪枝优化", "状态压缩"],
  "source": "华为OD近15场机考真题 · 第一部分 / 2026年12月6日 / 第3题 / 200分",
  "timeLimit": 3000,
  "description": ["题面段落1", "题面段落2"],
  "inputDesc": ["参数1及范围", "参数2及范围", "本地判题输入格式说明"],
  "outputDesc": ["输出说明"],
  "notes": ["注意事项"],
  "examples": [
    {
      "input": "示例中的输入字符串（逗号分隔参数，保留方括号和引号）",
      "output": "示例中的输出字符串",
      "explanation": "示例说明（如果原文有）"
    }
  ],
  "starter": {
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // 本地输入为示例中的逗号分隔参数格式\n        // 在此编写你的代码\n    }\n}\n",
    "python": "import sys\n\n# 本地输入为示例中的逗号分隔参数格式\n# 在此编写你的代码\n",
    "javascript": "const fs = require('fs');\n\n// 本地输入为示例中的逗号分隔参数格式\n// 在此编写你的代码\n"
  },
  "solution": {
    "title": "解题思路标题",
    "approach": ["思路步骤1", "思路步骤2", "复杂度分析"],
    "code": {
      "python": "参考代码"
    }
  },
  "tests": [
    { "input": "示例输入", "output": "示例输出", "sample": true },
    { "input": "额外测试输入", "output": "由参考代码计算出的期望输出" }
  ]
}
```

## 输入格式统一约定

所有题目的本地判题输入统一采用**与 PDF 示例相同的“逗号分隔参数列表”**：

- 多个参数按顺序用逗号分隔，例如 `5,1,[0,3,2,4,1,5],[[],[],[1],[],[2,3],[4]]`
- 数组用方括号，字符串用双引号，布尔值用 `true/false`，树中的空节点可用 `#` 表示。
- Python 参考代码可以使用以下方式解析（需要把 `#` 转成 `None`）：

```python
import sys, ast, re

raw = sys.stdin.read().strip()
raw = re.sub(r'(?<![A-Za-z0-9_"])\s*#\s*(?![A-Za-z0-9_"])', 'None', raw)
args = ast.literal_eval('[' + raw + ']')
```

解析后 `args` 就是按题目输入参数顺序排列的 Python 列表。例如 `args[0]` 是第一个参数。

> 重要：`examples[].input` 和 `tests[].input` 都用这个格式。如果原 PDF 示例跨多行，整理成一个字符串（可以保留换行，但解析器必须能读）。

## 输出约定

- `examples[].output` 保持原文的格式。
- 生成额外测试时，期望输出必须来自你实际运行参考 Python 代码的结果，确保 `tests` 中每条都能通过。
- 比较输出的规则是“统一换行、去掉每行行尾空格、去掉整体首尾空白”，不忽略内部空格。因此列表输出要与示例风格一致：示例是紧凑数组就用 `json.dumps(..., separators=(',', ':'))`，示例有空格就保持。
- 如果示例输出包含引号（字符串结果），以示例为准；参考代码的输出必须和示例完全一致。

## 清洗题面

`clean/NN.txt` 已去掉页眉页脚，但 PDF 换行可能把句子拆成多行。整理时：

- 把同一段被换行拆开的文字合并成自然段落。
- 保留所有约束、规则、注意事项，不要省略。
- `inputDesc` / `outputDesc` 用列表，每项一个参数或一段说明。
- 最后一条 `inputDesc` 统一补充：“本地判题输入与示例一致，为逗号分隔的参数列表。”
- `notes` 可放“补充说明”或额外注意；没有则为空数组。
- 示例说明（“说明：...”）放在 `explanation`。

## 测试点要求

- 先把题目所有示例都加入 `tests`，标 `sample: true`。
- 再补充至少 3 条额外测试（复杂题建议 5-8 条），覆盖边界、重复值、空输入/单元素、最大规模附近等。
- 额外测试的输入也要是统一的参数列表格式，输出由参考 Python 代码实际运行得到。
- 测试数据不要太大，单条输入一般不超过 100KB；保证判题 3 秒内完成。

## 参考代码要求

- 每题提供 Python 参考实现（`solution.code.python`），必要时可额外提供 java/javascript。
- 参考代码从标准输入读取上述参数列表，输出与题目要求一致。
- 参考代码必须通过该题所有 `tests`（包括示例）。
- 时间复杂度要满足题目约束。

## 验证流程（必须做）

为每道题写一个临时 Python 校验脚本（可以放在 `work/agent-tmp/`，不要放进项目正式目录），对每个 test：
1. 将 `tests[i].input` 传给参考代码（stdin）；
2. 收集 stdout，按平台规则比较 `tests[i].output`；
3. 所有测试通过，JS/JSON 文件才能算完成。

同时用 Python 的 `json.load` 检查生成的 JSON 合法。

## 文件命名与冲突

- 文件名：`data/problems/<两位题号>-<英文短横线 slug>.json`，例如 `03-team-lineup.json`。
- `id` 用 `od-<两位题号>-<slug>`，例如 `od-03-team-lineup`。
- 不要修改、删除或覆盖已有的 `data/problems/01-light-cover.json` 和 `data/problems/02-char-count.json`。
- 只写自己负责的题号文件。
