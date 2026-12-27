import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import bcrypt from 'bcrypt';
import { detectFileSignature } from '../utils/fileSignature.js';
import { sanitizeObject, sanitizeUrl } from '../utils/sanitize.js';
import { isPrivateIp, parseGitHubRepoUrl } from '../services/ssrfGuard.js';
import { parseReadme } from '../services/readmeParser.js';
import { createApp } from '../server.js';

// ── bcrypt test ──────────────────────────────────────────────────────────────
test('bcrypt hashes and verifies passwords correctly', async () => {
  const hash = await bcrypt.hash('StrongPass!2026', 10);
  assert.equal(await bcrypt.compare('StrongPass!2026', hash), true);
  assert.equal(await bcrypt.compare('WrongPass!2026', hash), false);
});

// ── File magic-byte validation tests ─────────────────────────────────────────
test('detectFileSignature accepts valid PNG, JPEG, WEBP, and PDF magic bytes', () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
  assert.equal(detectFileSignature(png)?.mime, 'image/png');

  const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
  assert.equal(detectFileSignature(jpg)?.mime, 'image/jpeg');

  const webp = Buffer.from('RIFF\x24\x00\x00\x00WEBPxxxx', 'binary');
  assert.equal(detectFileSignature(webp)?.mime, 'image/webp');

  const pdf = Buffer.from('%PDF-1.7\n1 0 obj', 'ascii');
  assert.equal(detectFileSignature(pdf)?.mime, 'application/pdf');
});

test('detectFileSignature rejects disguised executable or script payload', () => {
  const fakePng = Buffer.from('<script>alert(1)</script>', 'utf8');
  assert.equal(detectFileSignature(fakePng), null);

  const exe = Buffer.from('MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00', 'binary');
  assert.equal(detectFileSignature(exe), null);
});

// ── Sanitization tests ───────────────────────────────────────────────────────
test('sanitizeObject strips MongoDB operator keys and prototype pollution keys', () => {
  const dirty = JSON.parse('{"email":"a@b.com","$gt":"","nested":{"$where":"1"},"__proto__":{"polluted":true}}');
  const clean = sanitizeObject(dirty);
  assert.equal(clean.email, 'a@b.com');
  assert.equal('$gt' in clean, false);
  assert.equal('$where' in clean.nested, false);
  assert.equal(Object.prototype.polluted, undefined);
});

test('sanitizeUrl rejects javascript: and data: URIs and allows safe GridFS media paths', () => {
  assert.equal(sanitizeUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeUrl('data:text/html,<h1>x</h1>'), '');
  assert.equal(sanitizeUrl('//evil.com/x.png'), '');
  assert.equal(sanitizeUrl('/api/media/not-an-id'), '');
  assert.equal(sanitizeUrl('/api/media/507f1f77bcf86cd799439011'), '/api/media/507f1f77bcf86cd799439011');
  assert.equal(sanitizeUrl('https://github.com/octocat/hello-world'), 'https://github.com/octocat/hello-world');
});

// ── SSRF & GitHub URL validation tests ───────────────────────────────────────
test('parseGitHubRepoUrl accepts valid github.com URLs and rejects spoofs', () => {
  const ok = parseGitHubRepoUrl('https://github.com/octocat/Hello-World.git');
  assert.equal(ok.owner, 'octocat');
  assert.equal(ok.repo, 'Hello-World');

  assert.throws(() => parseGitHubRepoUrl('https://evil.com/octocat/repo'));
  assert.throws(() => parseGitHubRepoUrl('http://127.0.0.1/admin/secret'));
  assert.throws(() => parseGitHubRepoUrl('https://github.com/only-owner'));
});

test('isPrivateIp blocks loopback, private RFC1918, link-local, and IPv6 local addresses', () => {
  assert.equal(isPrivateIp('127.0.0.1'), true);
  assert.equal(isPrivateIp('10.0.0.5'), true);
  assert.equal(isPrivateIp('172.16.10.2'), true);
  assert.equal(isPrivateIp('192.168.1.10'), true);
  assert.equal(isPrivateIp('169.254.169.254'), true);
  assert.equal(isPrivateIp('::1'), true);
  assert.equal(isPrivateIp('::ffff:127.0.0.1'), true);
  assert.equal(isPrivateIp('185.199.108.133'), false); // GitHub CDN IP
});

