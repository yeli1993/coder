const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const MAX_OUTPUT = 1024 * 1024;
const MAX_ERRORS = 50;
const SUPPORTED = new Set(['java', 'python', 'javascript']);

const PY_CHECK_SCRIPT = [
  'import ast, json, sys',
  'src = open(sys.argv[1], encoding="utf-8").read()',
  'try:',
  '    ast.parse(src)',
  '    print("[]")',
  'except SyntaxError as e:',
  '    item = {',
  '        "line": e.lineno or 1,',
  '        "column": e.offset or 1,',
  '        "endLine": getattr(e, "end_lineno", None) or e.lineno or 1,',
  '        "endColumn": getattr(e, "end_offset", None) or e.offset or 1,',
  '        "message": e.msg or "语法错误",',
  '    }',
  '    print(json.dumps([item], ensure_ascii=True))'
].join('\n');

function isSupportedLanguage(language) {
  return SUPPORTED.has(language);
}

function normalizeOutput(value) {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')
    .trim();
}

function killProcessTree(child) {
  if (!child || !child.pid) return;
  try {
    if (process.platform === 'win32') {
      const killer = spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], {
        windowsHide: true,
        stdio: 'ignore'
      });
      killer.on('error', () => {
        try { child.kill(); } catch (_) {}
      });
    } else {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch (_) {
        try { child.kill('SIGKILL'); } catch (_) {}
      }
    }
  } catch (_) {
    try { child.kill('SIGKILL'); } catch (_) {}
  }
}

function runProcess(command, args, options = {}) {
  const { input = '', timeoutMs = 3000, cwd, env = {} } = options;

  return new Promise((resolve) => {
    const started = Date.now();
    let stdout = '';
    let stderr = '';
    let outputOverflow = false;
    let timedOut = false;
    let spawnError = false;
    let settled = false;
    let timer = null;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve(result);
    };

    let child;
    try {
      child = spawn(command, args, {
        cwd,
        env: { ...process.env, ...env },
        windowsHide: true,
        detached: process.platform !== 'win32',
        stdio: ['pipe', 'pipe', 'pipe']
      });
    } catch (err) {
      finish({
        code: -1,
        stdout: '',
        stderr: err.message,
        timeMs: Date.now() - started,
        timedOut: false,
        spawnError: true,
        outputOverflow: false
      });
      return;
    }

    timer = setTimeout(() => {
      timedOut = true;
      killProcessTree(child);
      setTimeout(() => {
        finish({
          code: null,
          stdout,
          stderr,
          timeMs: Date.now() - started,
          timedOut: true,
          spawnError,
          outputOverflow
        });
      }, 600);
    }, timeoutMs);

    child.on('error', (err) => {
      spawnError = true;
      finish({
        code: -1,
        stdout,
        stderr: `${stderr ? stderr + '\n' : ''}${err.message}`,
        timeMs: Date.now() - started,
        timedOut,
        spawnError: true,
        outputOverflow
      });
    });

    child.stdout.on('data', (chunk) => {
      if (stdout.length < MAX_OUTPUT) stdout += chunk.toString('utf8');
      else outputOverflow = true;
    });

    child.stderr.on('data', (chunk) => {
      if (stderr.length < MAX_OUTPUT) stderr += chunk.toString('utf8');
      else outputOverflow = true;
    });

    child.on('close', (code) => {
      finish({
        code,
        stdout,
        stderr,
        timeMs: Date.now() - started,
        timedOut,
        spawnError: spawnError || code === -1,
        outputOverflow
      });
    });

    child.stdin.on('error', () => {});
    try {
      if (input) child.stdin.write(input, 'utf8');
      child.stdin.end();
    } catch (_) {}
  });
}

function detectJavaClass(code) {
  let match = code.match(/\bpublic\s+(?:final\s+|abstract\s+)?class\s+([A-Za-z_$][\w$]*)/);
  if (match) return match[1];
  match = code.match(/\bclass\s+([A-Za-z_$][\w$]*)/);
  return match ? match[1] : 'Main';
}

function getPythonCommand() {
  return process.env.PYTHON_CMD || (process.platform === 'win32' ? 'python' : 'python3');
}

function pythonEnv() {
  return { PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };
}

function createTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'nc-local-judge-'));
}

