const http = require('http');
const fs = require('fs');
const path = require('path');
const { isSupportedLanguage, checkSyntax, runCode, submitCode } = require('./judge');

const PORT = Number(process.env.PORT || 3210);
const HOST = '127.0.0.1';
const PUBLIC_DIR = path.join(__dirname, 'public');
const PROBLEM_DIR = path.join(__dirname, 'data', 'problems');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.map': 'application/json; charset=utf-8'
};

function loadProblems() {
  if (!fs.existsSync(PROBLEM_DIR)) return [];
  const files = fs.readdirSync(PROBLEM_DIR).filter((name) => name.endsWith('.json'));
  const problems = [];

  for (const file of files) {
    try {
      const raw = fs.readFileSync(path.join(PROBLEM_DIR, file), 'utf8');
      const problem = JSON.parse(raw);
      if (problem && typeof problem.id === 'string') {
        problems.push(problem);
      } else {
        console.warn(`[problems] 忽略 ${file}：缺少 id 字段`);
      }
    } catch (err) {
      console.warn(`[problems] 忽略 ${file}：${err.message}`);
    }
  }

  problems.sort((a, b) => {
    const ao = Number.isFinite(a.order) ? a.order : 9999;
    const bo = Number.isFinite(b.order) ? b.order : 9999;
    return ao - bo || String(a.title || '').localeCompare(String(b.title || ''));
  });

  return problems;
}

function toSummary(problem) {
  return {
    id: problem.id,
    order: problem.order,
    title: problem.title,
    difficulty: problem.difficulty || '中等',
    tags: Array.isArray(problem.tags) ? problem.tags : [],
    source: problem.source || '',
    timeLimit: problem.timeLimit || 3000,
    testCount: Array.isArray(problem.tests) ? problem.tests.length : 0,
    exampleCount: Array.isArray(problem.examples) ? problem.examples.length : 0,
    hasVisual: Boolean(problem.visual)
  };
}

function toDetail(problem) {
  const { tests, ...rest } = problem;
  return { ...rest, testCount: Array.isArray(tests) ? tests.length : 0 };
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'Content-Length': Buffer.byteLength(body)
  });
  res.end(body);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    let size = 0;
    let failed = false;

    req.on('data', (chunk) => {
      if (failed) return;
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        failed = true;
        reject(new Error('请求体过大'));
        req.destroy();
        return;
      }
      raw += chunk.toString('utf8');
    });

    req.on('end', () => {
      if (failed) return;
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (_) {
        reject(new Error('请求体不是合法 JSON'));
      }
    });

    req.on('error', (err) => {
      if (!failed) reject(err);
    });
  });
}

function serveStatic(req, res, pathname) {
  let relative = pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, '');

  try {
    relative = decodeURIComponent(relative);
  } catch (_) {
    res.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Bad Request');
    return;
  }

  const filePath = path.normalize(path.join(PUBLIC_DIR, relative));
  const publicRoot = path.normalize(PUBLIC_DIR) + path.sep;

  if (filePath !== path.join(PUBLIC_DIR, 'index.html') && !filePath.startsWith(publicRoot)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Forbidden');
    return;
  }

  fs.stat(filePath, (err, stat) => {
    if (err || !stat.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not Found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
      'Cache-Control': 'no-cache'
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

async function handleApi(req, res, pathname) {
  if (req.method === 'GET' && pathname === '/api/problems') {
    const problems = loadProblems().map(toSummary);
    sendJson(res, 200, { problems });
    return;
  }

  if (req.method === 'GET' && pathname.startsWith('/api/problems/')) {
    const id = pathname.slice('/api/problems/'.length);
    const problem = loadProblems().find((item) => item.id === id);
    if (!problem) {
      sendJson(res, 404, { error: '题目不存在' });
      return;
    }
    sendJson(res, 200, { problem: toDetail(problem) });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/check') {
    const body = await readJsonBody(req);
    const { language, code } = body;

    if (!isSupportedLanguage(language)) {
      sendJson(res, 400, { error: `不支持的语言：${language}` });
      return;
    }
    if (typeof code !== 'string') {
      sendJson(res, 400, { error: '代码必须是字符串' });
      return;
    }
    if (code.length > 200000) {
      sendJson(res, 400, { error: '代码过长（最多 200KB）' });
      return;
    }

    const result = await checkSyntax({ language, code });
    sendJson(res, 200, {
      ok: result.ok,
      errors: result.errors || []
    });
    return;
  }

  if (req.method === 'POST' && pathname === '/api/run') {
    const body = await readJsonBody(req);
    const { language, code, input = '' } = body;

    if (!isSupportedLanguage(language)) {
      sendJson(res, 400, { error: `不支持的语言：${language}` });
      return;
    }
    if (typeof code !== 'string' || !code.trim()) {
      sendJson(res, 400, { error: '代码不能为空' });
      return;
    }
    if (code.length > 200000) {
      sendJson(res, 400, { error: '代码过长（最多 200KB）' });
      return;
    }
    if (typeof input !== 'string') {
      sendJson(res, 400, { error: '输入必须是字符串' });
      return;
    }

    const result = await runCode({ language, code, input: input.slice(0, 200000) });
    sendJson(res, 200, result);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/submit') {
    const body = await readJsonBody(req);
    const { problemId, language, code } = body;

    if (!isSupportedLanguage(language)) {
      sendJson(res, 400, { error: `不支持的语言：${language}` });
      return;
    }
    if (typeof code !== 'string' || !code.trim()) {
      sendJson(res, 400, { error: '代码不能为空' });
      return;
    }
    if (code.length > 200000) {
      sendJson(res, 400, { error: '代码过长（最多 200KB）' });
      return;
    }

    const problem = loadProblems().find((item) => item.id === problemId);
    if (!problem) {
      sendJson(res, 404, { error: '题目不存在' });
      return;
    }

    const tests = Array.isArray(problem.tests) ? problem.tests : [];
    if (!tests.length) {
      sendJson(res, 500, { error: '该题目还没有配置测试点' });
      return;
    }

    const result = await submitCode({
      language,
      code,
      tests,
      timeLimit: problem.timeLimit || 3000
    });
    sendJson(res, 200, result);
    return;
  }

  sendJson(res, 404, { error: '接口不存在' });
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    if (pathname.startsWith('/api/')) {
      await handleApi(req, res, pathname);
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Method Not Allowed');
      return;
    }

    serveStatic(req, res, pathname);
  } catch (err) {
    console.error('[server]', err);
    if (!res.headersSent) {
      sendJson(res, 500, { error: err.message || '服务器内部错误' });
    } else {
      res.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`本地刷题平台已启动：http://${HOST}:${PORT}`);
  console.log(`题目目录：${PROBLEM_DIR}`);
});
