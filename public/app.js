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
    btnStudyPlan: document.getElementById('btn-study-plan'),
    studyModal: document.getElementById('study-modal'),
    studyNav: document.getElementById('study-nav'),
    studyContent: document.getElementById('study-content'),
    btnCloseStudy: document.getElementById('btn-close-study'),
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
  const STUDY_PROGRESS_KEY = 'nc_local_study_progress_v1';
  let currentStudySection = 'overview';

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

  function openGlossary(termId) {
    if (!el.glossaryModal) return;
    closeStudyPlan();
    if (termId) glossaryTermId = termId;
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

  /* ---------- 学习计划菜单 ---------- */

  function getStudyPlan() {
    return window.ALGO_STUDY_PLAN || null;
  }

  const STUDY_CORE_KEY = 'nc_local_study_core_only_v1';
  let studyCoreOnly = getStorage(STUDY_CORE_KEY, '1') !== '0';
  let studyFocusTaskId = null;
  const studyOpenDays = {};

  function getStudyProgress() {
    try {
      const data = JSON.parse(localStorage.getItem(STUDY_PROGRESS_KEY) || '{}');
      return data && typeof data === 'object' ? data : {};
    } catch (_) {
      return {};
    }
  }

  function saveStudyProgress(progress) {
    setStorage(STUDY_PROGRESS_KEY, JSON.stringify(progress));
  }

  function getAllStudyTasks() {
    const plan = getStudyPlan();
    if (!plan) return [];
    const tasks = [];
    (plan.weeks || []).forEach((week) => {
      (week.days || []).forEach((day) => {
        (day.tasks || []).forEach((task) => tasks.push(task));
      });
    });
    return tasks;
  }

  function getWeekTaskIds(week) {
    const ids = [];
    (week.days || []).forEach((day) => {
      (day.tasks || []).forEach((task) => ids.push(task.id));
    });
    return ids;
  }

  function getProblemSummary(problemId) {
    return state.problems.find((problem) => problem.id === problemId) || null;
  }

  function isOptionalStudyTask(task) {
    if (task.core) return false;
    if (task.optional) return true;
    if (task.type !== 'problem') return false;
    const problem = getProblemSummary(task.problemId);
    return Boolean(problem && problem.difficulty === '困难');
  }

  function getVisibleStudyTasks(tasks) {
    return studyCoreOnly ? tasks.filter((task) => !isOptionalStudyTask(task)) : tasks;
  }

  function getVisibleWeekTaskIds(week) {
    const ids = getWeekTaskIds(week);
    if (!studyCoreOnly) return ids;
    return ids.filter((id) => {
      const location = getTaskLocation(id);
      return location && !isOptionalStudyTask(location.task);
    });
  }

  function getTaskLocation(taskId) {
    const plan = getStudyPlan();
    if (!plan) return null;
    for (const week of plan.weeks || []) {
      for (const day of week.days || []) {
        const task = (day.tasks || []).find((item) => item.id === taskId);
        if (task) return { week, day, task };
      }
    }
    return null;
  }

  function getTaskTypeMeta(task) {
    const map = {
      problem: ['💻', '练习'],
      glossary: ['📖', '术语'],
      visual: ['🎬', '图解'],
      review: ['🔁', '复盘'],
      read: ['📝', '阅读']
    };
    return map[task.type] || ['📝', '学习'];
  }

  function getTaskEstimate(task) {
    if (task.type === 'problem') {
      const problem = getProblemSummary(task.problemId);
      if (problem && problem.difficulty === '困难') return '45～60 分钟';
      if (problem && problem.difficulty === '中等') return '30～45 分钟';
      return '20～30 分钟';
    }
    if (task.type === 'visual') return '10～15 分钟';
    if (task.type === 'review') return '20～30 分钟';
    return '10 分钟';
  }

  function getTaskGuide(task) {
    if (task.type === 'problem') return '先读题画图 → 写暴力 → 卡 25 分钟看关键点 → 关掉题解重写';
    if (task.type === 'glossary') return '先看解释和例子，再用自己的话说一遍';
    if (task.type === 'visual') return '先看一步，暂停，自己复述这一步在做什么';
    if (task.type === 'review') return '关掉题解，从空白开始重写，再写 4 行错题笔记';
    return '看完后马上在编辑器里敲一遍，不要只看不动手';
  }

  function getOpenDaySet(week, visibleIds, progress) {
    if (!studyOpenDays[week.id]) {
      const firstIncomplete = (week.days || []).find((day) =>
        (day.tasks || []).some((task) => visibleIds.has(task.id) && !progress[task.id])
      );
      studyOpenDays[week.id] = new Set([
        firstIncomplete ? firstIncomplete.day : ((week.days || [])[0]?.day)
      ]);
    }
    return studyOpenDays[week.id];
  }

  function renderStudyNav() {
    const plan = getStudyPlan();
    if (!plan || !el.studyNav) return;

    const progress = getStudyProgress();
    const weeksHtml = (plan.weeks || []).map((week) => {
      const ids = getVisibleWeekTaskIds(week);
      const done = ids.filter((id) => progress[id]).length;
      return `
        <button type="button" class="glossary-nav-item ${currentStudySection === week.id ? 'active' : ''}" data-study-section="${esc(week.id)}">
          <span>${esc(week.name)}</span>
          <span class="glossary-nav-tag">${done}/${ids.length}</span>
        </button>`;
    }).join('');

    const methodsHtml = (plan.methods || []).map((method) => `
      <button type="button" class="glossary-nav-item ${currentStudySection === method.id ? 'active' : ''}" data-study-section="${esc(method.id)}">
        <span>${esc(method.name)}</span>
      </button>`).join('');

    el.studyNav.innerHTML = `
      <div class="glossary-nav-group">
        <div class="glossary-nav-title">学习路线</div>
        <button type="button" class="glossary-nav-item ${currentStudySection === 'overview' ? 'active' : ''}" data-study-section="overview">
          <span>计划总览</span>
          <span class="glossary-nav-tag">${studyCoreOnly ? '核心' : '全部'}</span>
        </button>
        ${weeksHtml}
      </div>
      <div class="glossary-nav-group">
        <div class="glossary-nav-title">学习方法</div>
        ${methodsHtml}
      </div>`;
  }

  function renderStudyOverview() {
    const plan = getStudyPlan();
    if (!plan) return;

    const allTasks = getAllStudyTasks();
    const visibleTasks = getVisibleStudyTasks(allTasks);
    const progress = getStudyProgress();
    const doneCount = visibleTasks.filter((task) => progress[task.id]).length;
    const total = visibleTasks.length;
    const pct = total ? Math.round((doneCount / total) * 100) : 0;
    const hiddenCount = allTasks.length - visibleTasks.length;

    const todayTask = visibleTasks.find((task) => !progress[task.id]);
    const todayLocation = todayTask ? getTaskLocation(todayTask.id) : null;
    const firstIncompleteWeek = (plan.weeks || []).find((week) =>
      getVisibleWeekTaskIds(week).some((id) => !progress[id])
    );

    const weekCards = (plan.weeks || []).map((week, index) => {
      const ids = getVisibleWeekTaskIds(week);
      const done = ids.filter((id) => progress[id]).length;
      const weekPct = ids.length ? Math.round((done / ids.length) * 100) : 0;
      const current = firstIncompleteWeek && firstIncompleteWeek.id === week.id;
      return `
        <button type="button" class="study-week-card ${current ? 'current' : ''}" data-study-section="${esc(week.id)}">
          <div class="study-week-top">
            <span class="study-week-badge">${index === 0 ? '先做' : esc(week.name)}</span>
            <span class="study-week-count">${done} / ${ids.length} 已完成</span>
          </div>
          <h4>${esc(week.theme)}</h4>
          <p>${esc(week.goal)}</p>
          <div class="study-week-mini-track"><div class="study-week-mini-fill" style="width:${weekPct}%"></div></div>
          ${current ? '<span class="study-current-tag">当前阶段</span>' : ''}
        </button>`;
    }).join('');

    const todayHtml = todayLocation ? `
      <div class="study-today-card">
        <div class="study-today-label">今天先做这一项</div>
        <h4>${esc(todayLocation.task.title)}</h4>
        <p>${esc(todayLocation.week.name)} · Day ${todayLocation.day.day} · ${esc(todayLocation.task.desc || '')}</p>
        <button type="button" class="study-today-btn" data-study-focus="${esc(todayLocation.task.id)}">继续学习 →</button>
      </div>` : `
      <div class="study-today-card done">
        <div class="study-today-label">太棒了</div>
        <h4>当前模式下的任务全部完成</h4>
        <p>可以切换到「显示全部任务」挑战困难题，或者进入下一轮复习。</p>
      </div>`;

    el.studyContent.innerHTML = `
      <div class="study-overview-hero">
        <div class="study-overview-kicker">从零开始 · 先易后难</div>
        <h3>${esc(plan.title || '算法学习计划')}</h3>
        <p>${esc(plan.goal || '')}</p>
      </div>

      ${todayHtml}

      <div class="study-progress-card">
        <div class="study-progress-main">
          <div class="study-progress-text">
            <span>${studyCoreOnly ? '核心任务进度' : '全部任务进度'}</span>
            <span>${doneCount} / ${total} 项 · ${pct}%</span>
          </div>
          <div class="study-progress-track"><div class="study-progress-fill" style="width:${pct}%"></div></div>
          ${hiddenCount ? `<div class="study-hidden-note">已隐藏 ${hiddenCount} 个困难挑战题，先把核心任务做稳。</div>` : ''}
        </div>
        <button type="button" class="study-mode-btn" data-study-mode="1">${studyCoreOnly ? '显示全部任务' : '只看核心任务'}</button>
        <button type="button" class="study-reset-btn" data-study-reset="1">重置进度</button>
      </div>

      <h4 class="study-section-title">不会做题时，按这 4 步急救</h4>
      <div class="study-emergency">
        <div class="study-emergency-step"><b>1</b><span>先画样例，写清楚输入、输出和每一步变量变化。</span></div>
        <div class="study-emergency-step"><b>2</b><span>先写暴力解，确认自己真的理解题意。</span></div>
        <div class="study-emergency-step"><b>3</b><span>卡住 25 分钟就看题解，只看“为什么想到这个方法”。</span></div>
        <div class="study-emergency-step"><b>4</b><span>关掉题解，从空白重写，直到通过全部测试点。</span></div>
      </div>

      <h4 class="study-section-title">每天固定流程（建议 1.5～2 小时）</h4>
      <div class="study-routine-grid">
        ${(plan.dailyRoutine || []).map((item) => `
          <div class="study-routine-item">
            <span class="study-routine-time">${esc(item.time)}</span>
            <b>${esc(item.title)}</b>
            <p>${esc(item.desc)}</p>
          </div>`).join('')}
      </div>

      <div class="study-principles">
        <ul>${(plan.principles || []).map((text) => `<li>${esc(text)}</li>`).join('')}</ul>
      </div>

      <h4 class="study-section-title">学习路线（先热身，再逐步升级）</h4>
      <div class="study-week-grid">${weekCards}</div>

      <div class="study-tip-box">
        <b>怎么实践：</b>点某个阶段进入任务；任务右侧「去练习」会打开题目，「打开术语」会打开术语解释，「打开图解」会打开动画页面。默认只显示核心任务，困难题可以之后打开「显示全部任务」再挑战。
      </div>
    `;
  }

  function renderStudyTask(task, progress) {
    const doneTask = Boolean(progress[task.id]);
    const typeMeta = getTaskTypeMeta(task);
    const estimate = getTaskEstimate(task);
    const problem = task.type === 'problem' ? getProblemSummary(task.problemId) : null;
    const optional = isOptionalStudyTask(task);
    const diffClass = problem ? (DIFF_CLASS[problem.difficulty] || 'medium') : '';
    let action = '';

    if (task.type === 'problem') {
      action = `<button type="button" class="study-action-btn" data-study-problem="${esc(task.problemId)}">去练习 →</button>`;
    } else if (task.type === 'glossary') {
      action = `<button type="button" class="study-action-btn glossary" data-study-glossary="${esc(task.term)}">打开术语</button>`;
    } else if (task.type === 'visual') {
      action = `<a class="study-action-btn visual" href="${esc(resolveUrl(task.url))}" target="_blank" rel="noopener">打开图解</a>`;
    }

    return `
      <div class="study-task ${doneTask ? 'done' : ''} ${optional ? 'optional' : ''}">
        <button type="button" class="study-check ${doneTask ? 'done' : ''}" data-study-task="${esc(task.id)}" aria-label="标记完成">${doneTask ? '✓' : ''}</button>
        <div class="study-task-body">
          <div class="study-task-title-row">
            <span class="study-task-type">${typeMeta[0]}</span>
            <span class="study-task-title">${esc(task.title)}</span>
          </div>
          <div class="study-task-meta">
            <span class="study-meta-chip">${typeMeta[1]}</span>
            <span class="study-meta-chip">${estimate}</span>
            ${problem ? `<span class="diff-pill ${diffClass}">${esc(problem.difficulty || '中等')}</span>` : ''}
            ${optional ? '<span class="study-optional-tag">挑战</span>' : ''}
          </div>
          ${task.desc ? `<div class="study-task-desc">${esc(task.desc)}</div>` : ''}
          <div class="study-task-guide">${esc(getTaskGuide(task))}</div>
        </div>
        ${action ? `<div class="study-task-actions">${action}</div>` : ''}
      </div>`;
  }

  function renderStudyWeek(week) {
    const progress = getStudyProgress();
    const visibleIds = new Set(getVisibleWeekTaskIds(week));
    const visibleCount = visibleIds.size;
    const done = [...visibleIds].filter((id) => progress[id]).length;
    const hiddenCount = getWeekTaskIds(week).length - visibleCount;
    const openDays = getOpenDaySet(week, visibleIds, progress);

    const knowledgeHtml = (week.knowledge || []).map((item) => `
      <div class="study-knowledge-card">
        <b>${esc(item.name)}</b>
        <span>${esc(item.desc)}</span>
      </div>`).join('');

    const guide = week.guide || {};
    const daysHtml = (week.days || []).map((day) => {
      const tasks = (day.tasks || []).filter((task) => visibleIds.has(task.id));
      if (!tasks.length) return '';
      const open = openDays.has(day.day);
      return `
        <div class="study-day ${open ? 'open' : ''}" data-study-day-key="${esc(week.id)}:${day.day}">
          <button type="button" class="study-day-head" data-study-day-toggle="${esc(week.id)}:${day.day}" aria-expanded="${open}">
            <span class="study-day-badge">Day ${day.day}</span>
            <strong>${esc(day.title)}</strong>
            <span class="study-day-arrow">${open ? '▾' : '▸'}</span>
          </button>
          <div class="study-day-body">${tasks.map((task) => renderStudyTask(task, progress)).join('')}</div>
        </div>`;
    }).join('');

    el.studyContent.innerHTML = `
      <div class="study-week-header">
        <div class="study-week-header-top">
          <span class="study-week-badge">${esc(week.name)} · ${done}/${visibleCount} 已完成</span>
          <button type="button" class="study-mode-btn small" data-study-mode="1">${studyCoreOnly ? '显示挑战题' : '只看核心'}</button>
        </div>
        <h3>${esc(week.theme)}</h3>
        <p class="study-week-goal">目标：${esc(week.goal)}</p>
        ${hiddenCount ? `<div class="study-hidden-note">本阶段隐藏了 ${hiddenCount} 个困难挑战题，先完成核心任务。</div>` : ''}
      </div>

      <h4 class="study-section-title">本周知识点</h4>
      <div class="study-knowledge-grid">${knowledgeHtml}</div>

      <h4 class="study-section-title">这一周怎么学 / 怎么理解 / 怎么分析</h4>
      <div class="study-guide-grid">
        <div class="study-guide-card learn"><b>怎么学</b>${esc(guide.learn || '')}</div>
        <div class="study-guide-card understand"><b>怎么理解</b>${esc(guide.understand || '')}</div>
        <div class="study-guide-card analyze"><b>怎么分析</b>${esc(guide.analyze || '')}</div>
      </div>

      <h4 class="study-section-title">每日任务（点 Day 可以展开/收起）</h4>
      ${daysHtml || '<div class="study-empty-day">当前模式下没有任务。</div>'}
    `;
  }

  function showStudySection(sectionId, keepScroll = false) {
    const plan = getStudyPlan();
    if (!plan || !el.studyContent) return;

    const previousScroll = el.studyContent.scrollTop;
    currentStudySection = sectionId || 'overview';
    renderStudyNav();

    if (currentStudySection === 'overview') {
      renderStudyOverview();
    } else {
      const week = (plan.weeks || []).find((item) => item.id === currentStudySection);
      if (week) {
        renderStudyWeek(week);
      } else {
        const method = (plan.methods || []).find((item) => item.id === currentStudySection);
        if (method) el.studyContent.innerHTML = method.html || '';
        else renderStudyOverview();
      }
    }

    el.studyContent.scrollTop = keepScroll ? previousScroll : 0;

    if (studyFocusTaskId) {
      const target = el.studyContent.querySelector(`[data-study-task="${studyFocusTaskId}"]`);
      studyFocusTaskId = null;
      if (target) {
        setTimeout(() => target.scrollIntoView({ block: 'center', behavior: 'smooth' }), 60);
      }
    }
  }

  function refreshStudySection() {
    showStudySection(currentStudySection, true);
  }

  function toggleStudyTask(taskId) {
    const progress = getStudyProgress();
    if (progress[taskId]) delete progress[taskId];
    else progress[taskId] = true;
    saveStudyProgress(progress);
    Object.keys(studyOpenDays).forEach((key) => delete studyOpenDays[key]);
    refreshStudySection();
  }

  function markStudyTasksForProblem(problemId) {
    const tasks = getAllStudyTasks().filter((task) =>
      task.type === 'problem' && task.problemId === problemId
    );
    if (!tasks.length) return;

    const progress = getStudyProgress();
    const nextTask = tasks.find((task) => !progress[task.id]);
    if (!nextTask) return;

    progress[nextTask.id] = true;
    saveStudyProgress(progress);

    if (el.studyModal && !el.studyModal.classList.contains('hidden')) {
      refreshStudySection();
    }
  }

  function openStudyPlan() {
    if (!el.studyModal) return;
    closeGlossary();
    el.studyModal.classList.remove('hidden');
    document.body.classList.add('study-open');
    showStudySection(currentStudySection || 'overview');
    setTimeout(() => {
      if (el.btnCloseStudy) el.btnCloseStudy.focus();
    }, 30);
  }

  function closeStudyPlan() {
    if (!el.studyModal || el.studyModal.classList.contains('hidden')) return;
    el.studyModal.classList.add('hidden');
    document.body.classList.remove('study-open');
    if (el.btnStudyPlan) el.btnStudyPlan.focus();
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
    const f = (name, detail, doc) => ({ name, kind: 'property', detail, doc });

    const scanner = [
      m('nextInt', 'Scanner → int', '读取下一个整数（int）'),
      m('nextLong', 'Scanner → long', '读取下一个长整数（long）'),
      m('nextShort', 'Scanner → short', '读取下一个短整数（short）'),
      m('nextByte', 'Scanner → byte', '读取下一个字节（byte）'),
      m('nextDouble', 'Scanner → double', '读取下一个浮点数（double）'),
      m('nextFloat', 'Scanner → float', '读取下一个浮点数（float）'),
      m('next', 'Scanner → String', '读取下一个字符串（遇到空白结束）'),
      m('nextLine', 'Scanner → String', '读取一整行字符串'),
      m('nextBoolean', 'Scanner → boolean', '读取下一个布尔值'),
      m('nextBigInteger', 'Scanner → BigInteger', '读取下一个大整数'),
      m('nextBigDecimal', 'Scanner → BigDecimal', '读取下一个大浮点数'),
      m('hasNext', 'Scanner → boolean', '是否还有下一个输入'),
      m('hasNextInt', 'Scanner → boolean', '下一个输入是否是整数'),
      m('hasNextLong', 'Scanner → boolean', '下一个输入是否是长整数'),
      m('hasNextDouble', 'Scanner → boolean', '下一个输入是否是浮点数'),
      m('hasNextLine', 'Scanner → boolean', '是否还有下一行'),
      m('hasNextBoolean', 'Scanner → boolean', '下一个输入是否是布尔值'),
      m('useDelimiter', 'Scanner → Scanner', '设置分隔符', ['pattern']),
      m('skip', 'Scanner → Scanner', '跳过匹配的输入', ['pattern']),
      m('close', 'Scanner → void', '关闭 Scanner')
    ];

    const str = [
      m('valueOf', 'String → String', '把参数转成字符串（静态）', ['value']),
      m('valueOf', 'String → String', '把整数转成字符串（静态）', ['intValue']),
      m('valueOf', 'String → String', '把字符数组转成字符串（静态）', ['charArray']),
      m('format', 'String → String', '按格式串生成字符串（静态）', ['format', 'args']),
      m('join', 'String → String', '用分隔符拼接多个元素（静态）', ['delimiter', 'elements']),
      m('length', 'String → int', '返回字符串长度'),
      m('charAt', 'String → char', '取指定下标处的字符', ['index']),
      m('substring', 'String → String', '从 begin 截取到末尾', ['begin']),
      m('substring', 'String → String', '截取 [begin, end)', ['begin', 'end']),
      m('equals', 'String → boolean', '判断两个字符串内容是否相等', ['other']),
      m('equalsIgnoreCase', 'String → boolean', '忽略大小写比较是否相等', ['other']),
      m('indexOf', 'String → int', '查找子串第一次出现的下标', ['target']),
      m('indexOf', 'String → int', '从 fromIndex 开始查找子串下标', ['target', 'fromIndex']),
      m('lastIndexOf', 'String → int', '查找子串最后一次出现的下标', ['target']),
      m('contains', 'String → boolean', '是否包含某个子串', ['target']),
      m('startsWith', 'String → boolean', '是否以某个前缀开头', ['prefix']),
      m('endsWith', 'String → boolean', '是否以某个后缀结尾', ['suffix']),
      m('isEmpty', 'String → boolean', '字符串是否为空（长度为 0）'),
      m('isBlank', 'String → boolean', '字符串是否只包含空白字符'),
      m('trim', 'String → String', '去掉首尾空白'),
      m('strip', 'String → String', '去掉首尾空白（支持 Unicode）'),
      m('toLowerCase', 'String → String', '转成小写'),
      m('toUpperCase', 'String → String', '转成大写'),
      m('toCharArray', 'String → char[]', '转成字符数组'),
      m('split', 'String → String[]', '按正则切分字符串', ['regex']),
      m('split', 'String → String[]', '按正则切分并限制份数', ['regex', 'limit']),
      m('replace', 'String → String', '替换子串', ['target', 'replacement']),
      m('replaceAll', 'String → String', '按正则替换所有匹配', ['regex', 'replacement']),
      m('replaceFirst', 'String → String', '按正则替换第一个匹配', ['regex', 'replacement']),
      m('matches', 'String → boolean', '整个字符串是否匹配正则', ['regex']),
      m('compareTo', 'String → int', '按字典序比较', ['other']),
      m('compareToIgnoreCase', 'String → int', '忽略大小写按字典序比较', ['other']),
      m('concat', 'String → String', '拼接字符串', ['other']),
      m('repeat', 'String → String', '重复 n 次得到新字符串', ['count']),
      m('codePointAt', 'String → int', '返回下标处的 Unicode 码点', ['index']),
      m('getBytes', 'String → byte[]', '转成字节数组'),
      m('intern', 'String → String', '返回常量池中的字符串'),
      m('hashCode', 'String → int', '返回哈希值')
    ];

    const stringBuilder = [
      m('append', 'StringBuilder → StringBuilder', '在末尾追加字符串', ['str']),
      m('append', 'StringBuilder → StringBuilder', '在末尾追加整数', ['intValue']),
      m('append', 'StringBuilder → StringBuilder', '在末尾追加字符', ['charValue']),
      m('append', 'StringBuilder → StringBuilder', '在末尾追加长整数', ['longValue']),
      m('append', 'StringBuilder → StringBuilder', '在末尾追加对象', ['obj']),
      m('append', 'StringBuilder → StringBuilder', '在末尾追加字符数组', ['charArray']),
      m('append', 'StringBuilder → StringBuilder', '在末尾追加布尔值', ['booleanValue']),
      m('append', 'StringBuilder → StringBuilder', '在末尾追加双精度数', ['doubleValue']),
      m('toString', 'StringBuilder → String', '转成 String'),
      m('reverse', 'StringBuilder → StringBuilder', '反转字符串'),
      m('length', 'StringBuilder → int', '返回长度'),
      m('charAt', 'StringBuilder → char', '取指定下标字符', ['index']),
      m('setCharAt', 'StringBuilder → void', '修改指定下标字符', ['index', 'ch']),
      m('setLength', 'StringBuilder → void', '修改长度', ['newLength']),
      m('delete', 'StringBuilder → StringBuilder', '删除 [start, end) 区间', ['start', 'end']),
      m('deleteCharAt', 'StringBuilder → StringBuilder', '删除指定下标字符', ['index']),
      m('insert', 'StringBuilder → StringBuilder', '在指定位置插入内容', ['index', 'value']),
      m('replace', 'StringBuilder → StringBuilder', '替换 [start, end) 区间', ['start', 'end', 'str']),
      m('substring', 'StringBuilder → String', '截取子串', ['begin']),
      m('substring', 'StringBuilder → String', '截取 [begin, end)', ['begin', 'end']),
      m('indexOf', 'StringBuilder → int', '查找子串下标', ['str']),
      m('lastIndexOf', 'StringBuilder → int', '查找子串最后出现的下标', ['str']),
      m('capacity', 'StringBuilder → int', '返回当前容量'),
      m('ensureCapacity', 'StringBuilder → void', '确保容量至少为最小值', ['minimumCapacity']),
      m('appendCodePoint', 'StringBuilder → StringBuilder', '追加 Unicode 码点', ['codePoint'])
    ];

    const collection = [
      m('add', 'Collection → boolean', '添加元素', ['element']),
      m('remove', 'Collection → boolean', '删除元素', ['element']),
      m('contains', 'Collection → boolean', '是否包含某个元素', ['element']),
      m('size', 'Collection → int', '返回元素个数'),
      m('isEmpty', 'Collection → boolean', '是否为空'),
      m('clear', 'Collection → void', '清空'),
      m('addAll', 'Collection → boolean', '添加另一个集合的全部元素', ['collection']),
      m('removeAll', 'Collection → boolean', '删除与另一个集合相同的元素', ['collection']),
      m('retainAll', 'Collection → boolean', '只保留与另一个集合相同的元素', ['collection']),
      m('containsAll', 'Collection → boolean', '是否包含另一个集合的全部元素', ['collection']),
      m('removeIf', 'Collection → boolean', '删除满足条件的元素', ['filter']),
      m('toArray', 'Collection → Object[]', '转换成数组'),
      m('iterator', 'Collection → Iterator', '获取迭代器'),
      m('forEach', 'Collection → void', '遍历每个元素', ['action']),
      m('stream', 'Collection → Stream', '转换成流')
    ];

    const list = [
      m('add', 'List → boolean', '在末尾添加元素', ['element']),
      m('add', 'List → void', '在下标 index 处插入元素', ['index', 'element']),
      m('get', 'List → E', '获取下标 index 处的元素', ['index']),
      m('set', 'List → E', '修改下标 index 处的元素', ['index', 'element']),
      m('remove', 'List → E', '删除下标 index 处的元素', ['index']),
      m('remove', 'List → boolean', '删除指定元素', ['element']),
      m('size', 'List → int', '返回元素个数'),
      m('isEmpty', 'List → boolean', '列表是否为空'),
      m('contains', 'List → boolean', '是否包含某个元素', ['element']),
      m('indexOf', 'List → int', '查找元素第一次出现的下标', ['element']),
      m('lastIndexOf', 'List → int', '查找元素最后一次出现的下标', ['element']),
      m('clear', 'List → void', '清空列表'),
      m('sort', 'List → void', '按比较器排序', ['comparator']),
      m('subList', 'List → List', '截取子列表 [fromIndex, toIndex)', ['fromIndex', 'toIndex']),
      m('addAll', 'List → boolean', '在末尾添加另一个集合的全部元素', ['collection']),
      m('addAll', 'List → boolean', '从 index 开始插入另一个集合', ['index', 'collection']),
      m('removeIf', 'List → boolean', '删除满足条件的元素', ['filter']),
      m('removeAll', 'List → boolean', '删除与另一个集合相同的元素', ['collection']),
      m('retainAll', 'List → boolean', '只保留与另一个集合相同的元素', ['collection']),
      m('containsAll', 'List → boolean', '是否包含另一个集合的全部元素', ['collection']),
      m('replaceAll', 'List → void', '对每个元素应用替换函数', ['operator']),
      m('toArray', 'List → Object[]', '转换成数组'),
      m('toArray', 'List → T[]', '转换成指定类型的数组', ['array']),
      m('iterator', 'List → Iterator', '获取迭代器'),
      m('listIterator', 'List → ListIterator', '获取列表迭代器'),
      m('forEach', 'List → void', '遍历每个元素', ['action']),
      m('stream', 'List → Stream', '转换成流'),
      m('parallelStream', 'List → Stream', '转换成并行流')
    ];

    const map = [
      m('put', 'Map → V', '存入键值对 key → value', ['key', 'value']),
      m('get', 'Map → V', '根据 key 取值', ['key']),
      m('getOrDefault', 'Map → V', '取不到时返回默认值', ['key', 'defaultValue']),
      m('putIfAbsent', 'Map → V', 'key 不存在时才存入', ['key', 'value']),
      m('computeIfAbsent', 'Map → V', 'key 不存在时计算并存入', ['key', 'mappingFunction']),
      m('computeIfPresent', 'Map → V', 'key 存在时重新计算', ['key', 'remappingFunction']),
      m('compute', 'Map → V', '根据 key 和旧值计算新值', ['key', 'remappingFunction']),
      m('merge', 'Map → V', '合并键值对', ['key', 'value', 'remappingFunction']),
      m('containsKey', 'Map → boolean', '是否包含某个 key', ['key']),
      m('containsValue', 'Map → boolean', '是否包含某个 value', ['value']),
      m('remove', 'Map → V', '删除某个 key', ['key']),
      m('remove', 'Map → boolean', 'key 与 value 都匹配时删除', ['key', 'value']),
      m('replace', 'Map → V', 'key 存在时替换值', ['key', 'value']),
      m('size', 'Map → int', '返回键值对数量'),
      m('isEmpty', 'Map → boolean', '是否为空'),
      m('clear', 'Map → void', '清空'),
      m('keySet', 'Map → Set', '获取所有 key'),
      m('values', 'Map → Collection', '获取所有 value'),
      m('entrySet', 'Map → Set', '获取所有键值对'),
      m('forEach', 'Map → void', '遍历每个键值对', ['action']),
      m('putAll', 'Map → void', '放入另一个 Map 的全部键值对', ['map']),
      m('equals', 'Map → boolean', '判断两个 Map 是否相等', ['other']),
      m('hashCode', 'Map → int', '返回哈希值')
    ];

    const set = [
      m('add', 'Set → boolean', '添加元素', ['element']),
      m('addAll', 'Set → boolean', '添加另一个集合的全部元素', ['collection']),
      m('contains', 'Set → boolean', '是否包含某个元素', ['element']),
      m('containsAll', 'Set → boolean', '是否包含另一个集合的全部元素', ['collection']),
      m('remove', 'Set → boolean', '删除元素', ['element']),
      m('removeAll', 'Set → boolean', '删除与另一个集合相同的元素', ['collection']),
      m('retainAll', 'Set → boolean', '只保留与另一个集合相同的元素', ['collection']),
      m('size', 'Set → int', '返回元素个数'),
      m('isEmpty', 'Set → boolean', '是否为空'),
      m('clear', 'Set → void', '清空集合'),
      m('iterator', 'Set → Iterator', '获取迭代器'),
      m('forEach', 'Set → void', '遍历每个元素', ['action']),
      m('toArray', 'Set → Object[]', '转换成数组'),
      m('stream', 'Set → Stream', '转换成流')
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
      m('offerFirst', 'Deque → boolean', '加入队头', ['element']),
      m('offerLast', 'Deque → boolean', '加入队尾', ['element']),
      m('removeFirst', 'Deque → E', '删除并返回队头'),
      m('removeLast', 'Deque → E', '删除并返回队尾'),
      m('pollFirst', 'Deque → E', '弹出队头'),
      m('pollLast', 'Deque → E', '弹出队尾'),
      m('peekFirst', 'Deque → E', '查看队头'),
      m('peekLast', 'Deque → E', '查看队尾'),
      m('getFirst', 'Deque → E', '查看队头（为空抛异常）'),
      m('getLast', 'Deque → E', '查看队尾（为空抛异常）'),
      m('remove', 'Deque → E', '删除并返回队头'),
      m('element', 'Deque → E', '查看队头（为空抛异常）'),
      m('contains', 'Deque → boolean', '是否包含某个元素', ['element']),
      m('isEmpty', 'Deque → boolean', '是否为空'),
      m('size', 'Deque → int', '返回元素个数'),
      m('clear', 'Deque → void', '清空'),
      m('iterator', 'Deque → Iterator', '获取迭代器'),
      m('descendingIterator', 'Deque → Iterator', '获取逆序迭代器')
    ];

    const queue = [
      m('offer', 'Queue → boolean', '加入队尾', ['element']),
      m('poll', 'Queue → E', '弹出队头'),
      m('peek', 'Queue → E', '查看队头但不弹出'),
      m('add', 'Queue → boolean', '加入队尾', ['element']),
      m('remove', 'Queue → E', '删除并返回队头'),
      m('element', 'Queue → E', '查看队头（为空抛异常）'),
      m('isEmpty', 'Queue → boolean', '是否为空'),
      m('size', 'Queue → int', '返回元素个数'),
      m('clear', 'Queue → void', '清空'),
      m('contains', 'Queue → boolean', '是否包含某个元素', ['element']),
      m('iterator', 'Queue → Iterator', '获取迭代器')
    ];

    const priorityQueue = queue.concat([
      m('comparator', 'PriorityQueue → Comparator', '返回当前使用的比较器')
    ]);

    const stack = [
      m('push', 'Stack → E', '压入栈顶', ['element']),
      m('pop', 'Stack → E', '弹出栈顶'),
      m('peek', 'Stack → E', '查看栈顶'),
      m('empty', 'Stack → boolean', '栈是否为空'),
      m('search', 'Stack → int', '从栈顶往下查找元素位置（1 开始）', ['element']),
      m('isEmpty', 'Stack → boolean', '是否为空'),
      m('size', 'Stack → int', '返回元素个数'),
      m('contains', 'Stack → boolean', '是否包含某个元素', ['element']),
      m('clear', 'Stack → void', '清空'),
      m('get', 'Stack → E', '获取下标处的元素', ['index']),
      m('set', 'Stack → E', '修改下标处的元素', ['index', 'element'])
    ];

    const array = [
      f('length', '数组长度（属性）', '数组的 length 是属性，不是方法，不需要加括号。例如 a.length。')
    ];

    const object = [
      m('toString', 'Object → String', '转成字符串'),
      m('equals', 'Object → boolean', '判断是否相等', ['other']),
      m('hashCode', 'Object → int', '返回哈希值'),
      m('getClass', 'Object → Class', '获取运行时类型')
    ];

    const math = [
      f('PI', 'Math → double', '圆周率 π ≈ 3.141592653589793'),
      f('E', 'Math → double', '自然常数 e ≈ 2.718281828459045'),
      m('abs', 'Math → int/long/double', '取绝对值', ['value']),
      m('max', 'Math → int/long/double', '取较大值', ['a', 'b']),
      m('min', 'Math → int/long/double', '取较小值', ['a', 'b']),
      m('floorDiv', 'Math → int/long', '向下取整的整数除法', ['x', 'y']),
      m('floorMod', 'Math → int/long', '向下取整的取模（结果非负）', ['x', 'y']),
      m('sqrt', 'Math → double', '开平方', ['value']),
      m('cbrt', 'Math → double', '开立方', ['value']),
      m('pow', 'Math → double', '计算 a 的 b 次方', ['a', 'b']),
      m('exp', 'Math → double', '计算 e 的 x 次方', ['x']),
      m('log', 'Math → double', '自然对数 ln(x)', ['x']),
      m('log10', 'Math → double', '以 10 为底的对数', ['x']),
      m('floor', 'Math → double', '向下取整', ['value']),
      m('ceil', 'Math → double', '向上取整', ['value']),
      m('round', 'Math → long', '四舍五入', ['value']),
      m('sin', 'Math → double', '正弦', ['angle']),
      m('cos', 'Math → double', '余弦', ['angle']),
      m('tan', 'Math → double', '正切', ['angle']),
      m('atan2', 'Math → double', '计算 atan(y / x)', ['y', 'x']),
      m('hypot', 'Math → double', '计算 √(x² + y²)', ['x', 'y']),
      m('signum', 'Math → int/double', '符号函数（-1 / 0 / 1）', ['value']),
      m('addExact', 'Math → int/long', '加法并检查溢出', ['x', 'y']),
      m('subtractExact', 'Math → int/long', '减法并检查溢出', ['x', 'y']),
      m('multiplyExact', 'Math → int/long', '乘法并检查溢出', ['x', 'y']),
      m('toIntExact', 'Math → int', 'long 转 int 并检查溢出', ['value']),
      m('random', 'Math → double', '返回 [0, 1) 随机数')
    ];

    const arrays = [
      m('sort', 'Arrays → void', '把数组按升序排序', ['array']),
      m('sort', 'Arrays → void', '对 [fromIndex, toIndex) 区间排序', ['array', 'fromIndex', 'toIndex']),
      m('sort', 'Arrays → void', '按比较器排序', ['array', 'comparator']),
      m('toString', 'Arrays → String', '把数组转成可读字符串', ['array']),
      m('deepToString', 'Arrays → String', '把二维/嵌套数组转成字符串', ['array']),
      m('equals', 'Arrays → boolean', '判断两个数组内容是否相等', ['a', 'b']),
      m('deepEquals', 'Arrays → boolean', '判断两个嵌套数组是否相等', ['a', 'b']),
      m('fill', 'Arrays → void', '把数组全部填成某个值', ['array', 'value']),
      m('fill', 'Arrays → void', '把 [fromIndex, toIndex) 填成某个值', ['array', 'fromIndex', 'toIndex', 'value']),
      m('copyOf', 'Arrays → T[]', '复制数组并指定新长度', ['array', 'newLength']),
      m('copyOfRange', 'Arrays → T[]', '复制 [from, to) 区间', ['array', 'from', 'to']),
      m('binarySearch', 'Arrays → int', '在有序数组中二分查找', ['array', 'key']),
      m('binarySearch', 'Arrays → int', '在有序数组的区间内二分查找', ['array', 'fromIndex', 'toIndex', 'key']),
      m('asList', 'Arrays → List', '把数据转成 List', ['values']),
      m('hashCode', 'Arrays → int', '计算数组的哈希值', ['array']),
      m('stream', 'Arrays → Stream', '把数组转成流', ['array']),
      m('compare', 'Arrays → int', '按字典序比较两个数组', ['a', 'b']),
      m('mismatch', 'Arrays → int', '返回两个数组第一个不同的下标', ['a', 'b'])
    ];

    const collections = [
      m('sort', 'Collections → void', '把列表按升序排序', ['list']),
      m('sort', 'Collections → void', '把列表按比较器排序', ['list', 'comparator']),
      m('reverse', 'Collections → void', '反转列表', ['list']),
      m('shuffle', 'Collections → void', '随机打乱列表', ['list']),
      m('swap', 'Collections → void', '交换列表中的两个元素', ['list', 'i', 'j']),
      m('min', 'Collections → E', '返回集合中的最小值', ['collection']),
      m('min', 'Collections → E', '按比较器返回最小值', ['collection', 'comparator']),
      m('max', 'Collections → E', '返回集合中的最大值', ['collection']),
      m('max', 'Collections → E', '按比较器返回最大值', ['collection', 'comparator']),
      m('frequency', 'Collections → int', '统计元素出现的次数', ['collection', 'element']),
      m('binarySearch', 'Collections → int', '在有序列表中二分查找', ['list', 'key']),
      m('binarySearch', 'Collections → int', '按比较器二分查找', ['list', 'key', 'comparator']),
      m('emptyList', 'Collections → List', '返回空列表（静态）'),
      m('singletonList', 'Collections → List', '返回只含一个元素的列表（静态）', ['element']),
      m('nCopies', 'Collections → List', '返回 n 个相同元素的列表（静态）', ['n', 'element']),
      m('fill', 'Collections → void', '用指定值填充列表', ['list', 'element']),
      m('rotate', 'Collections → void', '循环移动列表元素', ['list', 'distance']),
      m('disjoint', 'Collections → boolean', '两个集合是否没有公共元素', ['list1', 'list2']),
      m('unmodifiableList', 'Collections → List', '返回不可修改的列表', ['list']),
      m('unmodifiableMap', 'Collections → Map', '返回不可修改的 Map', ['map']),
      m('unmodifiableSet', 'Collections → Set', '返回不可修改的 Set', ['set']),
      m('addAll', 'Collections → boolean', '把多个元素加入集合', ['collection', 'elements']),
      m('copy', 'Collections → void', '把 src 复制到 dest', ['dest', 'src']),
      m('replaceAll', 'Collections → boolean', '把列表中所有 oldVal 替换为 newVal', ['list', 'oldVal', 'newVal']),
      m('reverseOrder', 'Collections → Comparator', '返回逆序比较器（静态）')
    ];

    const printStream = [
      m('print', 'PrintStream → void', '输出不换行', ['value']),
      m('println', 'PrintStream → void', '输出并换行', ['value']),
      m('println', 'PrintStream → void', '输出一个换行'),
      m('printf', 'PrintStream → PrintStream', '格式化输出', ['format', 'args']),
      m('format', 'PrintStream → PrintStream', '格式化输出', ['format', 'args']),
      m('flush', 'PrintStream → void', '刷新缓冲区'),
      m('write', 'PrintStream → void', '写入字节', ['b']),
      m('append', 'PrintStream → PrintStream', '追加字符', ['c']),
      m('checkError', 'PrintStream → boolean', '检查是否发生错误'),
      m('close', 'PrintStream → void', '关闭流')
    ];

    const system = [
      f('out', 'System → PrintStream', '标准输出流，例如 System.out.println(...)'),
      f('err', 'System → PrintStream', '标准错误输出流'),
      f('in', 'System → InputStream', '标准输入流，用于 new Scanner(System.in)'),
      m('currentTimeMillis', 'System → long', '当前时间的毫秒时间戳（静态）'),
      m('nanoTime', 'System → long', '纳秒级计时（静态）'),
      m('arraycopy', 'System → void', '复制数组的一段（静态）', ['src', 'srcPos', 'dest', 'destPos', 'length']),
      m('exit', 'System → void', '退出程序（静态）', ['status']),
      m('getenv', 'System → String', '读取环境变量（静态）', ['name']),
      m('getProperty', 'System → String', '读取系统属性（静态）', ['key']),
      m('lineSeparator', 'System → String', '返回系统换行符（静态）'),
      m('identityHashCode', 'System → int', '返回对象的身份哈希值（静态）', ['obj'])
    ];

    const objects = [
      m('equals', 'Objects → boolean', '安全地比较两个对象（静态）', ['a', 'b']),
      m('deepEquals', 'Objects → boolean', '深度比较两个对象（静态）', ['a', 'b']),
      m('hashCode', 'Objects → int', '计算对象哈希值（静态）', ['obj']),
      m('hash', 'Objects → int', '计算多个值的组合哈希（静态）', ['values']),
      m('toString', 'Objects → String', '安全地转成字符串（静态）', ['obj']),
      m('toString', 'Objects → String', '为空时返回默认值（静态）', ['obj', 'nullDefault']),
      m('isNull', 'Objects → boolean', '是否为 null（静态）', ['obj']),
      m('nonNull', 'Objects → boolean', '是否不为 null（静态）', ['obj']),
      m('requireNonNull', 'Objects → T', '为 null 时抛出异常（静态）', ['obj']),
      m('requireNonNull', 'Objects → T', '为 null 时抛出带消息的异常（静态）', ['obj', 'message']),
      m('requireNonNullElse', 'Objects → T', '为 null 时返回默认值（静态）', ['obj', 'defaultObj']),
      m('compare', 'Objects → int', '按比较器比较两个对象（静态）', ['a', 'b', 'comparator'])
    ];

    const optional = [
      m('empty', 'Optional → Optional', '返回空 Optional（静态）'),
      m('of', 'Optional → Optional', '包装非空值（静态）', ['value']),
      m('ofNullable', 'Optional → Optional', '包装可能为空的值（静态）', ['value']),
      m('get', 'Optional → T', '取出值（为空会抛异常）'),
      m('isPresent', 'Optional → boolean', '是否包含值'),
      m('isEmpty', 'Optional → boolean', '是否为空'),
      m('ifPresent', 'Optional → void', '有值时执行动作', ['action']),
      m('ifPresentOrElse', 'Optional → void', '有值/无值分别执行', ['action', 'emptyAction']),
      m('orElse', 'Optional → T', '为空时返回默认值', ['other']),
      m('orElseGet', 'Optional → T', '为空时调用函数生成默认值', ['supplier']),
      m('orElseThrow', 'Optional → T', '为空时抛出异常'),
      m('map', 'Optional → Optional', '对值做映射', ['mapper']),
      m('flatMap', 'Optional → Optional', '对值做映射并展平', ['mapper']),
      m('filter', 'Optional → Optional', '按条件过滤', ['predicate']),
      m('stream', 'Optional → Stream', '转换成流')
    ];

    const comparator = [
      m('naturalOrder', 'Comparator → Comparator', '自然顺序比较器（静态）'),
      m('reverseOrder', 'Comparator → Comparator', '逆序比较器（静态）'),
      m('comparing', 'Comparator → Comparator', '按提取的键比较（静态）', ['keyExtractor']),
      m('comparingInt', 'Comparator → Comparator', '按提取的 int 键比较（静态）', ['keyExtractor']),
      m('comparingLong', 'Comparator → Comparator', '按提取的 long 键比较（静态）', ['keyExtractor']),
      m('comparingDouble', 'Comparator → Comparator', '按提取的 double 键比较（静态）', ['keyExtractor']),
      m('reversed', 'Comparator → Comparator', '返回逆序比较器'),
      m('thenComparing', 'Comparator → Comparator', '次级比较器', ['other']),
      m('thenComparingInt', 'Comparator → Comparator', '次级 int 键比较器', ['keyExtractor']),
      m('thenComparingLong', 'Comparator → Comparator', '次级 long 键比较器', ['keyExtractor']),
      m('thenComparingDouble', 'Comparator → Comparator', '次级 double 键比较器', ['keyExtractor']),
      m('nullsFirst', 'Comparator → Comparator', 'null 排在前面（静态）', ['comparator']),
      m('nullsLast', 'Comparator → Comparator', 'null 排在后面（静态）', ['comparator']),
      m('compare', 'Comparator → int', '比较两个元素', ['a', 'b'])
    ];

    const bigInteger = [
      f('ZERO', 'BigInteger → BigInteger', '常量 0'),
      f('ONE', 'BigInteger → BigInteger', '常量 1'),
      f('TEN', 'BigInteger → BigInteger', '常量 10'),
      m('valueOf', 'BigInteger → BigInteger', '把 long 转成 BigInteger（静态）', ['value']),
      m('add', 'BigInteger → BigInteger', '加法', ['val']),
      m('subtract', 'BigInteger → BigInteger', '减法', ['val']),
      m('multiply', 'BigInteger → BigInteger', '乘法', ['val']),
      m('divide', 'BigInteger → BigInteger', '整除', ['val']),
      m('remainder', 'BigInteger → BigInteger', '取余', ['val']),
      m('mod', 'BigInteger → BigInteger', '取模（结果非负）', ['m']),
      m('modPow', 'BigInteger → BigInteger', '模幂运算', ['exponent', 'm']),
      m('modInverse', 'BigInteger → BigInteger', '模逆元', ['m']),
      m('gcd', 'BigInteger → BigInteger', '最大公约数', ['val']),
      m('pow', 'BigInteger → BigInteger', '幂运算', ['exponent']),
      m('abs', 'BigInteger → BigInteger', '绝对值'),
      m('negate', 'BigInteger → BigInteger', '取相反数'),
      m('signum', 'BigInteger → int', '符号函数'),
      m('compareTo', 'BigInteger → int', '比较大小', ['val']),
      m('equals', 'BigInteger → boolean', '判断是否相等', ['x']),
      m('min', 'BigInteger → BigInteger', '较小值', ['val']),
      m('max', 'BigInteger → BigInteger', '较大值', ['val']),
      m('toString', 'BigInteger → String', '转成十进制字符串'),
      m('toString', 'BigInteger → String', '按指定进制转成字符串', ['radix']),
      m('intValue', 'BigInteger → int', '转成 int'),
      m('longValue', 'BigInteger → long', '转成 long'),
      m('doubleValue', 'BigInteger → double', '转成 double'),
      m('bitLength', 'BigInteger → int', '二进制位数'),
      m('bitCount', 'BigInteger → int', '二进制中 1 的个数'),
      m('testBit', 'BigInteger → boolean', '测试第 n 位是否为 1', ['n']),
      m('setBit', 'BigInteger → BigInteger', '设置第 n 位为 1', ['n']),
      m('clearBit', 'BigInteger → BigInteger', '清除第 n 位', ['n']),
      m('isProbablePrime', 'BigInteger → boolean', '是否可能是质数', ['certainty']),
      m('nextProbablePrime', 'BigInteger → BigInteger', '下一个可能的质数')
    ];

    const bigDecimal = [
      f('ZERO', 'BigDecimal → BigDecimal', '常量 0'),
      f('ONE', 'BigDecimal → BigDecimal', '常量 1'),
      f('TEN', 'BigDecimal → BigDecimal', '常量 10'),
      m('valueOf', 'BigDecimal → BigDecimal', '把 double/long 转成 BigDecimal（静态）', ['value']),
      m('add', 'BigDecimal → BigDecimal', '加法', ['augend']),
      m('subtract', 'BigDecimal → BigDecimal', '减法', ['subtrahend']),
      m('multiply', 'BigDecimal → BigDecimal', '乘法', ['multiplicand']),
      m('divide', 'BigDecimal → BigDecimal', '除法', ['divisor']),
      m('divide', 'BigDecimal → BigDecimal', '除法并指定小数位和舍入模式', ['divisor', 'scale', 'roundingMode']),
      m('remainder', 'BigDecimal → BigDecimal', '取余', ['divisor']),
      m('setScale', 'BigDecimal → BigDecimal', '设置小数位数', ['newScale']),
      m('setScale', 'BigDecimal → BigDecimal', '设置小数位数和舍入模式', ['newScale', 'roundingMode']),
      m('compareTo', 'BigDecimal → int', '比较大小', ['val']),
      m('toPlainString', 'BigDecimal → String', '转成不带科学计数法的字符串'),
      m('toBigInteger', 'BigDecimal → BigInteger', '转成 BigInteger'),
      m('stripTrailingZeros', 'BigDecimal → BigDecimal', '去掉末尾的 0'),
      m('abs', 'BigDecimal → BigDecimal', '绝对值'),
      m('negate', 'BigDecimal → BigDecimal', '取相反数'),
      m('pow', 'BigDecimal → BigDecimal', '幂运算', ['n']),
      m('scale', 'BigDecimal → int', '小数位数'),
      m('precision', 'BigDecimal → int', '有效数字位数'),
      m('intValue', 'BigDecimal → int', '转成 int'),
      m('longValue', 'BigDecimal → long', '转成 long'),
      m('doubleValue', 'BigDecimal → double', '转成 double')
    ];

    const integer = [
      f('MAX_VALUE', 'Integer → int', 'int 的最大值 2147483647'),
      f('MIN_VALUE', 'Integer → int', 'int 的最小值 -2147483648'),
      f('SIZE', 'Integer → int', 'int 的二进制位数 32'),
      f('BYTES', 'Integer → int', 'int 的字节数 4'),
      m('parseInt', 'Integer → int', '把字符串解析成 int（静态）', ['s']),
      m('parseInt', 'Integer → int', '按指定进制把字符串解析成 int（静态）', ['s', 'radix']),
      m('valueOf', 'Integer → Integer', '把字符串转成 Integer（静态）', ['s']),
      m('valueOf', 'Integer → Integer', '把字符串按进制转成 Integer（静态）', ['s', 'radix']),
      m('valueOf', 'Integer → Integer', '把 int 转成 Integer（静态）', ['i']),
      m('toString', 'Integer → String', '把 int 转成字符串（静态）', ['i']),
      m('toString', 'Integer → String', '按指定进制转成字符串（静态）', ['i', 'radix']),
      m('toBinaryString', 'Integer → String', '转成二进制字符串（静态）', ['i']),
      m('toHexString', 'Integer → String', '转成十六进制字符串（静态）', ['i']),
      m('toOctalString', 'Integer → String', '转成八进制字符串（静态）', ['i']),
      m('compare', 'Integer → int', '比较两个 int（静态）', ['x', 'y']),
      m('max', 'Integer → int', '较大值（静态）', ['a', 'b']),
      m('min', 'Integer → int', '较小值（静态）', ['a', 'b']),
      m('sum', 'Integer → int', '求和（静态）', ['a', 'b']),
      m('bitCount', 'Integer → int', '二进制中 1 的个数（静态）', ['i']),
      m('highestOneBit', 'Integer → int', '最高位 1 对应的值（静态）', ['i']),
      m('lowestOneBit', 'Integer → int', '最低位 1 对应的值（静态）', ['i']),
      m('numberOfLeadingZeros', 'Integer → int', '前导 0 的个数（静态）', ['i']),
      m('numberOfTrailingZeros', 'Integer → int', '末尾 0 的个数（静态）', ['i']),
      m('reverse', 'Integer → int', '按位反转（静态）', ['i']),
      m('rotateLeft', 'Integer → int', '循环左移（静态）', ['i', 'distance']),
      m('rotateRight', 'Integer → int', '循环右移（静态）', ['i', 'distance']),
      m('signum', 'Integer → int', '符号函数（静态）', ['i']),
      m('hashCode', 'Integer → int', '返回哈希值（静态）', ['i']),
      m('equals', 'Integer → boolean', '判断是否相等', ['obj']),
      m('intValue', 'Integer → int', '转成 int'),
      m('longValue', 'Integer → long', '转成 long'),
      m('doubleValue', 'Integer → double', '转成 double'),
      m('byteValue', 'Integer → byte', '转成 byte'),
      m('shortValue', 'Integer → short', '转成 short'),
      m('floatValue', 'Integer → float', '转成 float')
    ];

    const longSpec = [
      f('MAX_VALUE', 'Long → long', 'long 的最大值 9223372036854775807'),
      f('MIN_VALUE', 'Long → long', 'long 的最小值 -9223372036854775808'),
      f('SIZE', 'Long → int', 'long 的二进制位数 64'),
      f('BYTES', 'Long → int', 'long 的字节数 8'),
      m('parseLong', 'Long → long', '把字符串解析成 long（静态）', ['s']),
      m('parseLong', 'Long → long', '按指定进制解析成 long（静态）', ['s', 'radix']),
      m('valueOf', 'Long → Long', '把字符串转成 Long（静态）', ['s']),
      m('valueOf', 'Long → Long', '把 long 转成 Long（静态）', ['l']),
      m('toString', 'Long → String', '把 long 转成字符串（静态）', ['i']),
      m('toBinaryString', 'Long → String', '转成二进制字符串（静态）', ['i']),
      m('toHexString', 'Long → String', '转成十六进制字符串（静态）', ['i']),
      m('compare', 'Long → int', '比较两个 long（静态）', ['x', 'y']),
      m('max', 'Long → long', '较大值（静态）', ['a', 'b']),
      m('min', 'Long → long', '较小值（静态）', ['a', 'b']),
      m('sum', 'Long → long', '求和（静态）', ['a', 'b']),
      m('bitCount', 'Long → int', '二进制中 1 的个数（静态）', ['i']),
      m('numberOfLeadingZeros', 'Long → int', '前导 0 的个数（静态）', ['i']),
      m('numberOfTrailingZeros', 'Long → int', '末尾 0 的个数（静态）', ['i']),
      m('signum', 'Long → int', '符号函数（静态）', ['i']),
      m('hashCode', 'Long → int', '返回哈希值（静态）', ['value']),
      m('equals', 'Long → boolean', '判断是否相等', ['obj']),
      m('longValue', 'Long → long', '转成 long'),
      m('intValue', 'Long → int', '转成 int'),
      m('doubleValue', 'Long → double', '转成 double'),
      m('floatValue', 'Long → float', '转成 float')
    ];

    const shortSpec = [
      f('MAX_VALUE', 'Short → short', 'short 的最大值 32767'),
      f('MIN_VALUE', 'Short → short', 'short 的最小值 -32768'),
      m('parseShort', 'Short → short', '把字符串解析成 short（静态）', ['s']),
      m('valueOf', 'Short → Short', '转成 Short（静态）', ['s']),
      m('toString', 'Short → String', '转成字符串（静态）', ['s']),
      m('compare', 'Short → int', '比较两个 short（静态）', ['x', 'y']),
      m('max', 'Short → short', '较大值（静态）', ['a', 'b']),
      m('min', 'Short → short', '较小值（静态）', ['a', 'b']),
      m('shortValue', 'Short → short', '转成 short'),
      m('intValue', 'Short → int', '转成 int')
    ];

    const byteSpec = [
      f('MAX_VALUE', 'Byte → byte', 'byte 的最大值 127'),
      f('MIN_VALUE', 'Byte → byte', 'byte 的最小值 -128'),
      m('parseByte', 'Byte → byte', '把字符串解析成 byte（静态）', ['s']),
      m('valueOf', 'Byte → Byte', '转成 Byte（静态）', ['s']),
      m('toString', 'Byte → String', '转成字符串（静态）', ['b']),
      m('compare', 'Byte → int', '比较两个 byte（静态）', ['x', 'y']),
      m('byteValue', 'Byte → byte', '转成 byte'),
      m('intValue', 'Byte → int', '转成 int')
    ];

    const doubleSpec = [
      f('MAX_VALUE', 'Double → double', 'double 最大值'),
      f('MIN_VALUE', 'Double → double', 'double 最小正数'),
      f('POSITIVE_INFINITY', 'Double → double', '正无穷大'),
      f('NEGATIVE_INFINITY', 'Double → double', '负无穷大'),
      f('NaN', 'Double → double', '非数字（Not a Number）'),
      f('EPSILON', 'Double → double', '最小精度单位'),
      m('parseDouble', 'Double → double', '把字符串解析成 double（静态）', ['s']),
      m('valueOf', 'Double → Double', '把字符串转成 Double（静态）', ['s']),
      m('valueOf', 'Double → Double', '把 double 转成 Double（静态）', ['d']),
      m('toString', 'Double → String', '转成字符串（静态）', ['d']),
      m('isNaN', 'Double → boolean', '是否为 NaN（静态）', ['d']),
      m('isInfinite', 'Double → boolean', '是否为无穷大（静态）', ['d']),
      m('isFinite', 'Double → boolean', '是否为有限数（静态）', ['d']),
      m('compare', 'Double → int', '比较两个 double（静态）', ['a', 'b']),
      m('max', 'Double → double', '较大值（静态）', ['a', 'b']),
      m('min', 'Double → double', '较小值（静态）', ['a', 'b']),
      m('sum', 'Double → double', '求和（静态）', ['a', 'b']),
      m('doubleValue', 'Double → double', '转成 double'),
      m('intValue', 'Double → int', '转成 int'),
      m('longValue', 'Double → long', '转成 long'),
      m('floatValue', 'Double → float', '转成 float')
    ];

    const floatSpec = [
      f('MAX_VALUE', 'Float → float', 'float 最大值'),
      f('MIN_VALUE', 'Float → float', 'float 最小正数'),
      f('POSITIVE_INFINITY', 'Float → float', '正无穷大'),
      f('NEGATIVE_INFINITY', 'Float → float', '负无穷大'),
      f('NaN', 'Float → float', '非数字（Not a Number）'),
      m('parseFloat', 'Float → float', '把字符串解析成 float（静态）', ['s']),
      m('valueOf', 'Float → Float', '把字符串转成 Float（静态）', ['s']),
      m('valueOf', 'Float → Float', '把 float 转成 Float（静态）', ['f']),
      m('toString', 'Float → String', '转成字符串（静态）', ['f']),
      m('isNaN', 'Float → boolean', '是否为 NaN（静态）', ['f']),
      m('isInfinite', 'Float → boolean', '是否为无穷大（静态）', ['f']),
      m('compare', 'Float → int', '比较两个 float（静态）', ['a', 'b']),
      m('max', 'Float → float', '较大值（静态）', ['a', 'b']),
      m('min', 'Float → float', '较小值（静态）', ['a', 'b']),
      m('sum', 'Float → float', '求和（静态）', ['a', 'b']),
      m('floatValue', 'Float → float', '转成 float'),
      m('intValue', 'Float → int', '转成 int'),
      m('longValue', 'Float → long', '转成 long'),
      m('doubleValue', 'Float → double', '转成 double')
    ];

    const character = [
      f('MAX_VALUE', 'Character → char', 'char 的最大值'),
      f('MIN_VALUE', 'Character → char', 'char 的最小值'),
      m('isDigit', 'Character → boolean', '是否为数字字符（静态）', ['ch']),
      m('isLetter', 'Character → boolean', '是否为字母（静态）', ['ch']),
      m('isLetterOrDigit', 'Character → boolean', '是否为字母或数字（静态）', ['ch']),
      m('isWhitespace', 'Character → boolean', '是否为空白字符（静态）', ['ch']),
      m('isSpaceChar', 'Character → boolean', '是否为空格字符（静态）', ['ch']),
      m('isUpperCase', 'Character → boolean', '是否为大写字母（静态）', ['ch']),
      m('isLowerCase', 'Character → boolean', '是否为小写字母（静态）', ['ch']),
      m('isAlphabetic', 'Character → boolean', '是否为字母（含 Unicode，静态）', ['ch']),
      m('toUpperCase', 'Character → char', '转成大写（静态）', ['ch']),
      m('toLowerCase', 'Character → char', '转成小写（静态）', ['ch']),
      m('getNumericValue', 'Character → int', '获取字符的数值（静态）', ['ch']),
      m('digit', 'Character → int', '按进制获取数字值（静态）', ['ch', 'radix']),
      m('valueOf', 'Character → Character', '把 char 转成 Character（静态）', ['ch']),
      m('compare', 'Character → int', '比较两个字符（静态）', ['a', 'b']),
      m('toString', 'Character → String', '转成字符串（静态）', ['ch']),
      m('charValue', 'Character → char', '转成 char'),
      m('equals', 'Character → boolean', '判断是否相等', ['obj']),
      m('hashCode', 'Character → int', '返回哈希值')
    ];

    const booleanSpec = [
      f('TRUE', 'Boolean → Boolean', '常量 true'),
      f('FALSE', 'Boolean → Boolean', '常量 false'),
      m('parseBoolean', 'Boolean → boolean', '把字符串解析成 boolean（静态）', ['s']),
      m('valueOf', 'Boolean → Boolean', '把字符串转成 Boolean（静态）', ['s']),
      m('valueOf', 'Boolean → Boolean', '把 boolean 转成 Boolean（静态）', ['b']),
      m('toString', 'Boolean → String', '转成字符串（静态）', ['b']),
      m('compare', 'Boolean → int', '比较两个 boolean（静态）', ['a', 'b']),
      m('logicalAnd', 'Boolean → boolean', '逻辑与（静态）', ['a', 'b']),
      m('logicalOr', 'Boolean → boolean', '逻辑或（静态）', ['a', 'b']),
      m('logicalXor', 'Boolean → boolean', '逻辑异或（静态）', ['a', 'b']),
      m('booleanValue', 'Boolean → boolean', '转成 boolean'),
      m('equals', 'Boolean → boolean', '判断是否相等', ['obj']),
      m('hashCode', 'Boolean → int', '返回哈希值')
    ];

    const iterator = [
      m('hasNext', 'Iterator → boolean', '是否还有下一个元素'),
      m('next', 'Iterator → E', '取出下一个元素'),
      m('remove', 'Iterator → void', '删除当前元素'),
      m('forEachRemaining', 'Iterator → void', '遍历剩余元素', ['action'])
    ];

    const linkedList = list.concat(deque);

    return {
      Scanner: scanner,
      String: str,
      StringBuilder: stringBuilder,
      StringBuffer: stringBuilder,
      Collection: collection,
      List: list,
      ArrayList: list,
      LinkedList: linkedList,
      Map: map,
      HashMap: map,
      LinkedHashMap: map,
      TreeMap: map,
      Set: set,
      HashSet: set,
      LinkedHashSet: set,
      TreeSet: set,
      Deque: deque,
      ArrayDeque: deque,
      Queue: queue,
      PriorityQueue: priorityQueue,
      Stack: stack,
      Math: math,
      Arrays: arrays,
      Collections: collections,
      PrintStream: printStream,
      System: system,
      Objects: objects,
      Optional: optional,
      Comparator: comparator,
      BigInteger: bigInteger,
      BigDecimal: bigDecimal,
      Integer: integer,
      Long: longSpec,
      Short: shortSpec,
      Byte: byteSpec,
      Double: doubleSpec,
      Float: floatSpec,
      Character: character,
      Boolean: booleanSpec,
      Iterator: iterator,
      Object: object,
      array
    };
  }

  const JAVA_MEMBER_SPECS = createJavaMemberSpecs();

  const JAVA_PRIMITIVES = new Set(['int', 'long', 'short', 'byte', 'double', 'float', 'char', 'boolean', 'void']);

  const JAVA_CLASS_SUGGESTIONS = [
    'Scanner', 'String', 'StringBuilder', 'StringBuffer', 'Integer', 'Long', 'Short', 'Byte',
    'Double', 'Float', 'Character', 'Boolean', 'Math', 'Arrays', 'Collections', 'System', 'Objects',
    'Optional', 'Comparator', 'BigInteger', 'BigDecimal', 'List', 'ArrayList', 'LinkedList',
    'Map', 'HashMap', 'LinkedHashMap', 'TreeMap', 'Set', 'HashSet', 'LinkedHashSet', 'TreeSet',
    'Collection', 'Deque', 'ArrayDeque', 'Queue', 'PriorityQueue', 'Stack', 'Iterator'
  ];

  const JAVA_SNIPPETS = [
    { label: 'main', detail: '主函数入口', insert: 'public static void main(String[] args) {\n    ${1}\n}' },
    { label: 'sout', detail: 'System.out.println();', insert: 'System.out.println(${1});' },
    { label: 'fori', detail: 'for (int i = 0; i < n; i++)', insert: 'for (int i = 0; i < ${1:n}; i++) {\n    ${2}\n}' },
    { label: 'foreach', detail: '增强 for 循环', insert: 'for (${1:Type} ${2:x} : ${3:collection}) {\n    ${4}\n}' },
    { label: 'while', detail: 'while 循环', insert: 'while (${1:condition}) {\n    ${2}\n}' },
    { label: 'if', detail: 'if 语句', insert: 'if (${1:condition}) {\n    ${2}\n}' },
    { label: 'scanner', detail: 'Scanner 读取输入', insert: 'Scanner sc = new Scanner(System.in);' },
    { label: 'sort', detail: 'Arrays.sort(arr)', insert: 'Arrays.sort(${1:arr});' },
    { label: 'parseInt', detail: 'Integer.parseInt(s)', insert: 'Integer.parseInt(${1:s})' },
    { label: 'parseLong', detail: 'Long.parseLong(s)', insert: 'Long.parseLong(${1:s})' },
    { label: 'max', detail: 'Math.max(a, b)', insert: 'Math.max(${1:a}, ${2:b})' },
    { label: 'min', detail: 'Math.min(a, b)', insert: 'Math.min(${1:a}, ${2:b})' }
  ];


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
    if (JAVA_PRIMITIVES.has(type)) return [];   // 基本类型没有方法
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
        const range = replaceRangeInJava(model, position, monaco);

        // 情况 1：成员访问（receiver.xxx）→ 根据接收者类型给出方法/字段补全
        const match = before.match(/([A-Za-z_$][\w$]*)\s*\.\s*([A-Za-z_$][\w$]*)?$/);
        if (match) {
          const receiver = match[1];
          const type = inferJavaReceiverType(model.getValue(), before, receiver);
          const specs = getJavaMemberSpecs(type);
          return {
            suggestions: specs.map((spec, index) => toJavaCompletionItem(monaco, spec, range, index)),
            incomplete: false
          };
        }

        // 情况 2：普通标识符输入 → 给出常用 JDK 类名和代码片段
        if (!/[A-Za-z_$][\w$]*$/.test(before)) return { suggestions: [] };

        const suggestions = [];
        let index = 0;

        for (const name of JAVA_CLASS_SUGGESTIONS) {
          suggestions.push({
            label: name,
            kind: monaco.languages.CompletionItemKind.Class,
            detail: 'JDK 常用类',
            filterText: name,
            insertText: name,
            range,
            sortText: '1' + String(index++).padStart(3, '0')
          });
        }

        for (const sn of JAVA_SNIPPETS) {
          const preview = sn.insert.replace(/\$\{\d+(?::([^}]*))?\}/g, (_, d) => d || '');
          suggestions.push({
            label: sn.label,
            kind: monaco.languages.CompletionItemKind.Snippet,
            detail: sn.detail,
            documentation: { value: '```java\n' + preview + '\n```' },
            filterText: sn.label,
            insertText: sn.insert,
            insertTextRules: monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet,
            range,
            sortText: '2' + String(index++).padStart(3, '0')
          });
        }

        return { suggestions, incomplete: false };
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
        markStudyTasksForProblem(problemId);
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
      el.btnGlossary.addEventListener('click', () => openGlossary());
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

    if (el.btnStudyPlan) {
      el.btnStudyPlan.addEventListener('click', openStudyPlan);
    }
    if (el.btnCloseStudy) {
      el.btnCloseStudy.addEventListener('click', closeStudyPlan);
    }
    if (el.studyModal) {
      el.studyModal.addEventListener('click', (event) => {
        if (event.target.closest('[data-study-close]')) {
          closeStudyPlan();
          return;
        }

        const modeBtn = event.target.closest('[data-study-mode]');
        if (modeBtn) {
          studyCoreOnly = !studyCoreOnly;
          setStorage(STUDY_CORE_KEY, studyCoreOnly ? '1' : '0');
          Object.keys(studyOpenDays).forEach((key) => delete studyOpenDays[key]);
          refreshStudySection();
          return;
        }

        const dayToggle = event.target.closest('[data-study-day-toggle]');
        if (dayToggle) {
          const [weekId, dayText] = dayToggle.dataset.studyDayToggle.split(':');
          const plan = getStudyPlan();
          const week = plan && (plan.weeks || []).find((item) => item.id === weekId);
          if (!week) return;
          const visibleIds = new Set(getVisibleWeekTaskIds(week));
          const openDays = getOpenDaySet(week, visibleIds, getStudyProgress());
          const day = Number(dayText);
          if (openDays.has(day)) openDays.delete(day);
          else openDays.add(day);
          refreshStudySection();
          return;
        }

        const focusBtn = event.target.closest('[data-study-focus]');
        if (focusBtn) {
          const location = getTaskLocation(focusBtn.dataset.studyFocus);
          if (!location) return;
          studyFocusTaskId = location.task.id;
          Object.keys(studyOpenDays).forEach((key) => delete studyOpenDays[key]);
          showStudySection(location.week.id);
          return;
        }

        const resetBtn = event.target.closest('[data-study-reset]');
        if (resetBtn) {
          if (window.confirm('确定要重置学习计划进度吗？')) {
            removeStorage(STUDY_PROGRESS_KEY);
            showStudySection('overview');
            showToast('学习进度已重置');
          }
          return;
        }

        const checkBtn = event.target.closest('[data-study-task]');
        if (checkBtn) {
          toggleStudyTask(checkBtn.dataset.studyTask);
          return;
        }

        const problemBtn = event.target.closest('[data-study-problem]');
        if (problemBtn) {
          if (state.running) {
            showToast('正在判题，请稍候…');
            return;
          }
          const id = problemBtn.dataset.studyProblem;
          closeStudyPlan();
          loadProblem(id);
          return;
        }

        const glossaryBtn = event.target.closest('[data-study-glossary]');
        if (glossaryBtn) {
          closeStudyPlan();
          openGlossary(glossaryBtn.dataset.studyGlossary);
          return;
        }

        const sectionBtn = event.target.closest('[data-study-section]');
        if (sectionBtn) {
          showStudySection(sectionBtn.dataset.studySection);
        }
      });
    }

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        closeStudyPlan();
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