function removeTempDir(dir) {
  try {
    fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  } catch (_) {}
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeError(error, code) {
  const lines = String(code ?? '').split('\n');
  const total = Math.max(1, lines.length);

  const line = clamp(Number(error.line) || 1, 1, total);
  const endLine = clamp(Number(error.endLine) || line, line, total);

  const lineText = lines[line - 1] || '';
  const lineLen = lineText.length;

  let column = clamp(Number(error.column) || 1, 1, Math.max(1, lineLen + 1));
  let endColumn;

  if (endLine === line) {
    if (lineLen === 0) {
      column = 1;
      endColumn = 1;
    } else {
      if (column > lineLen) column = lineLen;
      const rawEnd = Number(error.endColumn) || column + 1;
      endColumn = clamp(rawEnd, column + 1, lineLen + 1);
    }
  } else {
    const endLineLen = (lines[endLine - 1] || '').length;
    const rawEnd = Number(error.endColumn) || 1;
    endColumn = clamp(rawEnd, 1, Math.max(1, endLineLen + 1));
  }

  return {
    line,
    column,
    endLine,
    endColumn: Math.max(1, endColumn),
    message: String(error.message || '语法错误').trim() || '语法错误',
    severity: error.severity || 'error'
  };
}

function formatErrorLine(error) {
  return `第 ${error.line} 行，第 ${error.column} 列：${error.message}`;
}

function parseJavacErrors(output, code) {
  const lines = String(output || '').replace(/\r\n/g, '\n').split('\n');
  const headerRe = /^(.+\.java):(\d+):\s*(?:error|错误|erreur|fehler|errore)\s*[:：]\s*(.*)$/i;
  const errors = [];

  for (let i = 0; i < lines.length && errors.length < MAX_ERRORS; i++) {
    const match = lines[i].match(headerRe);
    if (!match) continue;

    const line = Number(match[2]);
    const message = match[3].trim() || '语法错误';
    let column = 1;

    for (let j = i + 1; j < Math.min(lines.length, i + 12); j++) {
      if (headerRe.test(lines[j])) break;
      if (/^\s*\^+\s*$/.test(lines[j])) {
        const caret = lines[j].indexOf('^');
        if (caret >= 0) column = caret + 1;
        break;
      }
    }

    errors.push(normalizeError({ line, column, message }, code));
  }

  if (!errors.length) {
    const useful = lines
      .map((line) => line.trim())
      .filter((line) => line && !/^\d+\s*(个)?\s*(错误|errors?)/i.test(line));
    const message = useful[useful.length - 1] || 'Java 编译失败';
    errors.push(normalizeError({ line: 1, column: 1, message }, code));
  }

  return errors;
}

function parsePythonErrors(stdout, stderr, code) {
  try {
    const parsed = JSON.parse(String(stdout || '').trim());
    if (Array.isArray(parsed)) {
      return parsed.slice(0, MAX_ERRORS).map((item) => normalizeError(item, code));
    }
  } catch (_) {}

  const raw = String(stderr || stdout || 'Python 语法错误').trim();
  const lastLine = raw.split('\n').filter(Boolean).pop() || 'Python 语法错误';
  return [normalizeError({ line: 1, column: 1, message: lastLine }, code)];
}

function parseJsErrors(output, code) {
  const lines = String(output || '').replace(/\r\n/g, '\n').split('\n');

  let headerIndex = -1;
  let line = 1;
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^(.*):(\d+)\s*$/);
    if (match && /\.(?:js|cjs|mjs)$/i.test(match[1])) {
      headerIndex = i;
      line = Number(match[2]);
      break;
    }
  }

  let column = 1;
  if (headerIndex >= 0) {
    for (let j = headerIndex + 1; j < Math.min(lines.length, headerIndex + 6); j++) {
      if (/^\s*\^+\s*$/.test(lines[j])) {
        const caret = lines[j].indexOf('^');
        if (caret >= 0) column = caret + 1;
        break;
      }
    }
  }

  let message = 'JavaScript 语法错误';
  for (const text of lines) {
    const match = text.match(/^[A-Za-z]*Error:\s*(.+)$/);
    if (match) {
      message = match[1].trim();
      break;
    }
  }

  return [normalizeError({ line, column, message }, code)];
}

async function compileJava({ className, sourcePath, code, dir, timeoutMs = 20000 }) {
  const compile = await runProcess(
    'javac',
    ['-J-Duser.language=en', '-J-Duser.country=US', '-encoding', 'UTF-8', '-d', dir, sourcePath],
    { cwd: dir, timeoutMs }
  );

  if (compile.timedOut) {
    const message = 'Java 编译超时';
    const errors = [normalizeError({ line: 1, column: 1, message }, code)];
    return { ok: false, message: `Java 编译超时（${Math.round(timeoutMs / 1000)} 秒）`, errors };
  }

  if (compile.code === 0) {
    return { ok: true, errors: [] };
  }

  const raw = (compile.stderr || compile.stdout || 'Java 编译失败').trim();
  const errors = parseJavacErrors(raw, code);
  return { ok: false, message: raw, errors };
}

