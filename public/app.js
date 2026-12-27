(() => {
  'use strict';

  const STORAGE = {
    lang: 'nc_local_lang_v1',
    solved: 'nc_local_solved_v1',
    lastProblem: 'nc_local_last_problem_v1',
    code: (problemId, language) => `nc_local_code_v1:${problemId}:${language}`,
    input: (problemId) => `nc_local_input_v1:${problemId}`
  };

  const LANG_META = {
    java: { label: 'Java', fileName: 'Main.java', badge: 'JAVA', monaco: 'java' },
    python: { label: 'Python', fileName: 'solution.py', badge: 'PY', monaco: 'python' },
    javascript: { label: 'JavaScript', fileName: 'solution.js', badge: 'JS', monaco: 'javascript' }
  };

  const DIFF_CLASS = {
    '简单': 'easy',
    '中等': 'medium',
    '困难': 'hard'
  };

  const STATUS_TEXT = {
    AC: '通过',
    WA: '答案错误',
    TLE: '运行超时',
    RE: '运行时错误',
    CE: '编译错误',
    OLE: '输出超限',
    SE: '系统错误',
    OK: '运行成功'
  };

  const STATUS_ICON = {
    AC: '✓',
    OK: '✓',
    WA: '✕',
    TLE: '◷',
    RE: '✕',
    CE: '✕',
    OLE: '!',
    SE: '!'
  };

  const state = {
    problems: [],
    currentId: null,
    problem: null,
    language: 'java',
    tab: 'desc',
    consoleTab: 'result',
    running: false,
    search: ''
  };

  const el = {
    problemList: document.getElementById('problem-list'),
    problemCount: document.getElementById('problem-count'),
    problemSearch: document.getElementById('problem-search'),
    progressText: document.getElementById('progress-text'),
    progressFill: document.getElementById('progress-fill'),
    statementBody: document.getElementById('statement-body'),
    languageSelect: document.getElementById('language-select'),
    fileBadge: document.getElementById('file-badge'),
    fileName: document.getElementById('file-name'),
    statusFile: document.getElementById('status-file'),
    cursorPos: document.getElementById('cursor-pos'),
    syntaxStatus: document.getElementById('syntax-status'),
    syntaxText: document.getElementById('syntax-text'),
    editorHost: document.getElementById('editor'),
    editorLoading: document.getElementById('editor-loading'),
    customInput: document.getElementById('custom-input'),
    consoleResult: document.getElementById('console-result'),
    consoleInput: document.getElementById('console-input'),
    btnRun: document.getElementById('btn-run'),
    btnSubmit: document.getElementById('btn-submit'),
    btnResetCode: document.getElementById('btn-reset-code'),
    btnCopyCode: document.getElementById('btn-copy-code'),
    btnFillSample: document.getElementById('btn-fill-sample'),
    btnClearProgress: document.getElementById('btn-clear-progress'),
    btnGlossary: document.getElementById('btn-glossary'),
    glossaryModal: document.getElementById('glossary-modal'),
    glossaryNav: document.getElementById('glossary-nav'),
    glossaryContent: document.getElementById('glossary-content'),
    btnCloseGlossary: document.getElementById('btn-close-glossary'),
    toast: document.getElementById('toast')
  };

  let editor = null;
  let monacoApi = null;
  let editorReady = false;
  let suppressEditorEvents = false;

  let checkTimer = null;
  let checkSeq = 0;
  let checkAbort = null;
  let lastDiagnostics = [];
  let glossaryTermId = 'time-complexity';

  let toastTimer = null;

  function getStorage(key, fallback = null) {
    try {
      const value = localStorage.getItem(key);
      return value === null ? fallback : value;
    } catch (_) {
      return fallback;
    }
  }

  function setStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (_) {}
  }

  function removeStorage(key) {
    try {
      localStorage.removeItem(key);
    } catch (_) {}
  }

  function getSolved() {
    try {
      const data = JSON.parse(localStorage.getItem(STORAGE.solved) || '{}');
      return data && typeof data === 'object' ? data : {};
    } catch (_) {
      return {};
    }
  }

  function saveSolved(map) {
    setStorage(STORAGE.solved, JSON.stringify(map));
  }

  function esc(value) {
    return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1700);
  }

  const APP_BASE = window.__APP_BASE__ || '/';

  function resolveUrl(path) {
    return APP_BASE + String(path || '').replace(/^\/+/, '');
  }

  async function api(url, options) {
    const res = await fetch(resolveUrl(url), options);
    let data = null;
    try {
      data = await res.json();
    } catch (_) {
      throw new Error('服务返回了无法解析的内容');
    }
    if (!res.ok) {
      throw new Error((data && data.error) || `请求失败（${res.status}）`);
    }
    return data;
  }

  function postJson(url, body) {
    return api(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
  }

  async function copyText(text, okMessage = '已复制到剪贴板') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMessage);
    } catch (_) {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.style.position = 'fixed';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.select();
      try {
        document.execCommand('copy');
        showToast(okMessage);
      } catch (_) {
        showToast('复制失败，请手动选择复制');
      }
      helper.remove();
    }
  }

  /* ---------- 算法术语菜单 ---------- */

  function getGlossaryTerms() {
    const data = window.ALGO_GLOSSARY;
    if (!data || !Array.isArray(data.categories)) return [];
    const list = [];
    data.categories.forEach((category) => {
      (category.terms || []).forEach((term) => list.push(term));
    });
    return list;
  }

  function renderGlossaryNav(activeId) {
    const data = window.ALGO_GLOSSARY;
    if (!data || !el.glossaryNav) return;

    el.glossaryNav.innerHTML = (data.categories || []).map((category) => `
      <div class="glossary-nav-group">
        <div class="glossary-nav-title">${esc(category.name)}</div>
        ${(category.terms || []).map((term) => `
          <button type="button" class="glossary-nav-item ${term.id === activeId ? 'active' : ''}" data-glossary-term="${esc(term.id)}">
            <span>${esc(term.name)}</span>
            ${term.tag ? `<span class="glossary-nav-tag">${esc(term.tag)}</span>` : ''}
          </button>`).join('')}
      </div>`).join('');
  }

  function showGlossaryTerm(termId) {
    const terms = getGlossaryTerms();
    if (!terms.length) {
      el.glossaryContent.innerHTML = '<div class="empty-state">术语数据未加载。</div>';
      return;
    }
    const term = terms.find((item) => item.id === termId) || terms[0];
    glossaryTermId = term.id;
    renderGlossaryNav(term.id);
    el.glossaryContent.innerHTML = term.html || '';
    el.glossaryContent.scrollTop = 0;
  }

  function openGlossary() {
    if (!el.glossaryModal) return;
    el.glossaryModal.classList.remove('hidden');
    document.body.classList.add('glossary-open');
    showGlossaryTerm(glossaryTermId);
    setTimeout(() => {
      if (el.btnCloseGlossary) el.btnCloseGlossary.focus();
    }, 30);
  }

  function closeGlossary() {
    if (!el.glossaryModal || el.glossaryModal.classList.contains('hidden')) return;
    el.glossaryModal.classList.add('hidden');
    document.body.classList.remove('glossary-open');
    if (el.btnGlossary) el.btnGlossary.focus();
  }

  /* ---------- 题目列表与进度 ---------- */

  function updateProgress() {
    const solved = getSolved();
    const total = state.problems.length;
    const done = state.problems.filter((p) => solved[p.id]).length;
    el.progressText.textContent = `${done} / ${total}`;
    el.progressFill.style.width = total ? `${Math.round((done / total) * 100)}%` : '0%';
  }

  function renderProblemList() {
    if (!state.problems.length) {
      el.problemList.innerHTML = '<div class="sidebar-loading">暂无题目，请在 data/problems 中添加题目 JSON。</div>';
      updateProgress();
      return;
    }

    const query = state.search.trim().toLowerCase();
    const problems = query
      ? state.problems.filter((p) => {
          const title = String(p.title || '').toLowerCase();
          const tags = (p.tags || []).join(' ').toLowerCase();
          return title.includes(query) || tags.includes(query);
        })
      : state.problems;

    if (!problems.length) {
      el.problemList.innerHTML = '<div class="sidebar-loading">没有匹配的题目。</div>';
      updateProgress();
      return;
    }

    const solved = getSolved();
    el.problemList.innerHTML = problems.map((p) => {
      const diffClass = DIFF_CLASS[p.difficulty] || 'medium';
      const tags = (p.tags || []).map((tag) => `<span class="tag">${esc(tag)}</span>`).join('');
      const visualTag = p.hasVisual ? '<span class="tag tag-visual">✦ 图解</span>' : '';
      const order = String(p.order ?? '').padStart(2, '0');
      const check = solved[p.id] ? '<span class="solved-dot" title="已通过">✓</span>' : '';
      return `
        <button class="problem-item ${p.id === state.currentId ? 'active' : ''}" data-id="${esc(p.id)}" type="button">
          <div class="problem-item-top">
            <span class="problem-index">${esc(order)}</span>
            <span class="problem-name">${esc(p.title)}</span>
            ${check}
          </div>
          <div class="problem-meta">
            <span class="diff-pill ${diffClass}">${esc(p.difficulty || '中等')}</span>
            ${visualTag}
            ${tags}
          </div>
        </button>`;
    }).join('');

    updateProgress();
  }

  /* ---------- 题面 / 题解 ---------- */

  function renderProblemStatement() {
    const p = state.problem;
    if (!p) return;

    const diffClass = DIFF_CLASS[p.difficulty] || 'medium';
    const tags = (p.tags || []).map((tag) => `<span class="tag">${esc(tag)}</span>`).join('');
    const timeLimit = p.timeLimit ? `${(p.timeLimit / 1000).toFixed(p.timeLimit % 1000 === 0 ? 0 : 1)} 秒` : '3 秒';
    const notesHtml = (p.notes && p.notes.length)
      ? `<section class="stmt-section">
           <h2>注意</h2>
           <ol class="stmt-list notes-list">${p.notes.map((item) => `<li>${esc(item)}</li>`).join('')}</ol>
         </section>`
      : '';

    el.statementBody.innerHTML = `
      <div class="problem-head">
        <div class="problem-title-row">
          <h1>${esc(p.title)}</h1>
          <span class="diff-pill ${diffClass}">${esc(p.difficulty || '中等')}</span>
        </div>
        <div class="problem-meta-row">
          <div class="tag-list">${tags}</div>
          <span class="meta-item">时间限制：${esc(timeLimit)}</span>
          <span class="meta-item">测试点：${p.testCount || 0}</span>
        </div>
        ${p.source ? `<div class="source-line">来源：${esc(p.source)}</div>` : ''}
      </div>

      <section class="stmt-section">
        <h2>题目描述</h2>
        ${(p.description || []).map((text) => `<p>${esc(text)}</p>`).join('')}
      </section>

      <section class="stmt-section">
        <h2>输入描述</h2>
        <ul class="stmt-list">${(p.inputDesc || []).map((text) => `<li>${esc(text)}</li>`).join('')}</ul>
      </section>

      <section class="stmt-section">
        <h2>输出描述</h2>
        ${(p.outputDesc || []).map((text) => `<p>${esc(text)}</p>`).join('')}
      </section>

      ${notesHtml}

      <section class="stmt-section">
        <h2>示例</h2>
        ${(p.examples || []).map((example, index) => renderExample(example, index)).join('')}
      </section>

      <section class="stmt-section">
        <h2>本地判题说明</h2>
        <div class="callout">
          <div><b>运行：</b>使用「自测输入」中的内容作为标准输入，只运行一次，适合调试。</div>
          <div><b>提交：</b>依次运行全部 ${p.testCount || 0} 组测试点；比较输出时忽略行尾空格和末尾换行。</div>
          <div><b>语法检查：</b>停止输入片刻后自动检查 Java / Python / JavaScript 语法，并在行内用红色波浪线标记错误。</div>
          <div><b>语言：</b>Java 21 / Python 3.11 / JavaScript（Node.js），在编辑器上方切换。</div>
          <div><b>快捷键：</b>Ctrl + Enter 运行；Ctrl + Shift + Enter 提交。</div>
        </div>
      </section>
    `;
    el.statementBody.scrollTop = 0;
  }

  function renderExample(example, index) {
    const input = example.input ?? '';
    const output = example.output ?? '';
    return `
      <div class="example-card">
        <div class="example-head"><span>示例 ${index + 1}</span></div>
        <div class="example-grid">
          <div class="io-block">
            <div class="io-label">
              <span>输入</span>
              <button class="copy-btn" type="button" data-copy="${encodeURIComponent(input)}">复制</button>
            </div>
            <pre>${esc(input)}</pre>
          </div>
          <div class="io-block">
            <div class="io-label">
              <span>输出</span>
              <button class="copy-btn" type="button" data-copy="${encodeURIComponent(output)}">复制</button>
            </div>
            <pre>${esc(output)}</pre>
          </div>
        </div>
        ${example.explanation ? `<div class="example-note"><b>说明：</b>${esc(example.explanation)}</div>` : ''}
      </div>`;
  }

  function renderSolution() {
    const p = state.problem;
    if (!p || !p.solution) {
      el.statementBody.innerHTML = '<div class="empty-state">这道题暂时没有配置题解。</div>';
      return;
    }

    const sol = p.solution;
    const codeMap = sol.code || {};
    const availableLangs = Object.keys(codeMap).filter((key) => codeMap[key]);
    const hasCurrentLang = Boolean(codeMap[state.language]);
    const codeLang = hasCurrentLang ? state.language : (availableLangs[0] || 'java');
    const code = codeMap[codeLang] || '';
    const visual = p.visual;
    const codeVisual = visual && Array.isArray(visual.items)
      ? (visual.items.find((item) => /代码/.test(item.title || '')) || visual.items[0])
      : null;

    el.statementBody.innerHTML = `
      <div class="solution-head">
        <h1>${esc(p.title)} · 题解</h1>
        <span class="solution-badge">参考思路</span>
      </div>

      ${codeVisual ? `
        <a class="visual-inline-link" href="${esc(resolveUrl(codeVisual.url))}" target="_blank" rel="noopener">
          <span class="visual-inline-icon">✦</span>
          <span>
            <b>配合代码逐行执行动画一起看</b>
            <small>${esc(codeVisual.badge ? `${codeVisual.badge} · 看每一行代码怎么跑、变量怎么变` : '看每一行代码怎么跑、变量怎么变')} →</small>
          </span>
        </a>` : ''}

      <section class="stmt-section">
        <h2>${esc(sol.title || '解题思路')}</h2>
        <ul class="stmt-list">${(sol.approach || []).map((text) => `<li>${esc(text)}</li>`).join('')}</ul>
      </section>

      <section class="stmt-section">
        <h2>参考代码（${esc(LANG_META[codeLang]?.label || codeLang)}）</h2>
        <div class="code-card">
          <div class="code-card-head">
            <span>${esc(LANG_META[codeLang]?.fileName || codeLang)}</span>
            <button class="copy-btn" type="button" data-copy="${encodeURIComponent(code)}">复制代码</button>
          </div>
          <pre class="code-block">${esc(code)}</pre>
        </div>
      </section>
    `;
    el.statementBody.scrollTop = 0;
  }

  function renderVisual() {
    const p = state.problem;
    const visual = p && p.visual;
    if (!visual) {
      el.statementBody.innerHTML = '<div class="empty-state">这道题暂时没有配置图解。</div>';
      return;
    }

    const items = Array.isArray(visual.items) ? visual.items : [];
    el.statementBody.innerHTML = `
      <div class="visual-head">
        <div class="visual-eyebrow">✦ 图文步骤解说</div>
        <h1>${esc(visual.title || '图文步骤解说')}</h1>
        <p>${esc(visual.desc || '把题目和代码拆成小步骤，一步一步看懂。')}</p>
      </div>

      <div class="visual-list">
        ${items.map((item, index) => `
          <a class="visual-card" href="${esc(resolveUrl(item.url))}" target="_blank" rel="noopener">
            <div class="visual-card-icon">${esc(item.icon || '✦')}</div>
            <div class="visual-card-body">
              <div class="visual-card-title-row">
                <strong>${esc(item.title || '')}</strong>
                ${item.badge ? `<span class="visual-badge">${esc(item.badge)}</span>` : ''}
              </div>
              <p>${esc(item.desc || '')}</p>
              <span class="visual-card-link">打开动画 ${index === 0 ? '①' : '②'} →</span>
            </div>
          </a>`).join('')}
      </div>

      <div class="visual-tip">
        <b>怎么用：</b>两个页面都可以用「下一步」一步一步看，也可以点「自动播放」；代码页面还会同步显示每个变量和数组的值。
      </div>
    `;
    el.statementBody.scrollTop = 0;
  }

  function switchStatementTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.statement-tabs .tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === tab);
    });
    if (tab === 'visual') renderVisual();
    else if (tab === 'solution') renderSolution();
    else renderProblemStatement();
  }

  /* ---------- Monaco 编辑器 ---------- */

  function loadMonaco() {
    return new Promise((resolve, reject) => {
      if (window.monaco && window.monaco.editor) {
        resolve(window.monaco);
        return;
      }
      if (!window.require) {
        reject(new Error('Monaco 加载器未加载'));
        return;
      }

      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          reject(new Error('编辑器加载超时'));
        }
      }, 15000);

      window.require(
        ['vs/editor/editor.main'],
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(window.monaco);
        },
        (err) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          reject(err || new Error('编辑器加载失败'));
        }
      );
    });
  }

  function defineMonacoTheme(monaco) {
    monaco.editor.defineTheme('nowcoder-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: '', foreground: 'd7e0ee' },
        { token: 'comment', foreground: '7d8da6', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'c792ea' },
        { token: 'keyword.control', foreground: 'c792ea' },
        { token: 'string', foreground: 'c3e88d' },
        { token: 'string.escape', foreground: '89ddff' },
        { token: 'number', foreground: 'f78c6c' },
        { token: 'number.hex', foreground: 'f78c6c' },
        { token: 'type', foreground: 'ffcb6b' },
        { token: 'type.identifier', foreground: 'ffcb6b' },
        { token: 'identifier', foreground: 'd7e0ee' },
        { token: 'delimiter', foreground: '89ddff' },
        { token: 'delimiter.bracket', foreground: 'a6accd' },
        { token: 'operator', foreground: '89ddff' },
        { token: 'annotation', foreground: 'ffcb6b' },
        { token: 'tag', foreground: 'f07178' },
        { token: 'metatag', foreground: 'ffcb6b' },
        { token: 'variable', foreground: 'd7e0ee' },
        { token: 'constant', foreground: 'f78c6c' },
        { token: 'regexp', foreground: '89ddff' }
      ],
      colors: {
        'editor.background': '#1b212c',
        'editor.foreground': '#d7e0ee',
        'editor.lineHighlightBackground': '#232b38',
        'editor.lineHighlightBorder': '#00000000',
        'editor.selectionBackground': '#35507a99',
        'editor.inactiveSelectionBackground': '#2c405f88',
        'editor.selectionHighlightBackground': '#2c405f55',
        'editorLineNumber.foreground': '#5f6f86',
        'editorLineNumber.activeForeground': '#d7e0ee',
        'editorCursor.foreground': '#7dd3fc',
        'editorGutter.background': '#181e28',
        'editorIndentGuide.background1': '#2c3545',
        'editorIndentGuide.activeBackground1': '#445069',
        'editorBracketHighlight.foreground1': '#ffcb6b',
        'editorBracketHighlight.foreground2': '#c792ea',
        'editorBracketHighlight.foreground3': '#89ddff',
        'editorBracketHighlight.foreground4': '#c3e88d',
        'editorBracketHighlight.foreground5': '#f78c6c',
        'editorBracketHighlight.foreground6': '#f07178',
        'editorBracketMatch.background': '#2d3c5388',
        'editorBracketMatch.border': '#5b7bb5',
        'editorError.foreground': '#f87171',
        'editorError.border': '#00000000',
        'editorWarning.foreground': '#fbbf24',
        'editorOverviewRuler.border': '#00000000',
        'scrollbarSlider.background': '#3a465866',
        'scrollbarSlider.hoverBackground': '#4d5b7288',
        'scrollbarSlider.activeBackground': '#60728daa',
        'editorWidget.background': '#202734',
        'editorWidget.border': '#334155',
        'editorSuggestWidget.background': '#202734',
        'editorSuggestWidget.border': '#334155',
        'editorSuggestWidget.selectedBackground': '#2f4058',
        'editorHoverWidget.background': '#202734',
        'editorHoverWidget.border': '#334155',
        'editorWhitespace.foreground': '#3b4658'
      }
    });
  }

  function createJavaMemberSpecs() {
    const m = (name, detail, doc, params = []) => ({ name, detail, doc, params });

    const scanner = [
      m('nextInt', 'Scanner → int', '读取下一个整数（int）'),
      m('nextLong', 'Scanner → long', '读取下一个长整数（long）'),
      m('nextDouble', 'Scanner → double', '读取下一个浮点数（double）'),
      m('nextFloat', 'Scanner → float', '读取下一个浮点数（float）'),
      m('next', 'Scanner → String', '读取下一个字符串（遇到空白结束）'),
      m('nextLine', 'Scanner → String', '读取一整行字符串'),
      m('nextBoolean', 'Scanner → boolean', '读取下一个布尔值'),
      m('hasNext', 'Scanner → boolean', '是否还有下一个输入'),
      m('hasNextInt', 'Scanner → boolean', '下一个输入是否是整数'),
      m('hasNextLong', 'Scanner → boolean', '下一个输入是否是长整数'),
      m('hasNextDouble', 'Scanner → boolean', '下一个输入是否是浮点数'),
      m('hasNextLine', 'Scanner → boolean', '是否还有下一行'),
      m('useDelimiter', 'Scanner → Scanner', '设置分隔符', ['pattern']),
      m('close', 'Scanner → void', '关闭 Scanner')
    ];

    const str = [
      m('length', 'String → int', '返回字符串长度'),
      m('charAt', 'String → char', '取指定下标处的字符', ['index']),
      m('substring', 'String → String', '从 begin 截取到末尾', ['begin']),
      m('substring', 'String → String', '截取 [begin, end)', ['begin', 'end']),
      m('equals', 'String → boolean', '判断两个字符串内容是否相等', ['other']),
      m('equalsIgnoreCase', 'String → boolean', '忽略大小写比较是否相等', ['other']),
      m('indexOf', 'String → int', '查找子串第一次出现的下标', ['target']),
      m('lastIndexOf', 'String → int', '查找子串最后一次出现的下标', ['target']),
      m('contains', 'String → boolean', '是否包含某个子串', ['target']),
      m('startsWith', 'String → boolean', '是否以某个前缀开头', ['prefix']),
      m('endsWith', 'String → boolean', '是否以某个后缀结尾', ['suffix']),
      m('isEmpty', 'String → boolean', '字符串是否为空（长度为 0）'),
      m('trim', 'String → String', '去掉首尾空白'),
      m('toLowerCase', 'String → String', '转成小写'),
      m('toUpperCase', 'String → String', '转成大写'),
      m('toCharArray', 'String → char[]', '转成字符数组'),
      m('split', 'String → String[]', '按正则切分字符串', ['regex']),
      m('replace', 'String → String', '替换子串', ['target', 'replacement']),
      m('compareTo', 'String → int', '按字典序比较', ['other']),
      m('concat', 'String → String', '拼接字符串', ['other'])
    ];

    const stringBuilder = [
      m('append', 'StringBuilder → StringBuilder', '在末尾追加内容', ['value']),
      m('toString', 'StringBuilder → String', '转成 String'),
      m('reverse', 'StringBuilder → StringBuilder', '反转字符串'),
      m('length', 'StringBuilder → int', '返回长度'),
      m('charAt', 'StringBuilder → char', '取指定下标字符', ['index']),
      m('setLength', 'StringBuilder → void', '修改长度', ['newLength']),
      m('delete', 'StringBuilder → StringBuilder', '删除 [start, end) 区间', ['start', 'end']),
      m('insert', 'StringBuilder → StringBuilder', '在指定位置插入内容', ['index', 'value'])
    ];

    const list = [
      m('add', 'List → boolean', '在末尾添加元素', ['element']),
      m('add', 'List → void', '在下标 index 处插入元素', ['index', 'element']),
      m('get', 'List → E', '获取下标 index 处的元素', ['index']),
      m('set', 'List → E', '修改下标 index 处的元素', ['index', 'element']),
      m('remove', 'List → E', '删除下标 index 处的元素', ['index']),
      m('size', 'List → int', '返回元素个数'),
      m('isEmpty', 'List → boolean', '列表是否为空'),
      m('contains', 'List → boolean', '是否包含某个元素', ['element']),
      m('indexOf', 'List → int', '查找元素第一次出现的下标', ['element']),
      m('clear', 'List → void', '清空列表'),
      m('sort', 'List → void', '按比较器排序', ['comparator']),
      m('toArray', 'List → Object[]', '转换成数组')
    ];

    const map = [
      m('put', 'Map → V', '存入键值对 key → value', ['key', 'value']),
      m('get', 'Map → V', '根据 key 取值', ['key']),
      m('getOrDefault', 'Map → V', '取不到时返回默认值', ['key', 'defaultValue']),
      m('containsKey', 'Map → boolean', '是否包含某个 key', ['key']),
      m('containsValue', 'Map → boolean', '是否包含某个 value', ['value']),
      m('remove', 'Map → V', '删除某个 key', ['key']),
      m('size', 'Map → int', '返回键值对数量'),
      m('isEmpty', 'Map → boolean', '是否为空'),
      m('clear', 'Map → void', '清空'),
      m('keySet', 'Map → Set', '获取所有 key'),
      m('values', 'Map → Collection', '获取所有 value'),
      m('entrySet', 'Map → Set', '获取所有键值对')
    ];

    const set = [
      m('add', 'Set → boolean', '添加元素', ['element']),
      m('contains', 'Set → boolean', '是否包含某个元素', ['element']),
      m('remove', 'Set → boolean', '删除元素', ['element']),
      m('size', 'Set → int', '返回元素个数'),
      m('isEmpty', 'Set → boolean', '是否为空'),
      m('clear', 'Set → void', '清空集合')
    ];

    const deque = [
      m('push', 'Deque → void', '压入栈顶（addFirst）', ['element']),
      m('pop', 'Deque → E', '弹出栈顶（removeFirst）'),
      m('peek', 'Deque → E', '查看栈顶但不弹出'),
      m('offer', 'Deque → boolean', '加入队尾', ['element']),
      m('poll', 'Deque → E', '弹出队头'),
      m('add', 'Deque → boolean', '加入队尾', ['element']),
      m('addFirst', 'Deque → void', '加入队头', ['element']),
      m('addLast', 'Deque → void', '加入队尾', ['element']),
      m('pollFirst', 'Deque → E', '弹出队头'),
      m('pollLast', 'Deque → E', '弹出队尾'),
      m('peekFirst', 'Deque → E', '查看队头'),
      m('peekLast', 'Deque → E', '查看队尾'),
      m('isEmpty', 'Deque → boolean', '是否为空'),
      m('size', 'Deque → int', '返回元素个数')
    ];

    const queue = [
      m('offer', 'Queue → boolean', '加入队尾', ['element']),
      m('poll', 'Queue → E', '弹出队头'),
      m('peek', 'Queue → E', '查看队头但不弹出'),
      m('isEmpty', 'Queue → boolean', '是否为空'),
      m('size', 'Queue → int', '返回元素个数')
    ];

    const stack = [
      m('push', 'Stack → E', '压入栈顶', ['element']),
      m('pop', 'Stack → E', '弹出栈顶'),
      m('peek', 'Stack → E', '查看栈顶'),
      m('isEmpty', 'Stack → boolean', '是否为空'),
      m('size', 'Stack → int', '返回元素个数')
    ];

    const array = [
      { name: 'length', kind: 'property', detail: '数组长度（属性）', doc: '数组的 length 是属性，不是方法，不需要加括号。例如 a.length。' }
    ];

    const object = [
      m('toString', 'Object → String', '转成字符串'),
      m('equals', 'Object → boolean', '判断是否相等', ['other']),
      m('hashCode', 'Object → int', '返回哈希值'),
      m('getClass', 'Object → Class', '获取运行时类型')
    ];

    const math = [
      m('abs', 'Math → int/long/double', '取绝对值', ['value']),
      m('max', 'Math → int/long/double', '取较大值', ['a', 'b']),
      m('min', 'Math → int/long/double', '取较小值', ['a', 'b']),
      m('sqrt', 'Math → double', '开平方', ['value']),
      m('pow', 'Math → double', '计算 a 的 b 次方', ['a', 'b']),
      m('floor', 'Math → double', '向下取整', ['value']),
      m('ceil', 'Math → double', '向上取整', ['value']),
      m('round', 'Math → long', '四舍五入', ['value']),
      m('random', 'Math → double', '返回 [0, 1) 随机数')
    ];

    const arrays = [
      m('sort', 'Arrays → void', '把数组按升序排序', ['array']),
      m('toString', 'Arrays → String', '把数组转成可读字符串', ['array']),
      m('fill', 'Arrays → void', '把数组全部填成某个值', ['array', 'value']),
      m('binarySearch', 'Arrays → int', '在有序数组中二分查找', ['array', 'key']),
      m('asList', 'Arrays → List', '把数据转成 List', ['values'])
    ];

    const printStream = [
      m('print', 'PrintStream → void', '输出不换行', ['value']),
      m('println', 'PrintStream → void', '输出并换行', ['value']),
      m('println', 'PrintStream → void', '输出一个换行'),
      m('printf', 'PrintStream → PrintStream', '格式化输出', ['format', 'args']),
      m('flush', 'PrintStream → void', '刷新缓冲区')
    ];

    return {
      Scanner: scanner,
      String: str,
      StringBuilder: stringBuilder,
      List: list,
      ArrayList: list,
      Map: map,
      HashMap: map,
      Set: set,
      HashSet: set,
      Deque: deque,
      ArrayDeque: deque,
      LinkedList: deque,
      Queue: queue,
      Stack: stack,
      Math: math,
      Arrays: arrays,
      PrintStream: printStream,
      Object: object,
      array
    };
  }

  const JAVA_MEMBER_SPECS = createJavaMemberSpecs();

  function inferJavaReceiverType(code, lineBefore, receiver) {
    if (/(?:System\.)?(?:out|err)\s*\.\s*[A-Za-z_$]*$/.test(lineBefore)) return 'PrintStream';
    if (receiver === 'Math' || receiver === 'Arrays') return receiver;

    const escaped = receiver.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const decl = code.match(
      new RegExp('\\b([A-Za-z_$][\\w$]*(?:\\s*<[^;=(){}]*?>)?(?:\\s*\\[\\s*\\])?)\\s+' + escaped + '\\b')
    );
    if (decl) {
      const type = decl[1].replace(/<[^>]*>/g, '').replace(/\s+/g, '');
      if (type && type !== 'var') return type;
    }

    const assign = code.match(new RegExp('\\b' + escaped + '\\s*=\\s*new\\s+([A-Za-z_$][\\w$]*)'));
    if (assign) return assign[1];

    if (receiver === 'out' || receiver === 'err') return 'PrintStream';
    if (/^[A-Z]/.test(receiver)) return receiver;
    return 'Object';
  }

  function getJavaMemberSpecs(type) {
    if (!type) return JAVA_MEMBER_SPECS.Object;
    if (type.endsWith('[]')) return JAVA_MEMBER_SPECS.array;
    return JAVA_MEMBER_SPECS[type] || JAVA_MEMBER_SPECS.Object;
  }

  function replaceRangeInJava(model, position, monaco) {
    const line = model.getLineContent(position.lineNumber);
    const before = line.slice(0, position.column - 1);
    const partial = before.match(/[A-Za-z_$][\w$]*$/);
    const startColumn = partial ? position.column - partial[0].length : position.column;
    return new monaco.Range(position.lineNumber, startColumn, position.lineNumber, position.column);
  }

  function toJavaCompletionItem(monaco, spec, range, index) {
    const isProperty = spec.kind === 'property';
    const params = spec.params || [];
    let insertText;
    let insertTextRules;

    if (isProperty) {
      insertText = spec.name;
    } else if (params.length) {
      insertText = `${spec.name}(${params.map((param, i) => '${' + (i + 1) + ':' + param + '}').join(', ')})`;
      insertTextRules = monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet;
    } else {
      insertText = `${spec.name}()`;
    }

    const label = isProperty ? spec.name : `${spec.name}(${params.join(', ')})`;
    return {
      label,
      kind: isProperty
        ? monaco.languages.CompletionItemKind.Property
        : monaco.languages.CompletionItemKind.Method,
      detail: spec.detail || '',
      documentation: spec.doc ? { value: spec.doc } : undefined,
      filterText: spec.name,
      insertText,
      insertTextRules,
      range,
      sortText: String(index).padStart(3, '0')
    };
  }

  function registerJavaCompletions(monaco) {
    if (window.__javaCompletionsRegistered) return;
    window.__javaCompletionsRegistered = true;

    monaco.languages.registerCompletionItemProvider('java', {
      triggerCharacters: ['.'],
      provideCompletionItems(model, position) {
        const line = model.getLineContent(position.lineNumber);
        const before = line.slice(0, position.column - 1);
        const match = before.match(/([A-Za-z_$][\w$]*)\s*\.\s*([A-Za-z_$][\w$]*)?$/);
        if (!match) return { suggestions: [] };

        const receiver = match[1];
        const type = inferJavaReceiverType(model.getValue(), before, receiver);
        const specs = getJavaMemberSpecs(type);
        const range = replaceRangeInJava(model, position, monaco);

        return {
          suggestions: specs.map((spec, index) => toJavaCompletionItem(monaco, spec, range, index)),
          incomplete: false
        };
      }
    });
  }

  async function setupEditor() {
    try {
      const monaco = await loadMonaco();
      monacoApi = monaco;
      defineMonacoTheme(monaco);
      registerJavaCompletions(monaco);

      try {
        const ts = monaco.languages && monaco.languages.typescript;
        if (ts && ts.javascriptDefaults) {
          ts.javascriptDefaults.setDiagnosticsOptions({
            noSemanticValidation: true,
            noSyntaxValidation: true
          });
        }
      } catch (_) {}

      editor = monaco.editor.create(el.editorHost, {
        value: '',
        language: 'java',
        theme: 'nowcoder-dark',
        automaticLayout: true,
        fontSize: 14,
        lineHeight: 22,
        fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, 'Courier New', monospace",
        fontLigatures: true,
        tabSize: 4,
        insertSpaces: true,
        detectIndentation: false,
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        cursorBlinking: 'smooth',
        cursorSmoothCaretAnimation: 'on',
        renderLineHighlight: 'all',
        renderWhitespace: 'selection',
        bracketPairColorization: { enabled: true },
        guides: { bracketPairs: true, indentation: true, highlightActiveIndentation: true },
        folding: true,
        foldingHighlight: true,
        glyphMargin: false,
        lineNumbersMinChars: 3,
        lineDecorationsWidth: 8,
        overviewRulerLanes: 2,
        overviewRulerBorder: false,
        hideCursorInOverviewRuler: true,
        scrollbar: {
          verticalScrollbarSize: 10,
          horizontalScrollbarSize: 10,
          useShadows: false
        },
        padding: { top: 12, bottom: 12 },
        fixedOverflowWidgets: true,
        wordWrap: 'off',
        contextmenu: true,
        quickSuggestions: { other: true, comments: false, strings: false },
        suggestOnTriggerCharacters: true,
        acceptSuggestionOnEnter: 'on',
        tabCompletion: 'on',
        wordBasedSuggestions: 'currentDocument',
        parameterHints: { enabled: true },
        unicodeHighlight: { ambiguousCharacters: false }
      });

      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () => {
        if (!state.running) handleRun();
      });
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter, () => {
        if (!state.running) handleSubmit();
      });

      editor.onDidChangeCursorPosition((event) => {
        updateCursorPosition(event.position);
      });

      editor.onDidChangeModelContent(() => {
        if (suppressEditorEvents) return;
        updateCursorPosition(editor.getPosition());
        saveCurrentCode();
        scheduleSyntaxCheck(700);
      });

      editorReady = true;
      el.editorLoading.classList.add('hidden');
      el.editorHost.classList.add('ready');

      if (state.problem) {
        loadEditorForProblem();
      }
    } catch (err) {
      el.editorLoading.innerHTML = `<span class="editor-error">编辑器加载失败：${esc(err.message)}</span>`;
    }
  }

  function updateCursorPosition(position) {
    const pos = position || (editorReady && editor ? editor.getPosition() : null);
    el.cursorPos.textContent = pos ? `Ln ${pos.lineNumber}, Col ${pos.column}` : 'Ln 1, Col 1';
  }

  function updateLanguageUI() {
    const meta = LANG_META[state.language] || LANG_META.java;
    el.fileBadge.textContent = meta.badge;
    el.fileBadge.className = `file-badge ${state.language}`;
    el.fileName.textContent = meta.fileName;
    el.statusFile.textContent = meta.fileName;
    el.languageSelect.value = state.language;
  }

  function saveCurrentCode() {
    if (editorReady && state.currentId) {
      setStorage(STORAGE.code(state.currentId, state.language), editor.getValue());
    }
  }

  function cancelSyntaxCheck() {
    clearTimeout(checkTimer);
    if (checkAbort) {
      checkAbort.abort();
      checkAbort = null;
    }
    checkSeq++;
  }

  function setSyntaxStatus(kind, text, title = '') {
    el.syntaxStatus.className = `syntax-status ${kind}`;
    el.syntaxText.textContent = text;
    el.syntaxStatus.title = title || text;
  }

  function clearMarkers() {
    if (!editor || !monacoApi) return;
    const model = editor.getModel();
    if (model) monacoApi.editor.setModelMarkers(model, 'syntax-check', []);
  }

  function applyDiagnostics(errors) {
    if (!editor || !monacoApi) return;
    const list = Array.isArray(errors) ? errors : [];
    lastDiagnostics = list;

    const model = editor.getModel();
    if (model) {
      const markers = list.map((err) => ({
        severity: monacoApi.MarkerSeverity.Error,
        startLineNumber: err.line || 1,
        startColumn: err.column || 1,
        endLineNumber: err.endLine || err.line || 1,
        endColumn: err.endColumn || ((err.column || 1) + 1),
        message: err.message || '语法错误'
      }));
      monacoApi.editor.setModelMarkers(model, 'syntax-check', markers);
    }

    if (!list.length) {
      setSyntaxStatus('ok', '语法检查通过');
    } else {
      const title = list.slice(0, 6)
        .map((err) => `第 ${err.line} 行：${err.message}`)
        .join('\n');
      setSyntaxStatus('error', `${list.length} 个语法错误`, title);
    }
  }

  function loadEditorForProblem() {
    if (!editor || !monacoApi || !state.problem) return;
    cancelSyntaxCheck();

    const starter = (state.problem.starter && state.problem.starter[state.language]) || '';
    const saved = getStorage(STORAGE.code(state.currentId, state.language));
    const value = saved === null ? starter : saved;

    suppressEditorEvents = true;
    try {
      editor.setValue(value);
      const model = editor.getModel();
      if (model) {
        monacoApi.editor.setModelLanguage(model, LANG_META[state.language]?.monaco || 'plaintext');
      }
      editor.setPosition({ lineNumber: 1, column: 1 });
      editor.revealLine(1);
    } finally {
      suppressEditorEvents = false;
    }

    lastDiagnostics = [];
    clearMarkers();
    updateCursorPosition({ lineNumber: 1, column: 1 });

    if (value.trim()) {
      setSyntaxStatus('checking', '正在检查语法…');
      scheduleSyntaxCheck(180);
    } else {
      setSyntaxStatus('idle', '等待输入代码');
    }
  }

  function scheduleSyntaxCheck(delay = 850) {
    if (!editor || !monacoApi) return;

    clearTimeout(checkTimer);
    if (checkAbort) {
      checkAbort.abort();
      checkAbort = null;
    }

    const seq = ++checkSeq;
    const language = state.language;
    const code = editor.getValue();

    if (!code.trim()) {
      lastDiagnostics = [];
      clearMarkers();
      setSyntaxStatus('idle', '等待输入代码');
      return;
    }

    checkTimer = setTimeout(async () => {
      if (seq !== checkSeq) return;
      setSyntaxStatus('checking', '语法检查中…');

      const controller = new AbortController();
      checkAbort = controller;

      try {
        const res = await fetch(resolveUrl('/api/check'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ language, code }),
          signal: controller.signal
        });

        let data = null;
        try {
          data = await res.json();
        } catch (_) {
          throw new Error('语法检查服务返回异常');
        }

        if (seq !== checkSeq) return;
        if (!res.ok) throw new Error((data && data.error) || '语法检查失败');
        applyDiagnostics(data.errors || []);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (seq !== checkSeq) return;
        setSyntaxStatus('idle', '语法检查不可用', err.message || '');
      } finally {
        if (checkAbort === controller) checkAbort = null;
      }
    }, delay);
  }

  /* ---------- 自测输入 / 控制台 ---------- */

  function loadInputForProblem() {
    if (!state.problem) return;
    const saved = getStorage(STORAGE.input(state.currentId));
    const sample = (state.problem.examples && state.problem.examples[0] && state.problem.examples[0].input) || '';
    el.customInput.value = saved === null ? sample : saved;
  }

  function showConsoleTab(tab) {
    state.consoleTab = tab;
    document.querySelectorAll('.console-tab').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.console === tab);
    });
    el.consoleResult.classList.toggle('hidden', tab !== 'result');
    el.consoleInput.classList.toggle('hidden', tab !== 'input');
  }

  function renderEmptyResult(title = '准备就绪', desc = '点击「运行」用自测输入调试代码，点击「提交」评测全部测试点。') {
    el.consoleResult.innerHTML = `
      <div class="empty-result">
        <div class="empty-result-icon">&lt;/&gt;</div>
        <div class="empty-result-title">${esc(title)}</div>
        <div class="empty-result-desc">${esc(desc)}</div>
      </div>`;
    el.consoleResult.scrollTop = 0;
  }

  function setRunning(running, mode) {
    state.running = running;
    el.btnRun.disabled = running;
    el.btnSubmit.disabled = running;
    el.languageSelect.disabled = running;
    el.btnResetCode.disabled = running;
    el.btnCopyCode.disabled = running;

    el.btnRun.classList.toggle('is-loading', running && mode === 'run');
    el.btnSubmit.classList.toggle('is-loading', running && mode === 'submit');

    if (!running) {
      el.btnRun.textContent = '运行';
      el.btnSubmit.textContent = '提交';
      return;
    }

    el.btnRun.textContent = mode === 'run' ? '运行中…' : '运行';
    el.btnSubmit.textContent = mode === 'submit' ? '评测中…' : '提交';
  }

  function setJudging(message) {
    el.consoleResult.innerHTML = `
      <div class="judging">
        <span class="spinner"></span>
        <span>${esc(message)}</span>
      </div>`;
    el.consoleResult.scrollTop = 0;
  }

  /* ---------- 运行 / 提交 ---------- */

  async function handleRun() {
    if (state.running || !state.problem) return;
    const code = editorReady && editor ? editor.getValue() : '';
    const isSameCode = () => Boolean(editorReady && editor && editor.getValue() === code);
    showConsoleTab('result');

    if (!code.trim()) {
      renderEmptyResult('代码不能为空', '请先在编辑器中编写代码，再点击运行。');
      return;
    }

    cancelSyntaxCheck();
    setRunning(true, 'run');
    setJudging('正在编译并运行…');

    try {
      const result = await postJson('/api/run', {
        language: state.language,
        code,
        input: el.customInput.value
      });

      if (isSameCode()) {
        if (result.status === 'CE') {
          if (Array.isArray(result.errors) && result.errors.length) {
            applyDiagnostics(result.errors);
          } else {
            clearMarkers();
            setSyntaxStatus('error', '编译错误', result.compileOutput || '编译错误');
          }
        } else {
          applyDiagnostics([]);
          checkSeq++;
        }
      }

      renderRunResult(result);
    } catch (err) {
      setRuntimeApiError(err);
    } finally {
      setRunning(false);
    }
  }

  async function handleSubmit() {
    if (state.running || !state.problem) return;
    const problemId = state.currentId;
    const language = state.language;
    const code = editorReady && editor ? editor.getValue() : '';
    const isSameCode = () => Boolean(editorReady && editor && editor.getValue() === code);
    showConsoleTab('result');

    if (!code.trim()) {
      renderEmptyResult('代码不能为空', '请先在编辑器中编写代码，再点击提交。');
      return;
    }

    cancelSyntaxCheck();
    setRunning(true, 'submit');
    const total = state.problem.testCount || 0;
    setJudging(`正在评测 ${total} 组测试点…`);

    try {
      const result = await postJson('/api/submit', { problemId, language, code });

      if (isSameCode()) {
        if (result.status === 'CE') {
          if (Array.isArray(result.errors) && result.errors.length) {
            applyDiagnostics(result.errors);
          } else {
            clearMarkers();
            setSyntaxStatus('error', '编译错误', result.compileOutput || '编译错误');
          }
        } else {
          applyDiagnostics([]);
          checkSeq++;
        }
      }

      renderSubmitResult(result);

      if (result.status === 'AC') {
        const solved = getSolved();
        solved[problemId] = {
          time: new Date().toISOString(),
          language
        };
        saveSolved(solved);
        renderProblemList();
        showToast('恭喜，全部测试点通过！');
      }
    } catch (err) {
      setRuntimeApiError(err);
    } finally {
      setRunning(false);
    }
  }

  function setRuntimeApiError(err) {
    el.consoleResult.innerHTML = `
      <div class="result-banner error">
        <span class="banner-icon">!</span>
        <div class="banner-text">
          <div class="banner-title">请求失败</div>
          <div class="banner-desc">${esc(err.message || '未知错误')}</div>
        </div>
      </div>`;
    el.consoleResult.scrollTop = 0;
  }

  function runStatusInfo(status) {
    if (status === 'OK') return { cls: 'success', title: '运行成功', icon: '✓' };
    if (status === 'CE') return { cls: 'error', title: '编译错误', icon: '✕' };
    if (status === 'TLE') return { cls: 'warn', title: '运行超时', icon: '◷' };
    if (status === 'OLE') return { cls: 'warn', title: '输出超限', icon: '!' };
    if (status === 'RE') return { cls: 'error', title: '运行时错误', icon: '✕' };
    return { cls: 'error', title: '运行失败', icon: '!' };
  }

  function renderErrorList(errors, fallbackText) {
    const list = Array.isArray(errors) ? errors : [];
    if (!list.length) {
      return `<pre class="output-block error-block">${esc(fallbackText || '编译失败')}</pre>`;
    }
    return `
      <div class="error-list">
        ${list.map((err) => `
          <button type="button" class="error-item" data-line="${err.line || 1}" data-column="${err.column || 1}">
            <span class="error-index">!</span>
            <span class="error-body">
              <span class="error-loc">第 ${err.line || 1} 行，第 ${err.column || 1} 列</span>
              <span class="error-msg">${esc(err.message || '语法错误')}</span>
            </span>
          </button>`).join('')}
      </div>`;
  }

  function renderRunResult(res) {
    const info = runStatusInfo(res.status);
    let html = `
      <div class="result-banner ${info.cls}">
        <span class="banner-icon">${info.icon}</span>
        <div class="banner-text">
          <div class="banner-title">${esc(info.title)}</div>
          <div class="banner-desc">${res.timeMs != null ? `本次运行耗时 ${res.timeMs} ms` : '已完成'}</div>
        </div>
      </div>`;

    if (res.status === 'CE') {
      html += `
        <div class="section-caption">编译 / 语法错误 <span>点击条目可定位到对应代码行</span></div>
        ${renderErrorList(res.errors, res.compileOutput)}`;
    } else {
      const stdout = res.stdout || '';
      html += `
        <div class="output-header">
          <span class="output-label">标准输出 (stdout)</span>
          ${stdout.length ? `<button class="copy-btn" type="button" data-copy="${encodeURIComponent(stdout)}">复制</button>` : ''}
        </div>
        <pre class="output-block">${esc(stdout.length ? stdout : '（无输出）')}</pre>`;

      if (res.stderr && res.stderr.trim()) {
        html += `
          <div class="output-header">
            <span class="output-label">标准错误 (stderr)</span>
            <button class="copy-btn" type="button" data-copy="${encodeURIComponent(res.stderr)}">复制</button>
          </div>
          <pre class="output-block error-block">${esc(res.stderr)}</pre>`;
      }

      if (res.status === 'TLE') {
        html += '<div class="hint-line">程序超过了时间限制，被强制终止。请检查是否存在死循环或没有终止条件的输入读取。</div>';
      }
      if (res.status === 'OLE') {
        html += '<div class="hint-line">程序输出内容过多，已被截断。请检查是否打印了调试信息或输出格式是否正确。</div>';
      }
    }

    el.consoleResult.innerHTML = html;
    el.consoleResult.scrollTop = 0;
  }

  function renderSubmitResult(res) {
    if (res.status === 'CE') {
      el.consoleResult.innerHTML = `
        <div class="result-banner error">
          <span class="banner-icon">✕</span>
          <div class="banner-text">
            <div class="banner-title">编译错误</div>
            <div class="banner-desc">通过 0 / ${res.total || 0} 组测试点 · 请先修复语法错误</div>
          </div>
        </div>
        <div class="section-caption">编译 / 语法错误 <span>点击条目可定位到对应代码行</span></div>
        ${renderErrorList(res.errors, res.compileOutput)}`;
      el.consoleResult.scrollTop = 0;
      return;
    }

    if (res.status === 'SE') {
      el.consoleResult.innerHTML = `
        <div class="result-banner error">
          <span class="banner-icon">!</span>
          <div class="banner-text">
            <div class="banner-title">评测失败</div>
            <div class="banner-desc">${esc(res.message || '服务器内部错误')}</div>
          </div>
        </div>`;
      el.consoleResult.scrollTop = 0;
      return;
    }

    const passedAll = res.status === 'AC';
    const info = passedAll
      ? { cls: 'success', title: '全部通过', icon: '✓' }
      : { cls: runStatusInfo(res.status).cls, title: STATUS_TEXT[res.status] || '未通过', icon: STATUS_ICON[res.status] || '✕' };

    const nextProblem = state.problems[state.problems.findIndex((p) => p.id === state.currentId) + 1];
    const cases = res.cases || [];

    let actions = '';
    if (passedAll) {
      actions = `
        <div class="banner-actions">
          <button type="button" class="btn small" data-open-solution="1">查看题解</button>
          ${nextProblem ? `<button type="button" class="btn primary small" data-next-problem="${esc(nextProblem.id)}">下一题 →</button>` : ''}
        </div>`;
    }

    let html = `
      <div class="result-banner ${info.cls}">
        <span class="banner-icon">${info.icon}</span>
        <div class="banner-text">
          <div class="banner-title">${esc(info.title)}</div>
          <div class="banner-desc">通过 ${res.passed} / ${res.total} 组测试点 · 总耗时 ${res.totalTimeMs} ms</div>
        </div>
        ${actions}
      </div>`;

    if (!cases.length) {
      html += '<div class="hint-line">没有测试点结果。</div>';
      el.consoleResult.innerHTML = html;
      el.consoleResult.scrollTop = 0;
      return;
    }

    const counts = {};
    for (const item of cases) counts[item.status] = (counts[item.status] || 0) + 1;

    html += '<div class="summary-chips">';
    for (const key of ['AC', 'WA', 'TLE', 'RE', 'CE', 'OLE', 'SE']) {
      if (!counts[key]) continue;
      const cls = key === 'AC' ? 'success' : (key === 'TLE' || key === 'OLE' ? 'warn' : 'error');
      html += `<span class="summary-chip ${cls}">${esc(STATUS_TEXT[key] || key)} ${counts[key]}</span>`;
    }
    html += '</div>';

    html += '<div class="test-list">';
    for (const item of cases) {
      const passed = item.status === 'AC';
      let badgeClass = 'error';
      if (passed) badgeClass = 'success';
      else if (item.status === 'TLE' || item.status === 'OLE') badgeClass = 'warn';

      html += `
        <details class="test-item ${passed ? 'pass' : 'fail'}" ${passed ? '' : 'open'}>
          <summary>
            <span class="test-no">测试点 #${item.index}</span>
            <span class="test-badge ${badgeClass}">${esc(STATUS_TEXT[item.status] || item.status)}</span>
            ${item.sample ? '<span class="sample-tag">示例</span>' : ''}
            <span class="test-time">${item.timeMs} ms</span>
          </summary>
          <div class="test-detail">
            <div>
              <div class="detail-label">输入</div>
              <pre class="mini-pre">${esc(item.input)}</pre>
            </div>
            <div>
              <div class="detail-label">期望输出</div>
              <pre class="mini-pre">${esc(item.expected)}</pre>
            </div>
            <div>
              <div class="detail-label">实际输出</div>
              <pre class="mini-pre">${esc(item.actual && item.actual.length ? item.actual : '（无输出）')}</pre>
            </div>
            ${item.stderr && item.stderr.trim() ? `
            <div>
              <div class="detail-label">stderr</div>
              <pre class="mini-pre error-block">${esc(item.stderr)}</pre>
            </div>` : ''}
          </div>
        </details>`;
    }
    html += '</div>';

    el.consoleResult.innerHTML = html;
    el.consoleResult.scrollTop = 0;
  }

  /* ---------- 题目加载 ---------- */

  async function loadProblem(id) {
    cancelSyntaxCheck();
    state.currentId = id;
    setStorage(STORAGE.lastProblem, id);

    try {
      const data = await api('/api/problems/' + encodeURIComponent(id));
      state.problem = data.problem;
    } catch (err) {
      el.statementBody.innerHTML = `<div class="empty-state error">题目加载失败：${esc(err.message)}</div>`;
      return;
    }

    state.tab = 'desc';
    document.querySelectorAll('.statement-tabs .tab-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tab === 'desc');
    });
    const visualTabBtn = document.getElementById('visual-tab-btn');
    if (visualTabBtn) {
      visualTabBtn.style.display = state.problem.visual ? '' : 'none';
    }

    renderProblemList();
    renderProblemStatement();
    loadInputForProblem();
    showConsoleTab('result');
    renderEmptyResult();

    if (editorReady) {
      loadEditorForProblem();
    } else {
      setSyntaxStatus('idle', '等待编辑器…');
    }

    try {
      history.replaceState(null, '', '#problem=' + encodeURIComponent(id));
    } catch (_) {}
  }

  /* ---------- 事件绑定 ---------- */

  function bindEvents() {
    el.languageSelect.addEventListener('change', () => {
      if (state.running) return;
      if (editorReady) saveCurrentCode();

      state.language = el.languageSelect.value;
      setStorage(STORAGE.lang, state.language);
      updateLanguageUI();

      if (editorReady) loadEditorForProblem();
      if (state.tab === 'solution') renderSolution();
      showToast('已切换到 ' + (LANG_META[state.language]?.label || state.language));
    });

    const handleSearch = () => {
      state.search = el.problemSearch.value;
      renderProblemList();
    };
    el.problemSearch.addEventListener('input', handleSearch);
    el.problemSearch.addEventListener('search', handleSearch);

    el.customInput.addEventListener('input', () => {
      if (state.currentId) setStorage(STORAGE.input(state.currentId), el.customInput.value);
    });

    el.btnFillSample.addEventListener('click', () => {
      const sample = state.problem && state.problem.examples && state.problem.examples[0];
      if (!sample) return;
      el.customInput.value = sample.input ?? '';
      if (state.currentId) setStorage(STORAGE.input(state.currentId), el.customInput.value);
      showToast('已填入示例 1');
    });

    el.btnResetCode.addEventListener('click', () => {
      if (state.running || !state.problem || !editorReady) return;
      const starter = (state.problem.starter && state.problem.starter[state.language]) || '';
      if (editor.getValue() !== starter && !window.confirm('确定要把当前代码重置为初始模板吗？')) {
        return;
      }
      suppressEditorEvents = true;
      try {
        editor.setValue(starter);
      } finally {
        suppressEditorEvents = false;
      }
      if (state.currentId) setStorage(STORAGE.code(state.currentId, state.language), starter);
      updateCursorPosition({ lineNumber: 1, column: 1 });
      editor.focus();
      scheduleSyntaxCheck(150);
      showToast('已重置为初始模板');
    });

    el.btnCopyCode.addEventListener('click', () => {
      if (!editorReady) return;
      copyText(editor.getValue(), '代码已复制到剪贴板');
    });

    el.syntaxStatus.addEventListener('click', () => {
      if (!editorReady || !lastDiagnostics.length) return;
      const first = lastDiagnostics[0];
      editor.revealLineInCenter(first.line);
      editor.setPosition({ lineNumber: first.line, column: first.column || 1 });
      editor.focus();
      showToast(`已定位到第 ${first.line} 行`);
    });

    el.btnRun.addEventListener('click', handleRun);
    el.btnSubmit.addEventListener('click', handleSubmit);

    el.btnClearProgress.addEventListener('click', () => {
      if (state.running) return;
      if (!window.confirm('确定清空本地保存的做题进度、代码和自测输入吗？')) return;

      const keys = [];
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('nc_local_')) keys.push(key);
        }
      } catch (_) {}
      keys.forEach(removeStorage);

      renderProblemList();
      if (state.problem) {
        loadInputForProblem();
        if (editorReady) loadEditorForProblem();
      }
      showToast('本地记录已清空');
    });

    if (el.btnGlossary) {
      el.btnGlossary.addEventListener('click', openGlossary);
    }
    if (el.btnCloseGlossary) {
      el.btnCloseGlossary.addEventListener('click', closeGlossary);
    }
    if (el.glossaryModal) {
      el.glossaryModal.addEventListener('click', (event) => {
        if (event.target.closest('[data-glossary-close]')) {
          closeGlossary();
          return;
        }
        const termBtn = event.target.closest('.glossary-nav-item');
        if (termBtn && termBtn.dataset.glossaryTerm) {
          showGlossaryTerm(termBtn.dataset.glossaryTerm);
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeGlossary();
        return;
      }
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        if (state.running) return;
        if (event.shiftKey) handleSubmit();
        else handleRun();
      }
    });

    document.addEventListener('click', (event) => {
      const copyBtn = event.target.closest('[data-copy]');
      if (copyBtn) {
        const text = decodeURIComponent(copyBtn.dataset.copy || '');
        copyText(text);
        return;
      }

      const errorItem = event.target.closest('.error-item');
      if (errorItem && editorReady) {
        const line = Number(errorItem.dataset.line) || 1;
        const column = Number(errorItem.dataset.column) || 1;
        editor.revealLineInCenter(line);
        editor.setPosition({ lineNumber: line, column });
        editor.focus();
        showToast(`已定位到第 ${line} 行`);
        return;
      }

      const nextBtn = event.target.closest('[data-next-problem]');
      if (nextBtn) {
        if (state.running) return;
        const nextId = nextBtn.dataset.nextProblem;
        if (nextId) loadProblem(nextId);
        return;
      }

      const solutionBtn = event.target.closest('[data-open-solution]');
      if (solutionBtn) {
        switchStatementTab('solution');
        return;
      }

      const problemBtn = event.target.closest('.problem-item');
      if (problemBtn) {
        const id = problemBtn.dataset.id;
        if (!id || id === state.currentId) return;
        if (state.running) {
          showToast('正在判题，请稍候…');
          return;
        }
        loadProblem(id);
        return;
      }

      const statementTab = event.target.closest('.statement-tabs .tab-btn');
      if (statementTab) {
        switchStatementTab(statementTab.dataset.tab);
        return;
      }

      const consoleTab = event.target.closest('.console-tab');
      if (consoleTab) {
        showConsoleTab(consoleTab.dataset.console);
      }
    });
  }

  /* ---------- 启动 ---------- */

  async function init() {
    bindEvents();

    const savedLang = getStorage(STORAGE.lang, 'java');
    state.language = LANG_META[savedLang] ? savedLang : 'java';
    updateLanguageUI();
    setSyntaxStatus('idle', '等待语法检查');

    const editorPromise = setupEditor();

    try {
      const data = await api('/api/problems');
      state.problems = data.problems || [];
      el.problemCount.textContent = String(state.problems.length);
      renderProblemList();

      if (!state.problems.length) {
        el.statementBody.innerHTML = '<div class="empty-state">还没有题目。<br>请在 <code>data/problems/</code> 中放入题目 JSON 后刷新页面。</div>';
        await editorPromise;
        return;
      }

      const hashId = decodeURIComponent(location.hash.replace(/^#problem=/, ''));
      const lastId = getStorage(STORAGE.lastProblem);
      const initial = state.problems.find((p) => p.id === hashId)
        || state.problems.find((p) => p.id === lastId)
        || state.problems[0];

      await loadProblem(initial.id);
    } catch (err) {
      el.statementBody.innerHTML = `<div class="empty-state error">加载题目失败：${esc(err.message)}<br><small>请确认本地服务已启动（node server.js）。</small></div>`;
    }

    await editorPromise;
  }

  init();
})();
