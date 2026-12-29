window.ALGO_STUDY_PLAN = {
  title: '算法学习计划',
  subtitle: '5 天热身 + 4 周路线：从看懂题到独立做出简单题和大部分中等题',
  goal: '先用 5 天热身熟悉平台和 Java 基础，再用 4 周把简单题全部做顺、中等题大部分能独立完成，困难题先看懂题解思路；之后用 2 周专项补动态规划、图论、回溯、单调栈等综合题型。每天建议 1.5～2 小时，只有 1 小时就按周顺延，不要跳阶段。',
  dailyRoutine: [
    {
      time: '10 分钟',
      title: '复习',
      desc: '看昨天的错题笔记和模板，不急着刷新题。'
    },
    {
      time: '15 分钟',
      title: '读题画图',
      desc: '手动画样例，写清楚输入、输出、数据范围，并先想一个暴力做法。'
    },
    {
      time: '25～30 分钟',
      title: '独立尝试',
      desc: '先保证思路能跑通，再考虑优化。卡住超过 25 分钟就停下来看题解，不要死磕两小时。'
    },
    {
      time: '10 分钟',
      title: '只看关键点',
      desc: '题解只看“为什么想到这个方法”，不要整段抄代码。'
    },
    {
      time: '30 分钟',
      title: '关掉题解重写',
      desc: '从空白开始写，写到能通过全部测试点。这一步比看十遍题解都重要。'
    },
    {
      time: '10 分钟',
      title: '写错题笔记',
      desc: '只记四件事：题目、卡在哪里、关键转折、模板与复杂度。'
    }
  ],
  principles: [
    '同一道题至少做两遍：第一遍理解，第二遍关掉题解独立写。',
    '先写暴力解，再想优化；不要一开始就追求最优。',
    '看到题目先看数据范围，用复杂度反推能用的算法。',
    '每周日只复盘错题和模板，不盲目刷新题。',
    '不要按题号硬刷，按知识点和模板成组刷。'
  ],
  weeks: [
    {
      id: 'bootcamp',
      name: '入门热身',
      theme: '先学会写、看、跑代码',
      goal: '先熟悉平台和 Java 基础，再进入正式刷题；不要一上来就追求做出难题。',
      knowledge: [
        { name: '平台怎么用', desc: '认识运行、提交、自测输入、语法检查、失败测试点。' },
        { name: 'Java 输入输出', desc: '会用 Scanner 读取整数、字符串和一行数据。' },
        { name: '变量 / 循环 / 数组', desc: '能看懂并写出 for、while、数组遍历。' },
        { name: '时间复杂度', desc: '先理解 O(1)、O(n)、O(n²)，知道代码大概会不会超时。' },
        { name: '读题和画样例', desc: '把题目故事翻译成输入、输出和一步一步的变量变化。' }
      ],
      guide: {
        learn: '这一阶段不追求刷题数量，只做三件事：会运行代码、会读输入输出、能看懂一个简单循环。',
        understand: '每看到一个新概念，都自己在编辑器里敲一遍；不要只看解释不动手。',
        analyze: '先问“输入是什么、输出是什么、循环跑几次”，再决定代码怎么写。'
      },
      days: [
        {
          day: 1,
          title: '认识平台和复杂度',
          tasks: [
            { id: 'b-d1-platform', type: 'read', title: '认识平台四个按钮', desc: '运行 = 用自测输入试跑；提交 = 跑全部测试点；语法检查 = 找语法错误；失败测试点 = 看输入和期望输出。' },
            { id: 'b-d1-time', type: 'glossary', term: 'time-complexity', title: '看术语：时间复杂度', desc: '先搞懂 O(1)、O(n)、O(n²) 大概多快。' }
          ]
        },
        {
          day: 2,
          title: 'Java 输入输出和循环',
          tasks: [
            { id: 'b-d2-input', type: 'read', title: '手写 Scanner 输入模板', desc: '练习读取两个整数并输出它们的和；能运行即可，不追求题目。' },
            { id: 'b-d2-loop', type: 'read', title: '手写 for 循环和数组遍历', desc: '写一个数组，求最大值、最小值和总和。' }
          ]
        },
        {
          day: 3,
          title: '看懂代码和复杂度',
          tasks: [
            { id: 'b-d3-space', type: 'glossary', term: 'space-complexity', title: '看术语：空间复杂度', desc: '理解只用几个变量、复制数组、递归调用栈分别占多少空间。' },
            { id: 'b-d3-read', type: 'read', title: '读一遍代码，标出循环次数', desc: '看到一层循环先想 O(n)，两层循环先想 O(n²)，不要直接背答案。' }
          ]
        },
        {
          day: 4,
          title: '学会读题和画样例',
          tasks: [
            { id: 'b-d4-read', type: 'read', title: '读题三遍', desc: '第一遍看故事，第二遍圈输入输出和范围，第三遍手动画样例。' },
            { id: 'b-d4-brute', type: 'read', title: '先写一个暴力想法', desc: '哪怕会超时也没关系，先确认自己真的理解了题目。' }
          ]
        },
        {
          day: 5,
          title: '热身复盘',
          tasks: [
            { id: 'b-d5-review', type: 'review', title: '从空白重写热身练习', desc: '重写输入输出、数组遍历、求最大值；写完点运行确认能跑。' },
            { id: 'b-d5-plan', type: 'read', title: '浏览第 1 周任务', desc: '先知道下一周要学什么，不要求现在就会。' }
          ]
        }
      ]
    },
    {
      id: 'week1',
      name: '第 1 周',
      theme: '数组、字符串、排序、哈希、滑动窗口',
      goal: '把简单题做顺，建立信心；能默写滑动窗口模板。',
      knowledge: [
        { name: '时间复杂度 / 空间复杂度', desc: '知道 O(1)、O(n)、O(n log n)、O(n²) 大概多快，能估算代码会不会超时。' },
        { name: '数组与字符串遍历', desc: '下标、边界、字符处理、String / StringBuilder 常用方法。' },
        { name: '排序', desc: 'Arrays.sort、按题意排序、排序后贪心。' },
        { name: 'HashMap / HashSet', desc: '计数、去重、快速查找某个值是否出现过。' },
        { name: '滑动窗口 / 双指针', desc: '维护一段连续区间，左右指针只前进不回头。' },
        { name: '贪心入门', desc: '每一步选当前最优；常和排序一起使用。' }
      ],
      guide: {
        learn: '先看术语菜单里的「时间复杂度」「空间复杂度」，再把简单题按“遍历 + 计数 + 排序”的模板做一遍。每个模板至少手写两次。',
        understand: '把变量当成表格里的格子，手动画数组或字符串的变化；滑动窗口要画出 left、right 两个指针怎么移动。',
        analyze: '先看数据范围：n ≤ 10⁵ 时不要想 O(n²)；看到“连续区间、最长、最短”优先想滑动窗口；看到“选 k 个最大/最小”优先想排序或贪心。'
      },
      days: [
        {
          day: 1,
          title: '打基础：复杂度 + 字符串 + 排序',
          tasks: [
            { id: 'w1d1-terms', type: 'glossary', term: 'time-complexity', title: '看术语：时间复杂度', desc: '先搞懂 O(1)、O(n)、O(n log n)、O(n²) 的区别。' },
            { id: 'w1d1-43', type: 'problem', problemId: 'char-count', title: '43 计算某字符出现次数', desc: '字符串遍历 + 大小写处理。' },
            { id: 'w1d1-31', type: 'problem', problemId: 'od-31-group-string-sort', title: '31 分组字符串排序', desc: '字符串排序，熟悉 Java 字符串常用方法。' }
          ]
        },
        {
          day: 2,
          title: '数组 + 排序 + 哈希统计',
          tasks: [
            { id: 'w1d2-16', type: 'problem', problemId: 'od-16-token-ranking', title: '16 Token消耗排行榜', desc: '数组 + 排序 + 哈希统计。' },
            { id: 'w1d2-19', type: 'problem', problemId: 'od-19-vector-nearest-neighbors', title: '19 特征向量近邻检索', desc: '数组 + 排序 + 距离计算。' }
          ]
        },
        {
          day: 3,
          title: '前缀和 / 数组 + 字符串条件判断',
          tasks: [
            { id: 'w1d3-22', type: 'problem', problemId: 'od-22-server-min-diff-index', title: '22 寻找服务器组的最小差值下标', desc: '数组 + 前缀和入门。' },
            { id: 'w1d3-13', type: 'problem', problemId: 'od-13-text-compression-decode', title: '13 智能文本压缩解码', desc: '字符串 + 条件判断。' }
          ]
        },
        {
          day: 4,
          title: '贪心入门：先看 HJ171 图解，再自己写',
          tasks: [
            { id: 'w1d4-visual', type: 'visual', url: '/visual/hj171.html', title: '看 HJ171 题目过程动画', desc: '9 步看懂教室、通道、计分和选位置。' },
            { id: 'w1d4-code', type: 'visual', url: '/visual/hj171-code.html', title: '看 HJ171 代码逐行执行', desc: '31 步看每一行代码怎么跑、变量怎么变。' },
            { id: 'w1d4-44', type: 'problem', problemId: 'hj171-seat-arrange', title: '44 HJ171 排座椅', desc: '看完图解后关掉页面，自己独立写一遍。' }
          ]
        },
        {
          day: 5,
          title: '滑动窗口模板题',
          tasks: [
            { id: 'w1d5-07', type: 'problem', problemId: 'od-07-stable-window', title: '07 最长稳定监控时段', desc: '滑动窗口 + 频率统计，重点理解左右指针怎么移动。' }
          ]
        },
        {
          day: 6,
          title: '滑动窗口巩固 + HJ174 图解',
          tasks: [
            { id: 'w1d6-23', type: 'problem', problemId: 'od-23-http-log-peak-requests', title: '23 HTTP 访问日志峰值请求数', desc: '滑动窗口 / 双指针。' },
            { id: 'w1d6-visual', type: 'visual', url: '/visual/hj174.html', title: '看 HJ174 题目过程动画', desc: '先看懂交换到最大的贪心过程。' },
            { id: 'w1d6-45', type: 'problem', problemId: 'hj174-swap-to-max', title: '45 HJ174 交换到最大', desc: '自己独立写一遍；贪心 + 双端队列 / 字符串。' }
          ]
        },
        {
          day: 7,
          title: '周末复盘',
          tasks: [
            { id: 'w1d7-review', type: 'review', title: '重写本周错题', desc: '把 07、23、44、45 至少从空白重写一遍。' },
            { id: 'w1d7-34', type: 'problem', problemId: 'od-34-medal-queue', title: '34 世界杯徽章换购', desc: '队列模拟，简单题巩固。' }
          ]
        }
      ]
    },
    {
      id: 'week2',
      name: '第 2 周',
      theme: '前缀和、二分、栈队列、递归、树',
      goal: '看到有序、连续、相邻、层级关系时，能想到对应模板。',
      knowledge: [
        { name: '前缀和', desc: '快速求区间和：sum[r] - sum[l-1]，常和二分、哈希一起用。' },
        { name: '二分查找', desc: '有序数组找值，或“最小可行值”二分答案，每次砍一半。' },
        { name: '栈与队列', desc: '栈后进先出，队列先进先出；用于括号、撤销、排队、BFS。' },
        { name: '递归与调用栈', desc: '大问题拆小问题，必须有终止条件；递归深度影响空间复杂度。' },
        { name: '二叉树遍历', desc: '前序、中序、后序、层序；很多树题都是递归 DFS。' },
        { name: '模拟题', desc: '按题意一步步执行，关键是变量和边界别写错。' }
      ],
      guide: {
        learn: '每学一个模板，先用平台里的简单题跑通，再总结成固定代码骨架；不要只背概念。',
        understand: '递归题画出递归树，栈题画出入栈出栈过程，前缀和题画出前缀数组。',
        analyze: '看到“区间和”想前缀和；看到“有序/最小可行”想二分；看到“相邻匹配/撤销”想栈；看到“树/层级”想递归或 BFS。'
      },
      days: [
        {
          day: 8,
          title: '前缀和 + 二分',
          tasks: [
            { id: 'w2d8-10', type: 'problem', problemId: 'od-10-account-transaction-query', title: '10 账户流水查询', desc: '前缀和 + 二分查找。' }
          ]
        },
        {
          day: 9,
          title: '队列模拟 + 二叉树递归',
          tasks: [
            { id: 'w2d9-28', type: 'problem', problemId: 'od-28-transport-queue-schedule', title: '28 物流运输队列调度优化', desc: '队列模拟。' },
            { id: 'w2d9-25', type: 'problem', problemId: 'od-25-depth-parity-preorder', title: '25 深度奇偶前序筛选', desc: '二叉树递归 / 前序遍历。' }
          ]
        },
        {
          day: 10,
          title: '树的递归 DFS + 分治',
          tasks: [
            { id: 'w2d10-11', type: 'problem', problemId: 'od-11-magic-tree-energy', title: '11 魔法树能量收集', desc: '二叉树递归 DFS。' },
            { id: 'w2d10-04', type: 'problem', problemId: 'od-04-task-sharding', title: '04 AI大模型任务分片', desc: '分治 / 递归 / 前缀和。' }
          ]
        },
        {
          day: 11,
          title: '栈 + 数组 / 位运算',
          tasks: [
            { id: 'w2d11-40', type: 'problem', problemId: 'od-40-warehouse-outbound', title: '40 仓储货物有序出库', desc: '栈 + 贪心。' },
            { id: 'w2d11-38', type: 'problem', problemId: 'od-38-matrix-spiral-binary', title: '38 矩阵螺旋遍历与二进制特征', desc: '数组 + 位运算。' }
          ]
        },
        {
          day: 12,
          title: '位运算 + 模拟贪心',
          tasks: [
            { id: 'w2d12-42', type: 'problem', problemId: 'od-42-sensor-packet-parser', title: '42 嵌入式传感器寄存器数据解析', desc: '位运算 / 编程基础。' },
            { id: 'w2d12-32', type: 'problem', problemId: 'od-32-delivery-route', title: '32 物流配送路线规划', desc: '模拟 + 贪心。' }
          ]
        },
        {
          day: 13,
          title: '模拟 + 二分 / 优先队列',
          tasks: [
            { id: 'w2d13-20', type: 'problem', problemId: 'od-20-truck-loading', title: '20 卡车货物装载', desc: '模拟 + 排序 + 前缀和。' },
            { id: 'w2d13-26', type: 'problem', problemId: 'od-26-port-transport', title: '26 港口运输', desc: '二分 + 优先队列（偏难，先理解）。' }
          ]
        },
        {
          day: 14,
          title: '周末复盘 + 空间复杂度',
          tasks: [
            { id: 'w2d14-space', type: 'glossary', term: 'space-complexity', title: '复习术语：空间复杂度', desc: '理解 O(1)、O(n)、递归栈空间。' },
            { id: 'w2d14-review', type: 'review', title: '重写本周错题 + 整理模板', desc: '前缀和 / 二分 / 栈 / 递归 / 树遍历。' }
          ]
        }
      ]
    },
    {
      id: 'week3',
      name: '第 3 周',
      theme: '图、BFS/DFS、拓扑排序、堆、贪心',
      goal: '看到连通块、最短步数、先后依赖、选最大时能想到对应算法。',
      knowledge: [
        { name: 'BFS / DFS', desc: 'BFS 一层层扩散，适合最短步数；DFS 一条路走到底，适合连通块、遍历所有路径。' },
        { name: '连通块', desc: '从每个没访问过的点出发做 BFS/DFS，标记访问过的点。' },
        { name: '拓扑排序', desc: '有先后依赖的任务排序，用入度和队列，能判断环。' },
        { name: '堆 / 优先队列', desc: '每次取最大或最小，Java 用 PriorityQueue。' },
        { name: '贪心 + 排序', desc: '先按某个规则排序，再依次做局部最优选择。' },
        { name: '图建模', desc: '把地点看成点，把关系看成边，问题就能转成 BFS/DFS/拓扑。' }
      ],
      guide: {
        learn: '先手写 BFS、DFS、拓扑排序三个模板，再用题目套模板；每道图题都先画出点和边。',
        understand: 'BFS 画队列，DFS 画递归树，拓扑排序画入度变化；不要只看代码，要画图。',
        analyze: '求最少步数/最短路径想 BFS；求连通块想 DFS/BFS；有先后依赖想拓扑；反复取最值想堆；选最大 k 个想排序/贪心。'
      },
      days: [
        {
          day: 15,
          title: 'BFS / DFS 入门',
          tasks: [
            { id: 'w3d15-08', type: 'problem', problemId: 'od-08-mine-reserve-analysis', title: '08 矿区储量分析', desc: 'BFS / DFS 求连通块。' },
            { id: 'w3d15-35', type: 'problem', problemId: 'od-35-treasure-hunt', title: '35 小菊的寻宝之旅', desc: 'BFS 求最短路径。' }
          ]
        },
        {
          day: 16,
          title: '拓扑排序 + 数论枚举',
          tasks: [
            { id: 'w3d16-29', type: 'problem', problemId: 'od-29-workflow-path-count', title: '29 小花的AI Workflow设计', desc: '图 + 拓扑排序 + DP。' },
            { id: 'w3d16-37', type: 'problem', problemId: 'od-37-special-number-count', title: '37 统计特殊数字', desc: '数论 / 枚举 / 递归。' }
          ]
        },
        {
          day: 17,
          title: '堆 + 贪心复习',
          tasks: [
            { id: 'w3d17-05', type: 'problem', problemId: 'od-05-code-review-schedule', title: '05 代码检视排班', desc: '排序 + 堆 / 优先队列。' },
            { id: 'w3d17-01', type: 'problem', problemId: 'light-cover', title: '01 路灯覆盖', desc: '排序 + 贪心；二刷应该比第一周轻松很多。' }
          ]
        },
        {
          day: 18,
          title: '综合滑动窗口 + 分治',
          tasks: [
            { id: 'w3d18-02', type: 'problem', problemId: 'od-02-agent-idle-monitor', title: '02 Agent 推理服务器空闲监控', desc: '滑动窗口 / 哈希 / 二分综合。' },
            { id: 'w3d18-27', type: 'problem', problemId: 'od-27-freight-order-inversions', title: '27 货运装载顺序校验', desc: '分治 / 归并排序 / 逆序对（偏难，先理解）。' }
          ]
        },
        {
          day: 19,
          title: '动态规划入门',
          tasks: [
            { id: 'w3d19-41', type: 'problem', problemId: 'od-41-climbing-game', title: '41 少儿爬山闯关积分游戏', desc: '动态规划入门。' },
            { id: 'w3d19-14', type: 'problem', problemId: 'od-14-porcelain-exhibition', title: '14 瓷器展览布展方案', desc: '数组 DP。' }
          ]
        },
        {
          day: 20,
          title: '分治 / 单调结构挑战',
          tasks: [
            { id: 'w3d20-17', type: 'problem', problemId: 'od-17-commit-search', title: '17 代码仓库中的智能提交搜索', desc: '分治 / 搜索 / 单调队列（偏难，先理解）。' }
          ]
        },
        {
          day: 21,
          title: '周末复盘',
          tasks: [
            { id: 'w3d21-compare', type: 'glossary', term: 'complexity-compare', title: '看术语：常见复杂度对比', desc: '记住 O(1) < O(log n) < O(n) < O(n log n) < O(n²)。' },
            { id: 'w3d21-review', type: 'review', title: '重写本周错题 + 整理图/搜索模板', desc: 'BFS / DFS / 拓扑 / 堆 / 贪心。' }
          ]
        }
      ]
    },
    {
      id: 'week4',
      name: '第 4 周',
      theme: '动态规划 + 综合模拟',
      goal: '能独立完成 2 道中等题（90 分钟）；困难题能看懂题解思路。',
      knowledge: [
        { name: '0-1 背包', desc: '每件物品选或不选，倒序更新一维 DP 数组。' },
        { name: '一维 / 二维 DP', desc: '定义状态、写转移方程、确定初始化顺序。' },
        { name: '区间 DP', desc: '状态是区间 [l, r]，按区间长度从小到大计算。' },
        { name: '拓扑 + DP', desc: '在有向无环图上按拓扑顺序递推。' },
        { name: '回溯 / 剪枝', desc: 'DFS 枚举所有方案，提前排除不可能的分支。' },
        { name: '单调栈 / 限时模拟', desc: '单调栈求左右第一个更大/更小；限时模拟训练考试节奏。' }
      ],
      guide: {
        learn: 'DP 先学模板题，再抄一遍状态定义和转移方程，最后独立写；困难题不要硬背代码，只记“状态是什么、怎么转移”。',
        understand: 'DP 一定要画表格，手动填前几行；回溯画搜索树；单调栈画柱状图。',
        analyze: '看到“选或不选、最大收益、方案数”想 DP；看到“所有方案/排列组合”想回溯；看到“左右第一个更大/更小”想单调栈。'
      },
      days: [
        {
          day: 22,
          title: '0-1 背包',
          tasks: [
            { id: 'w4d22-15', type: 'problem', problemId: 'od-15-product-tax', title: '15 商品计税金额计算', desc: '0-1 背包，重点学 DP 状态和转移。', core: true }
          ]
        },
        {
          day: 23,
          title: '区间 DP + 贪心挑战',
          tasks: [
            { id: 'w4d23-33', type: 'problem', problemId: 'od-33-modular-merge', title: '33 模减合并方案数', desc: '区间 DP，先看题解思路。' },
            { id: 'w4d23-36', type: 'problem', problemId: 'od-36-photographer-max-profit', title: '36 自由摄影师的最大收益', desc: '贪心 / DP 挑战题，先理解。' }
          ]
        },
        {
          day: 24,
          title: '图调度 + 拓扑 DP',
          tasks: [
            { id: 'w4d24-06', type: 'problem', problemId: 'od-06-pipeline-scheduling', title: '06 受限并行度的流水线调度', desc: '图 + 拓扑排序 + 调度，先理解。' },
            { id: 'w4d24-21', type: 'problem', problemId: 'od-21-pipeline-shortest-time', title: '21 数据流水线执行任务的最短时间', desc: 'DP + 拓扑排序，先理解。' }
          ]
        },
        {
          day: 25,
          title: '回溯 / 折半搜索',
          tasks: [
            { id: 'w4d25-03', type: 'problem', problemId: 'od-03-team-lineup', title: '03 球队阵容规划', desc: 'DFS + 回溯；先尝试写暴力搜索。' },
            { id: 'w4d25-30', type: 'problem', problemId: 'od-30-ball-toggle', title: '30 社区赢手机比赛', desc: '折半搜索 / 位运算，偏难，先理解。' }
          ]
        },
        {
          day: 26,
          title: '单调栈 + 前缀贪心挑战',
          tasks: [
            { id: 'w4d26-18', type: 'problem', problemId: 'od-18-max-same-rectangle', title: '18 矩阵中最大的同元素矩形面积', desc: '单调栈 / 最大矩形，偏难。' },
            { id: 'w4d26-12', type: 'problem', problemId: 'od-12-moving-sale', title: '12 搬家旧物大出清', desc: '排序 + 前缀和 + 贪心，挑战题。' }
          ]
        },
        {
          day: 27,
          title: '限时模拟',
          tasks: [
            { id: 'w4d27-mock1', type: 'problem', problemId: 'od-07-stable-window', title: '模拟题 1：07 最长稳定监控时段', desc: '限时 45 分钟，独立完成。' },
            { id: 'w4d27-mock2', type: 'problem', problemId: 'od-10-account-transaction-query', title: '模拟题 2：10 账户流水查询', desc: '限时 45 分钟，独立完成。' }
          ]
        },
        {
          day: 28,
          title: '总复盘',
          tasks: [
            { id: 'w4d28-review', type: 'review', title: '总复盘：重做所有错题', desc: '整理模板卡片，列出下一轮困难题清单。' },
            { id: 'w4d28-extra', type: 'review', title: '选看剩余困难题题解', desc: '09 最长连续消息序列、24 订单配送路径规划、39 园区基站节能部署规划：先看懂思路即可。' }
          ]
        }
      ]
    }
  ],
  methods: [
    {
      id: 'how-to-learn',
      name: '怎么学',
      html: `
        <div class="term-hero">
          <div class="term-icon">🧭</div>
          <div>
            <div class="term-tag">方法 · 学习节奏</div>
            <h3>怎么学</h3>
            <p>算法不是“看懂”就会，而是“关掉题解还能写出来”才算会。按固定流程重复练习。</p>
          </div>
        </div>
        <section class="term-section">
          <h4>三轮学习法</h4>
          <ul class="term-list">
            <li><b>第一轮：看懂题意</b> —— 手动画样例，写出暴力思路，哪怕会超时。</li>
            <li><b>第二轮：看关键转折</b> —— 只问题解“为什么想到这个方法”，不要整段抄代码。</li>
            <li><b>第三轮：独立重写</b> —— 关掉题解，从空白开始写，直到通过全部测试点。</li>
          </ul>
          <div class="term-callout">卡住超过 25 分钟就停下来看题解；看完必须合上题解重写。同一道题至少做两遍。</div>
        </section>
        <section class="term-section">
          <h4>每天怎么安排</h4>
          <ul class="term-list">
            <li>先复习昨天的错题和模板，再开始新题。</li>
            <li>新题先自己写，再看题解，再重写。</li>
            <li>每天最多 1～2 道新题，宁少勿滥。</li>
            <li>周日不刷新题，只重写错题、整理模板。</li>
          </ul>
        </section>
      `
    },
    {
      id: 'how-to-understand',
      name: '怎么理解',
      html: `
        <div class="term-hero">
          <div class="term-icon">🧠</div>
          <div>
            <div class="term-tag">方法 · 把题目变简单</div>
            <h3>怎么理解一道题</h3>
            <p>看不懂题，通常不是算法不会，而是没有把题目里的“故事”翻译成“数据和操作”。</p>
          </div>
        </div>
        <section class="term-section">
          <h4>读题三遍</h4>
          <ul class="term-list">
            <li><b>第一遍：</b>知道故事在说什么。</li>
            <li><b>第二遍：</b>圈出输入、输出、数据范围和限制条件。</li>
            <li><b>第三遍：</b>手动画样例，写出每一步变量怎么变。</li>
          </ul>
        </section>
        <section class="term-section">
          <h4>把故事翻译成数据结构</h4>
          <ul class="term-list">
            <li>连续的一段东西 → 数组 / 字符串 / 滑动窗口。</li>
            <li>相邻、配对、出现次数 → 哈希表 / 栈。</li>
            <li>地点和关系 → 图（点 + 边）。</li>
            <li>任务先后依赖 → 有向图 + 拓扑排序。</li>
            <li>选或不选、最大收益 → 动态规划。</li>
          </ul>
        </section>
        <section class="term-section">
          <h4>先写暴力解</h4>
          <div class="term-callout">暴力解是最直接的翻译：把所有可能都试一遍。先写出暴力解，说明你真的理解了题意；然后看它慢在哪里，再想怎么优化。</div>
        </section>
      `
    },
    {
      id: 'how-to-analyze',
      name: '怎么分析',
      html: `
        <div class="term-hero">
          <div class="term-icon">🔎</div>
          <div>
            <div class="term-tag">方法 · 从数据范围反推算法</div>
            <h3>怎么分析一道题</h3>
            <p>拿到题不要直接写代码，先问自己四个问题，再根据数据范围排除不可能的算法。</p>
          </div>
        </div>
        <section class="term-section">
          <h4>四问分析</h4>
          <ul class="term-list">
            <li><b>输入是什么？</b>数组、字符串、矩阵、图，还是任务列表？</li>
            <li><b>输出是什么？</b>一个数、方案、路径，还是最少次数？</li>
            <li><b>暴力怎么做？</b>枚举所有可能，复杂度是多少？</li>
            <li><b>暴力慢在哪？</b>重复计算？区间枚举？查找太慢？能排序、哈希、二分或 DP 吗？</li>
          </ul>
        </section>
        <section class="term-section">
          <h4>用数据范围反推复杂度</h4>
          <div class="term-table-wrap">
            <table class="term-table">
              <thead><tr><th>数据范围</th><th>通常能用的复杂度</th><th>对应思路</th></tr></thead>
              <tbody>
                <tr><td>n ≤ 1000</td><td>O(n²)</td><td>双层循环、简单 DP、枚举</td></tr>
                <tr><td>n ≤ 10⁵</td><td>O(n log n) 或 O(n)</td><td>排序、二分、滑动窗口、哈希、前缀和</td></tr>
                <tr><td>n ≤ 10⁹</td><td>O(log n) 或 O(1)</td><td>数学公式、二分答案、按位处理</td></tr>
              </tbody>
            </table>
          </div>
        </section>
        <section class="term-section">
          <h4>在平台上怎么练</h4>
          <ul class="term-list">
            <li>术语不懂：点顶部「📖 算法术语」查解释和例子。</li>
            <li>题目不会：先看「✦ 图解」动画（HJ171、HJ174 已有）。</li>
            <li>代码不会跑：看「代码逐行执行」，观察每个变量怎么变。</li>
            <li>写代码时：变量后输入 <code>.</code> 会自动提示方法。</li>
            <li>写完先点「运行」自测，再点「提交」看失败测试点的输入和期望输出。</li>
          </ul>
        </section>
      `
    },
    {
      id: 'pattern-table',
      name: '题型反射表',
      html: `
        <div class="term-hero">
          <div class="term-icon">⚡</div>
          <div>
            <div class="term-tag">速查 · 看到什么想到什么</div>
            <h3>题型反射表</h3>
            <p>做题时先对照这张表，把题目关键词翻译成算法方向。</p>
          </div>
        </div>
        <section class="term-section">
          <div class="term-table-wrap">
            <table class="term-table">
              <thead><tr><th>题目特征</th><th>优先想到</th><th>常见做法</th></tr></thead>
              <tbody>
                <tr><td>最少 / 最多、选 k 个</td><td>排序 / 堆 / 贪心</td><td>按某个值排序，选最大或最小</td></tr>
                <tr><td>连续子数组 / 子串、最长 / 最短</td><td>滑动窗口 / 前缀和</td><td>左右指针，或 sum[r] - sum[l-1]</td></tr>
                <tr><td>有序数组、最小可行值</td><td>二分查找 / 二分答案</td><td>每次排除一半</td></tr>
                <tr><td>相邻配对、括号、撤销</td><td>栈 / 哈希表</td><td>后进先出，或记录出现次数</td></tr>
                <tr><td>连通块、最短步数、层序</td><td>BFS / DFS</td><td>队列层序，或递归遍历标记访问</td></tr>
                <tr><td>任务先后依赖、调度</td><td>拓扑排序</td><td>入度为 0 入队，依次删边</td></tr>
                <tr><td>选或不选、最大收益、方案数</td><td>动态规划</td><td>定义状态 + 转移方程</td></tr>
                <tr><td>区间覆盖、合并区间</td><td>排序 + 贪心</td><td>按左端点或右端点排序</td></tr>
                <tr><td>左右第一个更大 / 更小</td><td>单调栈</td><td>维护单调递减 / 递增栈</td></tr>
              </tbody>
            </table>
          </div>
        </section>
      `
    },
    {
      id: 'error-book',
      name: '错题本模板',
      html: `
        <div class="term-hero">
          <div class="term-icon">📝</div>
          <div>
            <div class="term-tag">复盘 · 只记关键</div>
            <h3>错题本模板</h3>
            <p>错题本不是抄题，也不是抄代码，只记“我卡在哪里”和“关键转折”。</p>
          </div>
        </div>
        <section class="term-section">
          <h4>每题只记 4 行</h4>
          <pre class="glossary-code"><code>题目：07 最长稳定监控时段
卡在哪里：不知道窗口什么时候收缩
关键转折：右指针扩张，不满足条件时左指针右移
模板：滑动窗口 + 频率统计
复杂度：时间 O(n)，空间 O(字符集大小)</code></pre>
        </section>
        <section class="term-section">
          <h4>复习节奏</h4>
          <ul class="term-list">
            <li>当天：做完后立刻写 4 行笔记。</li>
            <li>3 天后：只看笔记，从空白重写一遍。</li>
            <li>7 天后：再做一次，能做出来才算真的掌握。</li>
            <li>每周日：只复盘错题本，不盲目刷新题。</li>
          </ul>
        </section>
        <section class="term-section">
          <h4>最小完成标准</h4>
          <div class="term-callout">4 周后：简单题 12 道全部能独立通过；中等题至少独立做出 12～15 道；能默写滑动窗口、前缀和、二分、栈、BFS/DFS、贪心排序、基础 DP 模板。</div>
        </section>
      `
    }
  ]
};