async function checkPythonFile({ command, sourcePath, code, dir }) {
  const result = await runProcess(command, ['-c', PY_CHECK_SCRIPT, sourcePath], {
    cwd: dir,
    timeoutMs: 5000,
    env: pythonEnv()
  });

  if (result.timedOut) {
    const message = 'Python 语法检查超时';
    return {
      ok: false,
      message,
      errors: [normalizeError({ line: 1, column: 1, message }, code)]
    };
  }

  if (result.spawnError) {
    const message = result.stderr || '无法启动 Python 解释器';
    return {
      ok: false,
      message,
      errors: [normalizeError({ line: 1, column: 1, message }, code)]
    };
  }

  let parsed = null;
  try {
    parsed = JSON.parse(String(result.stdout || '').trim());
  } catch (_) {}

  if (Array.isArray(parsed)) {
    if (!parsed.length) return { ok: true, errors: [] };
    const errors = parsed.slice(0, MAX_ERRORS).map((item) => normalizeError(item, code));
    return {
      ok: false,
      message: errors.map(formatErrorLine).join('\n'),
      errors
    };
  }

  const raw = (result.stderr || result.stdout || 'Python 语法错误').trim();
  const message = raw.split('\n').filter(Boolean).pop() || 'Python 语法错误';
  const errors = [normalizeError({ line: 1, column: 1, message }, code)];
  return { ok: false, message: raw, errors };
}

async function checkJsFile({ sourcePath, code, dir }) {
  const result = await runProcess(process.execPath, ['--check', sourcePath], {
    cwd: dir,
    timeoutMs: 5000
  });

  if (result.timedOut) {
    const message = 'JavaScript 语法检查超时';
    return {
      ok: false,
      message,
      errors: [normalizeError({ line: 1, column: 1, message }, code)]
    };
  }

  if (result.code === 0) {
    return { ok: true, errors: [] };
  }

  const raw = (result.stderr || result.stdout || 'JavaScript 语法错误').trim();
  const errors = parseJsErrors(raw, code);
  return {
    ok: false,
    message: errors.map(formatErrorLine).join('\n'),
    raw,
    errors
  };
}

async function checkSyntax({ language, code }) {
  if (!isSupportedLanguage(language)) {
    return {
      ok: false,
      errors: [normalizeError({ line: 1, column: 1, message: `不支持的语言：${language}` }, code)]
    };
  }

  if (typeof code !== 'string' || !code.trim()) {
    return { ok: true, errors: [] };
  }

  const dir = createTempDir();

  try {
    if (language === 'java') {
      const className = detectJavaClass(code);
      const sourcePath = path.join(dir, `${className}.java`);
      fs.writeFileSync(sourcePath, code, 'utf8');
      const check = await compileJava({ className, sourcePath, code, dir, timeoutMs: 15000 });
      return { ok: check.ok, errors: check.errors };
    }

    if (language === 'python') {
      const sourcePath = path.join(dir, 'solution.py');
      fs.writeFileSync(sourcePath, code, 'utf8');
      const check = await checkPythonFile({
        command: getPythonCommand(),
        sourcePath,
        code,
        dir
      });
      return { ok: check.ok, errors: check.errors };
    }

    if (language === 'javascript') {
      const sourcePath = path.join(dir, 'solution.js');
      fs.writeFileSync(sourcePath, code, 'utf8');
      const check = await checkJsFile({ sourcePath, code, dir });
      return { ok: check.ok, errors: check.errors };
    }

    return { ok: true, errors: [] };
  } finally {
    removeTempDir(dir);
  }
}