// ── README parser tests ──────────────────────────────────────────────────────
test('parseReadme extracts overview, features, technologies, and filters badges', () => {
  const md = `
# Spam Classifier

![build badge](https://img.shields.io/badge/build-passing-green)
![screenshot](./docs/demo.png)

## Overview
Classifies SMS messages using machine learning.

## Features
- Data preprocessing pipeline
- Model training and evaluation

## Tech Stack
- Python: primary language
- TensorFlow: neural network
`;
  const parsed = parseReadme(md, { owner: 'user', repo: 'spam-app', defaultBranch: 'main' });
  assert.match(parsed.overview, /Classifies SMS messages/);
  assert.deepEqual(parsed.features, ['Data preprocessing pipeline', 'Model training and evaluation']);
  assert.deepEqual(parsed.technologies, ['Python', 'TensorFlow']);
  assert.equal(parsed.images.length, 1);
  assert.equal(parsed.images[0].url, 'https://raw.githubusercontent.com/user/spam-app/main/docs/demo.png');
});

test('parseReadme handles missing README gracefully without fabricating data', () => {
  const parsed = parseReadme('', { owner: 'u', repo: 'r' });
  assert.equal(parsed.overview, '');
  assert.equal(parsed.summary, '');
  assert.deepEqual(parsed.features, []);
  assert.deepEqual(parsed.technologies, []);
  assert.deepEqual(parsed.images, []);
});

test('parseReadme humanizes LaTeX, strips horizontal rules, builds summary, and folds nested features', () => {
  const md = `# TouchType

## Overview
TouchType helps beginners practice the home-row keys:

$$\\mathbf{A},\\ \\mathbf{S},\\ \\mathbf{D},\\ \\mathbf{F}\\quad\\text{and}\\quad\\mathbf{J},\\ \\mathbf{K},\\ \\mathbf{L},\\ \\mathbf{;}$$

Structured 5-minute sessions with real-time accuracy feedback.

---

## Features
- **Virtual Keyboard Visualization:**
  - Real-time highlight of next expected key.
  - Tactile bump markers on \`F\` and \`J\`.
- **Live Stats:**
  - Accuracy calculated as $(\\text{Correct} / \\text{Total}) \\times 100$ (displays $0\\%$ initially).
- **Pause/Resume:** Press <kbd>Esc</kbd> anytime.
`;
  const parsed = parseReadme(md, { owner: 'u', repo: 'r' });
  assert.equal(parsed.overview.includes('$$'), false);
  assert.equal(parsed.overview.includes('\\mathbf'), false);
  assert.equal(parsed.overview.includes('---'), false);
  assert.match(parsed.overview, /A, S, D, F and J, K, L, ;/);
  assert.ok(parsed.summary.length > 20 && parsed.summary.length <= 285);
  assert.equal(parsed.features.some((f) => /:\s*$/.test(f)), false, 'No dangling colon bullets');
  assert.match(parsed.features[0], /^Virtual Keyboard Visualization: Real-time highlight/);
  assert.match(parsed.features[1], /\(Correct \/ Total\) × 100/);
  assert.match(parsed.features[2], /Press Esc anytime/);
});

// ── HTTP security middleware integration tests (CSRF, auth, rate limiting) ───
async function withTestServer(fn) {
  const app = createApp();
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  try {
    await fn(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('HTTP security: health, CSRF protection, unauthorized admin rejection, and login rate limiting', async () => {
  await withTestServer(async (baseUrl) => {
    // 1. Health endpoint works and sets CSRF cookie
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const csrfCookieHeader = healthRes.headers.get('set-cookie') || '';
    const match = csrfCookieHeader.match(/pm_csrf=([^;]+)/);
    assert.ok(match, 'CSRF cookie must be issued');
    const csrfToken = match[1];

    // 2. State-changing request WITHOUT CSRF header is rejected (403)
    const noCsrfRes = await fetch(`${baseUrl}/api/admin/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'a@b.com', password: 'wrong' }),
    });
    assert.equal(noCsrfRes.status, 403);
    const noCsrfBody = await noCsrfRes.json();
    assert.equal(noCsrfBody.code, 'CSRF_INVALID');

    // 3. Protected admin route rejects unauthenticated access (401)
    const unauthRes = await fetch(`${baseUrl}/api/admin/me`);
    assert.equal(unauthRes.status, 401);

    const unauthProjectsRes = await fetch(`${baseUrl}/api/admin/projects`);
    assert.equal(unauthProjectsRes.status, 401);

    // 4. Rate limiter triggers HTTP 429 after 5 failed/bad login attempts with valid CSRF
    const statuses = [];
    for (let i = 0; i < 6; i += 1) {
      const res = await fetch(`${baseUrl}/api/admin/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Cookie: `pm_csrf=${csrfToken}`,
          'X-CSRF-Token': csrfToken,
        },
        body: JSON.stringify({ email: 'not-an-email', password: 'bad' }),
      });
      statuses.push(res.status);
    }
    assert.equal(statuses[5], 429, `Expected 6th attempt to return 429, got statuses=${statuses.join(',')}`);
  });
});

