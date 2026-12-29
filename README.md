# 本地刷题平台（Nowcoder Style Judge）

一个零依赖的本地在线判题练习环境，界面模仿牛客网在线编程：左侧题目列表 + 题面/题解，右侧代码编辑器 + 自测输入 + 运行/提交结果。

## 启动

在当前目录执行：

```bash
cd E:\workspace\huaweijikao
npm start
```

或直接：

```bash
node server.js
```

Windows 下也可以双击 `start.bat`，会自动打开浏览器。

打开地址：<http://127.0.0.1:3210>

修改端口：

```bash
set PORT=4000 && node server.js
```

## 已内置题目

共 **45 题**：

| 题号 | 题目 | 难度 | 测试点 | 语言 |
| --- | --- | --- | --- | --- |
| 01 | 路灯覆盖 | 中等 | 18 组（含示例） | Java / Python / JavaScript |
| 02–42 | 华为 OD 近 15 场机考真题（共 41 道，来自 `2.2、华为OD-近15场机考真题.pdf`） | 简单–困难 | 每题 8–16 组（含全部 PDF 示例 + 额外测试） | Java / Python / JavaScript 模板，Python 参考代码 |
| 43 | 计算某字符出现次数（牛客 HJ2，附加题） | 简单 | 14 组（含 2 组示例） | Java / Python / JavaScript |
| 44 | HJ171 排座椅（附带图文步骤解说） | 简单 | 6 组（含 1 组示例 + 5 组额外测试） | Java / Python / JavaScript |
| 45 | HJ174 交换到最大（附带图文步骤解说） | 简单 | 7 组（含 1 组示例 + 6 组额外测试） | Java / Python / JavaScript |

## 功能

- 代码编辑器：内置 Monaco Editor（VS Code 同款内核），支持 Java / Python / JavaScript 语法高亮、括号配对与彩虹括号、代码折叠、自动缩进、智能提示、当前行高亮和光标行列显示。
- 语法检查：停止输入约 0.7 秒后自动在本地后端检查语法（Java 使用 `javac`，Python 使用 `ast.parse`，JavaScript 使用 `node --check`），错误会在编辑器内用红色波浪线标出，底部状态栏显示错误数量并支持点击定位。
- 运行：使用「自测输入」作为 stdin 运行一次，显示 stdout、stderr、耗时和编译输出。
- 提交：依次运行全部测试点，逐点显示通过/答案错误/超时/运行错误，可展开查看输入、期望输出、实际输出；控制台标题栏右侧直接提供「运行」「提交」按钮。
- 题解：每题带参考思路和参考代码（题库题目提供 Python 参考实现，题解面板会自动显示可用语言）。
- 题目搜索：侧栏支持按题目名称或标签实时筛选。
- 代码自动补全：Java 编辑器在变量后输入 `.` 会自动弹出该类型的方法提示（Scanner、String、List、Map、Set、数组、Deque、Math、Arrays、System.out 等），选择后自动插入方法名与括号/参数占位符。
- 算法术语菜单：顶部「📖 算法术语」打开术语手册，重点讲解时间复杂度、空间复杂度，并附带排序、贪心、二分、双指针、递归、动态规划、哈希表、栈队列、DFS/BFS 等常见术语和代码例子。
- 学习计划：顶部「🗺️ 学习计划」打开 5 天热身 + 4 周算法学习路线，包含每周知识点、每日任务、怎么学 / 怎么理解 / 怎么分析、题型反射表和错题本模板；默认只显示核心任务，困难题可切换显示；任务可勾选，并可直接跳转到对应题目、术语解释和动画页面练习，学习进度保存在本机。
- 交互图解：题目配置了 `visual` 字段后，题目页会自动多出「✦ 图解」标签页，题解页也会出现代码动画入口。目前已接入 HJ171 排座椅（`/visual/hj171.html` 题目过程动画、`/visual/hj171-code.html` 代码逐行执行）与 HJ174 交换到最大（`/visual/hj174.html` 题目过程动画、`/visual/hj174-code.html` 代码逐行执行）。
- 本地输入约定：题库中的 42 道 PDF 真题统一采用“与示例一致的逗号分隔参数列表”作为标准输入（如 `5,1,[0,3,2,4,1,5],[[],[],[1],[],[2,3],[4]]`），题干中已说明。
- 自动保存：按「题目 + 语言」保存代码到浏览器 localStorage；自测输入也会保存。
- 做题进度：提交全部通过后，侧栏题目标记 ✓，底部显示练习进度条。
- 快捷键：`Ctrl + Enter` 运行，`Ctrl + Shift + Enter` 提交。
- 判题支持：Java 21、Python 3.11、JavaScript（Node.js）；单测试点超时默认 3 秒（题目 JSON 中可配置）。
- 零安装：Monaco 静态资源已经放在 `public/vendor/monaco/`，不需要执行 `npm install`。

## 如何新增题目

把题目资料（题面、输入输出、样例，最好连同测试点或参考代码）发给我，我可以直接生成题目 JSON 并放到 `data/problems/` 下。

服务每次请求都会重新读取题目目录，所以新增或修改 JSON 后**刷新页面**即可，不需要重启服务。

文件命名示例：`data/problems/03-xxx.json`。完整模板见 `docs/problem-template.json`。

核心字段：

```json
{
  "id": "unique-problem-id",
  "order": 3,
  "title": "题目标题",
  "difficulty": "简单 | 中等 | 困难",
  "tags": ["标签1", "标签2"],
  "source": "来源",
  "timeLimit": 3000,
  "description": ["题面段落1", "题面段落2"],
  "inputDesc": ["输入说明"],
  "outputDesc": ["输出说明"],
  "notes": ["注意事项"],
  "examples": [
    { "input": "样例输入（可含 \\n）", "output": "样例输出", "explanation": "样例解释" }
  ],
  "starter": {
    "java": "初始代码模板",
    "python": "...",
    "javascript": "..."
  },
  "solution": {
    "title": "题解标题",
    "approach": ["思路步骤"],
    "code": {
      "java": "参考代码",
      "python": "...",
      "javascript": "..."
    }
  },
  "tests": [
    { "input": "测试输入\n", "output": "期望输出", "sample": true },
    { "input": "隐藏测试输入\n", "output": "期望输出" }
  ]
}
```

判题比较输出时会统一换行符，去掉每行行尾空白和整体首尾空白，因此输出末尾多一个换行不会算错。

## 目录结构

```text
huaweijikao/
├─ server.js                 # 本地 HTTP 服务 + 题目 API
├─ judge.js                  # 编译/运行/超时控制/测试点比较
├─ package.json
├─ start.bat                 # Windows 一键启动
├─ data/problems/            # 题目 JSON（自动加载）
├─ public/
│  ├─ index.html
│  ├─ style.css
│  ├─ app.js
│  └─ vendor/monaco/        # 内置 Monaco Editor 静态资源
└─ docs/problem-template.json
```

## 实现说明

- 后端只监听 `127.0.0.1`，不会暴露到局域网。
- 每次运行/提交/语法检查都在系统临时目录中编译或解析，结束后清理临时目录。
- Java 会自动识别 `public class` 的类名并生成同名 `.java` 文件。
- 超时会强制结束子进程（Windows 使用 `taskkill /T /F`）。
- 支持自定义 Java 类名、Python、JavaScript；不依赖任何第三方 npm 包或在线 CDN。