async function prepareProgram({ language, code, dir }) {
  if (language === 'java') {
    const className = detectJavaClass(code);
    const sourcePath = path.join(dir, `${className}.java`);
    fs.writeFileSync(sourcePath, code, 'utf8');

    const check = await compileJava({ className, sourcePath, code, dir, timeoutMs: 20000 });
    if (!check.ok) {
      return { ok: false, message: check.message, errors: check.errors };
    }

    return {
      ok: true,
      command: 'java',
      args: ['-Dfile.encoding=UTF-8', '-cp', dir, className],
      env: {}
    };
  }

  if (language === 'python') {
    const sourcePath = path.join(dir, 'solution.py');
    fs.writeFileSync(sourcePath, code, 'utf8');
    const command = getPythonCommand();

    const check = await checkPythonFile({ command, sourcePath, code, dir });
    if (!check.ok) {
      return { ok: false, message: check.message, errors: check.errors };
    }

    return {
      ok: true,
      command,
      args: ['-u', sourcePath],
      env: pythonEnv()
    };
  }

  if (language === 'javascript') {
    const sourcePath = path.join(dir, 'solution.js');
    fs.writeFileSync(sourcePath, code, 'utf8');

    const check = await checkJsFile({ sourcePath, code, dir });
    if (!check.ok) {
      return { ok: false, message: check.message, errors: check.errors };
    }

    return {
      ok: true,
      command: process.execPath,
      args: [sourcePath],
      env: {}
    };
  }

  throw new Error(`不支持的语言：${language}`);
}

async function runCode({ language, code, input = '', timeLimit = 3000 }) {
  if (!isSupportedLanguage(language)) {
    return { status: 'SE', stdout: '', stderr: `不支持的语言：${language}`, timeMs: 0 };
  }

  const dir = createTempDir();
  try {
    const prepared = await prepareProgram({ language, code, dir });
    if (!prepared.ok) {
      return {
        status: 'CE',
        compileOutput: prepared.message,
        errors: prepared.errors || [],
        stdout: '',
        stderr: '',
        timeMs: 0
      };
    }

    const run = await runProcess(prepared.command, prepared.args, {
      input,
      timeoutMs: timeLimit,
      cwd: dir,
      env: prepared.env
    });

    let status = 'OK';
    if (run.timedOut) status = 'TLE';
    else if (run.spawnError) status = 'SE';
    else if (run.code !== 0) status = 'RE';
    else if (run.outputOverflow) status = 'OLE';

    return {
      status,
      stdout: run.stdout,
      stderr: run.stderr,
      timeMs: run.timeMs,
      exitCode: run.code
    };
  } finally {
    removeTempDir(dir);
  }
}

async function submitCode({ language, code, tests, timeLimit = 3000 }) {
  if (!isSupportedLanguage(language)) {
    return {
      status: 'SE',
      message: `不支持的语言：${language}`,
      passed: 0,
      total: tests.length,
      cases: [],
      totalTimeMs: 0
    };
  }

  const startedAll = Date.now();
  const dir = createTempDir();

  try {
    const prepared = await prepareProgram({ language, code, dir });
    if (!prepared.ok) {
      return {
        status: 'CE',
        compileOutput: prepared.message,
        errors: prepared.errors || [],
        passed: 0,
        total: tests.length,
        cases: [],
        totalTimeMs: Date.now() - startedAll
      };
    }

    const cases = [];
    let passed = 0;

    for (let i = 0; i < tests.length; i++) {
      const test = tests[i];
      const input = String(test.input ?? '');
      const expected = String(test.output ?? '');

      const run = await runProcess(prepared.command, prepared.args, {
        input,
        timeoutMs: timeLimit,
        cwd: dir,
        env: prepared.env
      });

      let status;
      if (run.timedOut) status = 'TLE';
      else if (run.spawnError) status = 'SE';
      else if (run.code !== 0) status = 'RE';
      else if (run.outputOverflow) status = 'OLE';
      else if (normalizeOutput(run.stdout) === normalizeOutput(expected)) {
        status = 'AC';
        passed++;
      } else {
        status = 'WA';
      }

      cases.push({
        index: i + 1,
        status,
        timeMs: run.timeMs,
        input,
        expected,
        actual: run.stdout,
        stderr: run.stderr,
        sample: Boolean(test.sample)
      });
    }

    let status = 'AC';
    if (passed !== tests.length) {
      if (cases.some((c) => c.status === 'TLE')) status = 'TLE';
      else if (cases.some((c) => c.status === 'RE' || c.status === 'SE')) status = 'RE';
      else if (cases.some((c) => c.status === 'OLE')) status = 'OLE';
      else status = 'WA';
    }

    return {
      status,
      passed,
      total: tests.length,
      cases,
      totalTimeMs: Date.now() - startedAll
    };
  } finally {
    removeTempDir(dir);
  }
}

module.exports = {
  isSupportedLanguage,
  normalizeOutput,
  checkSyntax,
  runCode,
  submitCode
};
