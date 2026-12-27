window.ALGO_GLOSSARY = {
  categories: [
    {
      id: 'complexity',
      name: '复杂度',
      terms: [
        {
          id: 'time-complexity',
          name: '时间复杂度',
          tag: '重点',
          subtitle: 'Time Complexity · 衡量代码跑得有多快',
          summary: '看代码运行时间随输入规模 n 增长的变化趋势，不是具体跑多少秒。',
          html: `
            <div class="term-hero">
              <div class="term-icon">⏱️</div>
              <div>
                <div class="term-tag">必懂 · 衡量代码快慢</div>
                <h3>时间复杂度 <span>Time Complexity</span></h3>
                <p>时间复杂度表示：当输入规模 n 变大时，代码所需时间大概按什么速度增长。我们通常用大 O 表示法，例如 O(1)、O(n)、O(n log n)、O(n²)。</p>
              </div>
            </div>

            <section class="term-section">
              <h4>大白话解释</h4>
              <p>时间复杂度不是“跑 0.1 秒还是 0.2 秒”，而是回答一个问题：</p>
              <div class="term-callout">输入从 100 个变成 10000 个，代码会慢多少倍？</div>
              <ul class="term-list">
                <li>只做固定一次操作 → <b>O(1)</b>，输入再大也还是那几步。</li>
                <li>看一遍数组 → <b>O(n)</b>，输入翻倍，时间大约也翻倍。</li>
                <li>两层嵌套循环 → <b>O(n²)</b>，输入翻倍，时间大约变 4 倍。</li>
                <li>每次把问题砍一半 → <b>O(log n)</b>，输入翻倍，只多走一步。</li>
              </ul>
            </section>

            <section class="term-section">
              <h4>怎么快速估算</h4>
              <ul class="term-list">
                <li>找循环或递归里<b>执行次数最多</b>的那一行。</li>
                <li>只保留增长最快的项，去掉常数系数：<code>2n + 5</code> 记作 <b>O(n)</b>，<code>n² + 3n</code> 记作 <b>O(n²)</b>。</li>
                <li>两层循环不一定是 O(n²)：如果内层不是跑 n 次，要按实际次数算。</li>
                <li>递归看“递归次数 × 每次递归里的操作数”。</li>
              </ul>
            </section>

            <section class="term-section">
              <h4>常见复杂度与例子</h4>
              <div class="term-table-wrap">
                <table class="term-table">
                  <thead><tr><th>复杂度</th><th>名称</th><th>典型例子</th><th>n = 1000 大概</th></tr></thead>
                  <tbody>
                    <tr><td><b>O(1)</b></td><td>常数级</td><td>数组下标访问 <code>a[i]</code>、交换两个变量</td><td>1 步</td></tr>
                    <tr><td><b>O(log n)</b></td><td>对数级</td><td>二分查找、每次把范围砍一半</td><td>约 10 步</td></tr>
                    <tr><td><b>O(n)</b></td><td>线性级</td><td>一层循环遍历数组、找最大值</td><td>1000 步</td></tr>
                    <tr><td><b>O(n log n)</b></td><td>线性对数级</td><td>归并排序、快速排序平均情况</td><td>约 1 万步</td></tr>
                    <tr><td><b>O(n²)</b></td><td>平方级</td><td>两层嵌套循环、冒泡排序</td><td>约 100 万步</td></tr>
                    <tr><td><b>O(2ⁿ)</b></td><td>指数级</td><td>枚举所有子集、朴素递归</td><td>大到不可接受</td></tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section class="term-section">
              <h4>代码例子</h4>
              <pre class="glossary-code"><code>// O(1)：只做一次固定操作
int x = a[0];

// O(n)：一层循环，循环 n 次
int sum = 0;
for (int i = 0; i &lt; n; i++) {
    sum += a[i];
}

// O(n²)：两层循环，循环 n × n 次
for (int i = 0; i &lt; n; i++) {
    for (int j = 0; j &lt; n; j++) {
        // 每次做 O(1) 的操作
    }
}

// O(log n)：每次把 n 砍一半
while (n &gt; 1) {
    n = n / 2;
}</code></pre>
            </section>

            <section class="term-section">
              <h4>做题时怎么用</h4>
              <div class="term-example">
                <b>HJ171 排座椅：</b>统计 d 对同学需要 O(d)；选 k 个横向位置要 O(k·n)，选 l 个纵向位置要 O(l·m)。所以总时间复杂度是 <code>O(d + k·n + l·m)</code>。题目里 n,m ≤ 1000，算下来最多约 200 万次操作，完全不会超时。
              </div>
              <ul class="term-list">
                <li>n ≤ 10⁵：通常需要 O(n log n) 或更快。</li>
                <li>n ≤ 10³：O(n²) 通常也能过。</li>
                <li>n 到 10⁹：只能想 O(1) 或 O(log n) 的公式 / 二分。</li>
              </ul>
            </section>
          `
        },
        {
          id: 'space-complexity',
          name: '空间复杂度',
          tag: '重点',
          subtitle: 'Space Complexity · 额外占了多少内存',
          summary: '看代码运行过程中额外占用的内存随输入规模 n 增长的趋势。',
          html: `
            <div class="term-hero">
              <div class="term-icon">🧠</div>
              <div>
                <div class="term-tag">必懂 · 衡量额外内存</div>
                <h3>空间复杂度 <span>Space Complexity</span></h3>
                <p>空间复杂度表示：算法运行时，除了输入数据本身之外，额外申请的内存大概有多少。它同样用大 O 表示。</p>
              </div>
            </div>

            <section class="term-section">
              <h4>大白话解释</h4>
              <p>注意两个字：<b>额外</b>。输入数组本来就在那里，不算在你算法的“额外”空间里。</p>
              <div class="term-callout">空间复杂度看的是：你有没有新建数组、哈希表、集合、二维表，或者递归调用栈有多深。</div>
              <ul class="term-list">
                <li>只多用几个临时变量 → <b>O(1)</b> 额外空间。</li>
                <li>新建一个长度 n 的数组 / 哈希表存 n 个元素 → <b>O(n)</b>。</li>
                <li>新建一个 n × n 的二维数组 → <b>O(n²)</b>。</li>
                <li>递归算法还要算调用栈：递归深度是 h，栈空间就是 <b>O(h)</b>。</li>
              </ul>
            </section>

            <section class="term-section">
              <h4>常见空间复杂度与例子</h4>
              <div class="term-table-wrap">
                <table class="term-table">
                  <thead><tr><th>空间复杂度</th><th>典型例子</th></tr></thead>
                  <tbody>
                    <tr><td><b>O(1)</b></td><td>只用几个变量、原地交换 <code>a[i]</code> 和 <code>a[j]</code></td></tr>
                    <tr><td><b>O(n)</b></td><td>新建长度 n 的数组 <code>new int[n]</code>、哈希表存 n 个元素</td></tr>
                    <tr><td><b>O(n²)</b></td><td>新建 n × n 的二维数组 <code>new int[n][n]</code>、矩阵</td></tr>
                    <tr><td><b>O(log n)</b></td><td>二分查找的递归写法（递归深度约 log n）</td></tr>
                    <tr><td><b>O(n)</b></td><td>递归遍历链表的调用栈（递归深度 n）</td></tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section class="term-section">
              <h4>代码例子</h4>
              <pre class="glossary-code"><code>// O(1)：只多用几个变量
int tmp = a[i];
a[i] = a[j];
a[j] = tmp;

// O(n)：新建了一个长度 n 的数组
int[] copy = new int[n];

// O(n²)：新建了一个 n × n 的二维数组
int[][] grid = new int[n][n];

// 递归：空间复杂度主要看递归深度
void dfs(int u) {
    if (u == n) return;
    dfs(u + 1);
}</code></pre>
            </section>

            <section class="term-section">
              <h4>时间换空间 / 空间换时间</h4>
              <p>很多算法优化，本质上就是拿空间换时间，或者拿时间换空间：</p>
              <div class="term-table-wrap">
                <table class="term-table">
                  <thead><tr><th>写法</th><th>时间复杂度</th><th>额外空间复杂度</th></tr></thead>
                  <tbody>
                    <tr><td>两数之和：两层暴力循环</td><td>O(n²)</td><td>O(1)</td></tr>
                    <tr><td>两数之和：用哈希表记录出现过的数</td><td>O(n)</td><td>O(n)</td></tr>
                    <tr><td>HJ171 排座椅：用 row、col 计数数组</td><td>O(d + k·n + l·m)</td><td>O(n + m)</td></tr>
                  </tbody>
                </table>
              </div>
              <div class="term-example">
                <b>HJ171 例子：</b>程序新建了 <code>row[n+1]</code> 和 <code>col[m+1]</code> 两个计数数组，所以额外空间是 O(n + m)。换来的是：每对同学只看一次就能统计完成，不用反复扫描。
              </div>
            </section>

            <section class="term-section">
              <h4>容易搞错的点</h4>
              <ul class="term-list">
                <li>输入数组本身不算额外空间；但如果你复制了一份，就要算 O(n)。</li>
                <li>返回结果通常不算额外空间；如果中途新建了结果数组，通常要算。</li>
                <li>递归不是“不占空间”，每次调用都会占一层调用栈。</li>
              </ul>
            </section>
          `
        },
        {
          id: 'complexity-compare',
          name: '常见复杂度对比',
          tag: '速查',
          subtitle: 'O(1)、O(log n)、O(n)、O(n log n)、O(n²) 谁更快？',
          summary: '用一张表看清不同复杂度在输入变大时的差距。',
          html: `
            <div class="term-hero">
              <div class="term-icon">📈</div>
              <div>
                <div class="term-tag">速查表 · 一眼看懂差距</div>
                <h3>常见复杂度对比</h3>
                <p>复杂度越低，输入变大时代码越轻松。下面用不同输入规模直观对比一下操作次数。</p>
              </div>
            </div>

            <section class="term-section">
              <h4>增长速度对比</h4>
              <div class="term-table-wrap">
                <table class="term-table">
                  <thead><tr><th>复杂度</th><th>n = 10</th><th>n = 1000</th><th>n = 100000</th></tr></thead>
                  <tbody>
                    <tr><td><b>O(1)</b></td><td>1</td><td>1</td><td>1</td></tr>
                    <tr><td><b>O(log n)</b></td><td>约 3</td><td>约 10</td><td>约 17</td></tr>
                    <tr><td><b>O(n)</b></td><td>10</td><td>1,000</td><td>100,000</td></tr>
                    <tr><td><b>O(n log n)</b></td><td>约 33</td><td>约 10,000</td><td>约 1,700,000</td></tr>
                    <tr><td><b>O(n²)</b></td><td>100</td><td>1,000,000</td><td>10,000,000,000</td></tr>
                    <tr><td><b>O(2ⁿ)</b></td><td>1,024</td><td>大到无法计算</td><td>大到无法计算</td></tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section class="term-section">
              <h4>从小到大排序</h4>
              <div class="term-callout complexity-order">
                O(1) &lt; O(log n) &lt; O(n) &lt; O(n log n) &lt; O(n²) &lt; O(2ⁿ) &lt; O(n!)
              </div>
              <p>所以当题目数据范围到 10⁵ 时，O(n²) 一般会超时，要优先想 O(n log n) 或 O(n) 的做法。</p>
            </section>
          `
        }
      ]
    },
    {
      id: 'thinking',
      name: '算法思想',
      terms: [
        {
          id: 'greedy',
          name: '贪心',
          tag: '常见',
          subtitle: 'Greedy · 每一步都选当前最好的',
          summary: '每一步都做当前看起来最优的选择，希望最终得到全局最优。',
          html: `
            <div class="term-hero">
              <div class="term-icon">🎯</div>
              <div>
                <div class="term-tag">算法思想 · 每一步都选当前最优</div>
                <h3>贪心 <span>Greedy</span></h3>
                <p>贪心就是：在每一步都选择“当前看起来最好”的方案，并且做出选择后不再回头修改。</p>
              </div>
            </div>
            <section class="term-section">
              <h4>例子</h4>
              <div class="term-example"><b>HJ171 排座椅：</b>每道行间缝隙都有一个“能隔开几对同学”的分数。要选 k 条横向通道，最直观的想法就是：每次都选当前分数最高的缝隙。因为每条缝隙之间互不影响，选最高的 k 个一定最好。</div>
              <div class="term-example"><b>找零钱：</b>面额为 10、5、1，要凑 16 元，贪心会先拿 10，再拿 5，再拿 1，共 3 张。对这套面额是最优的；但如果面额是 10、6、1，贪心凑 12 元会拿 10+1+1（3 张），而最优是 6+6（2 张）——所以贪心不是永远对。</div>
            </section>
            <section class="term-section">
              <h4>什么时候能放心用贪心</h4>
              <ul class="term-list">
                <li>当前选择不会影响之前的结果。</li>
                <li>局部最优能推出全局最优（通常需要交换论证 / 反证法）。</li>
                <li>常见关键词：最少数量、最多数量、每次选最大 / 最小。</li>
              </ul>
            </section>
          `
        },
        {
          id: 'binary-search',
          name: '二分查找',
          tag: '高频',
          subtitle: 'Binary Search · 每次排除一半',
          summary: '在有序数据中每次看中间，排除一半，时间复杂度 O(log n)。',
          html: `
            <div class="term-hero">
              <div class="term-icon">🔍</div>
              <div>
                <div class="term-tag">高频 · 每次砍一半</div>
                <h3>二分查找 <span>Binary Search</span></h3>
                <p>在<b>有序</b>数组里找目标值：每次看中间元素，比目标大就去左边，比目标小就去右边，一次排除一半。</p>
              </div>
            </div>
            <section class="term-section">
              <h4>为什么快</h4>
              <div class="term-callout">长度 n 每次除以 2，最多约 log₂n 次就缩小到 1。所以时间复杂度是 <b>O(log n)</b>，空间复杂度 O(1)（循环写法）。</div>
            </section>
            <section class="term-section">
              <h4>代码例子</h4>
              <pre class="glossary-code"><code>int left = 0, right = n - 1;
while (left &lt;= right) {
    int mid = (left + right) / 2;
    if (a[mid] == target) return mid;
    if (a[mid] &lt; target) left = mid + 1;
    else right = mid - 1;
}
return -1;</code></pre>
            </section>
            <section class="term-section">
              <h4>前提</h4>
              <ul class="term-list">
                <li>数据必须<b>有序</b>，或者答案具有单调性（能判断“大了还是小了”）。</li>
                <li>也常用于“二分答案”：比如求最小可行半径、最小速度。</li>
              </ul>
            </section>
          `
        },
        {
          id: 'two-pointers',
          name: '双指针 / 滑动窗口',
          tag: '高频',
          subtitle: 'Two Pointers / Sliding Window',
          summary: '用两个下标控制左右边界，避免两层循环，常把 O(n²) 优化成 O(n)。',
          html: `
            <div class="term-hero">
              <div class="term-icon">👉👈</div>
              <div>
                <div class="term-tag">高频 · 区间扫描</div>
                <h3>双指针 / 滑动窗口</h3>
                <p>双指针是用两个下标同时移动来处理数组或字符串；滑动窗口是双指针的一种，专门维护一个“连续区间”。</p>
              </div>
            </div>
            <section class="term-section">
              <h4>例子</h4>
              <div class="term-example"><b>最长稳定监控时段（HJ 七题）：</b>维护窗口 [left, right]，左边表示当前区间左端，右边不断向右走；当窗口里不同字符超过限制时，就把 left 往右移，直到重新满足条件。每个元素最多被左右指针各访问一次，所以时间复杂度 O(n)。</div>
              <div class="term-example"><b>有序数组两数之和：</b>left 指向最左，right 指向最右；和太大就 right--，和太小就 left++，O(n) 找到答案。</div>
            </section>
            <section class="term-section">
              <h4>特征</h4>
              <ul class="term-list">
                <li>题目出现“连续子数组 / 连续子串 / 最长 / 最短”。</li>
                <li>暴力是两层循环枚举区间，双指针通过“右指针前进、左指针收缩”避免回头。</li>
                <li>通常时间 O(n)，额外空间 O(1) 或 O(字符集大小)。</li>
              </ul>
            </section>
          `
        },
        {
          id: 'recursion',
          name: '递归',
          tag: '基础',
          subtitle: 'Recursion · 自己调用自己',
          summary: '把大问题变成同样的小问题，直到到达终止条件。',
          html: `
            <div class="term-hero">
              <div class="term-icon">🪆</div>
              <div>
                <div class="term-tag">基础 · 自己调用自己</div>
                <h3>递归 <span>Recursion</span></h3>
                <p>递归就是函数在内部调用自己，把大问题拆成更小的问题，直到遇到<b>终止条件</b>。</p>
              </div>
            </div>
            <section class="term-section">
              <h4>例子</h4>
              <pre class="glossary-code"><code>// 求阶乘 n!
int fact(int n) {
    if (n == 1) return 1;      // 终止条件
    return n * fact(n - 1);    // 拆成更小的问题
}</code></pre>
              <ul class="term-list">
                <li>阶乘递归深度是 n，时间复杂度 O(n)，空间复杂度 O(n)（调用栈）。</li>
                <li>递归一定要有终止条件，否则会无限调用导致栈溢出。</li>
              </ul>
            </section>
          `
        },
        {
          id: 'dp',
          name: '动态规划',
          tag: '进阶',
          subtitle: 'Dynamic Programming · 记住子问题答案',
          summary: '把大问题拆成子问题，并保存子问题的答案，避免重复计算。',
          html: `
            <div class="term-hero">
              <div class="term-icon">🧩</div>
              <div>
                <div class="term-tag">进阶 · 拆子问题 + 记答案</div>
                <h3>动态规划 <span>Dynamic Programming</span></h3>
                <p>当一个问题可以拆成重复的子问题，并且大问题答案能由小问题答案推出来时，可以用 DP：用一个数组/表保存子问题答案。</p>
              </div>
            </div>
            <section class="term-section">
              <h4>例子：爬楼梯</h4>
              <p>每次可以走 1 级或 2 级台阶，走到第 n 级有多少种走法？</p>
              <div class="term-callout">走到第 i 级，可以从 i-1 级走 1 步，或从 i-2 级走 2 步：<br><code>dp[i] = dp[i-1] + dp[i-2]</code></div>
              <pre class="glossary-code"><code>int[] dp = new int[n + 1];
dp[0] = 1;
dp[1] = 1;
for (int i = 2; i &lt;= n; i++) {
    dp[i] = dp[i - 1] + dp[i - 2];
}
return dp[n];</code></pre>
              <ul class="term-list">
                <li>用数组保存答案，时间 O(n)，空间 O(n)；若只保留前两项可优化到 O(1) 空间。</li>
                <li>关键：找到“状态”和“转移方程”。</li>
              </ul>
            </section>
          `
        }
      ]
    },
    {
      id: 'structures',
      name: '数据结构',
      terms: [
        {
          id: 'hash-table',
          name: '哈希表',
          tag: '高频',
          subtitle: 'Hash Table / HashMap · 按 key 快速查找',
          summary: '用键值对存数据，平均 O(1) 就能查到某个 key 对应的值。',
          html: `
            <div class="term-hero">
              <div class="term-icon">🗂️</div>
              <div>
                <div class="term-tag">高频 · 按键快速查找</div>
                <h3>哈希表 <span>Hash Table / HashMap</span></h3>
                <p>哈希表用“键 → 值”的方式存数据。给一个 key，平均 O(1) 就能找到对应的 value。</p>
              </div>
            </div>
            <section class="term-section">
              <h4>例子</h4>
              <div class="term-example"><b>统计次数：</b>遍历数组，用 <code>map.put(x, map.getOrDefault(x, 0) + 1)</code> 统计每个数出现次数，一次遍历完成，时间 O(n)，额外空间 O(n)。</div>
              <div class="term-example"><b>两数之和：</b>遍历到 x 时，查哈希表里有没有 target - x。有就找到答案；没有就把 x 存进去。时间从 O(n²) 降到 O(n)。</div>
            </section>
            <section class="term-section">
              <h4>Java 常用写法</h4>
              <pre class="glossary-code"><code>Map&lt;Integer, Integer&gt; count = new HashMap&lt;&gt;();
for (int x : nums) {
    count.put(x, count.getOrDefault(x, 0) + 1);
}

Set&lt;Integer&gt; seen = new HashSet&lt;&gt;();
seen.add(x);
if (seen.contains(x)) { ... }</code></pre>
            </section>
          `
        },
        {
          id: 'stack-queue',
          name: '栈与队列',
          tag: '基础',
          subtitle: 'Stack & Queue',
          summary: '栈是后进先出，队列是先进先出。',
          html: `
            <div class="term-hero">
              <div class="term-icon">🥞</div>
              <div>
                <div class="term-tag">基础 · 两种受限的线性表</div>
                <h3>栈与队列 <span>Stack &amp; Queue</span></h3>
                <p><b>栈</b>像一摞盘子：最后放上去的最先拿走（后进先出 LIFO）。<br><b>队列</b>像排队：先来的先处理（先进先出 FIFO）。</p>
              </div>
            </div>
            <section class="term-section">
              <h4>什么时候用</h4>
              <ul class="term-list">
                <li><b>栈：</b>括号匹配、撤销操作、单调栈、表达式计算、深度优先搜索。</li>
                <li><b>队列：</b>广度优先搜索 BFS、任务排队、滑动窗口。</li>
                <li>Java 中栈可用 <code>Deque&lt;Integer&gt; stack = new ArrayDeque&lt;&gt;()</code>，队列可用 <code>Queue&lt;Integer&gt; q = new LinkedList&lt;&gt;()</code>。</li>
              </ul>
            </section>
          `
        },
        {
          id: 'dfs-bfs',
          name: 'DFS 与 BFS',
          tag: '图论',
          subtitle: '深度优先 / 广度优先搜索',
          summary: 'DFS 一条路走到底再回头，BFS 一层一层往外扩。',
          html: `
            <div class="term-hero">
              <div class="term-icon">🕸️</div>
              <div>
                <div class="term-tag">图与树 · 搜索方式</div>
                <h3>DFS 与 BFS</h3>
                <p><b>DFS（深度优先搜索）：</b>沿着一条路一直走，走不通再退回来换路。<br><b>BFS（广度优先搜索）：</b>从起点开始，先访问距离 1 的所有点，再访问距离 2 的点。</p>
              </div>
            </div>
            <section class="term-section">
              <h4>怎么选</h4>
              <ul class="term-list">
                <li><b>DFS：</b>适合遍历所有路径、连通块、回溯、找“是否存在”。通常用递归 + 标记访问。</li>
                <li><b>BFS：</b>适合求“最少步数 / 最短路径”（每条边权重相同）。通常用队列。</li>
                <li>两者时间都是 O(节点数 + 边数)，空间取决于递归深度或队列大小。</li>
              </ul>
            </section>
          `
        }
      ]
    }
  ]
};
