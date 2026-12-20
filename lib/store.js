import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

const ROOT = process.cwd();

export function getEnv() {
  const ownerSlug = process.env.VERCEL_GIT_REPO_OWNER && process.env.VERCEL_GIT_REPO_SLUG
    ? `${process.env.VERCEL_GIT_REPO_OWNER}/${process.env.VERCEL_GIT_REPO_SLUG}`
    : '';
  const repo = (process.env.GITHUB_REPO || ownerSlug || '').trim();
  const branch = (process.env.GITHUB_BRANCH || process.env.VERCEL_GIT_COMMIT_REF || 'main').trim();
  return {
    githubToken: (process.env.GITHUB_TOKEN || '').trim(),
    githubRepo: repo,
    githubBranch: branch,
    imgbbKey: (process.env.IMGBB_API_KEY || '').trim(),
    adminPassword: (process.env.ADMIN_PASSWORD || '').trim(),
    setupPassword: (process.env.SETUP_PASSWORD || '').trim(),
    stripeSecret: (process.env.STRIPE_SECRET_KEY || '').trim(),
    authSecret: (process.env.AUTH_SECRET || '').trim(),
    isVercel: !!process.env.VERCEL,
    isProduction: process.env.NODE_ENV === 'production' || !!process.env.VERCEL,
  };
}

export function useGithub() {
  const env = getEnv();
  return !!(env.githubToken && env.githubRepo);
}

function splitRepo(repo) {
  const [owner, name] = repo.split('/');
  if (!owner || !name) throw new Error('GITHUB_REPO must be in owner/repo format');
  return { owner, repo: name };
}

function ghHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'trendy-tees-store',
  };
}

async function ghGetFile(fileName) {
  const env = getEnv();
  const { owner, repo } = splitRepo(env.githubRepo);
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(fileName)}?ref=${encodeURIComponent(env.githubBranch)}`;
  const r = await fetch(url, { headers: ghHeaders(env.githubToken) });
  if (r.status === 404) return { exists: false, sha: null, text: null };
  if (!r.ok) {
    let msg = `GitHub read failed (${r.status})`;
    try { const e = await r.json(); if (e.message) msg = e.message; } catch {}
    throw new Error(msg);
  }
  const data = await r.json();
  const text = Buffer.from(data.content || '', 'base64').toString('utf8');
  return { exists: true, sha: data.sha, text };
}

async function ghPutFile(fileName, text, message, sha) {
  const env = getEnv();
  const { owner, repo } = splitRepo(env.githubRepo);
  const url = `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(fileName)}`;
  const body = {
    message,
    content: Buffer.from(text, 'utf8').toString('base64'),
    branch: env.githubBranch,
  };
  if (sha) body.sha = sha;
  const r = await fetch(url, {
    method: 'PUT',
    headers: { ...ghHeaders(env.githubToken), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) {
    let msg = `GitHub save failed (${r.status})`;
    try { const e = await r.json(); if (e.message) msg = e.message; } catch {}
    const err = new Error(msg);
    err.status = r.status;
    throw err;
  }
  const data = await r.json();
  return { sha: data.content?.sha || null, text };
}

async function localRead(fileName) {
  try {
    const text = await fs.readFile(path.join(ROOT, fileName), 'utf8');
    return { exists: true, sha: null, text };
  } catch (e) {
    if (e && e.code === 'ENOENT') return { exists: false, sha: null, text: null };
    throw e;
  }
}

async function localWrite(fileName, text) {
  const target = path.join(ROOT, fileName);
  await fs.mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  await fs.writeFile(tmp, text, 'utf8');
  await fs.rename(tmp, target);
  return { sha: null, text };
}

export async function readTextFile(fileName) {
  if (useGithub()) return ghGetFile(fileName);
  return localRead(fileName);
}

export async function writeTextFile(fileName, text, message) {
  if (useGithub()) {
    return ghPutFile(fileName, text, message, null);
  }
  const env = getEnv();
  if (env.isVercel) {
    throw new Error('GitHub storage is not configured. Add GITHUB_TOKEN and GITHUB_REPO in Vercel Environment Variables.');
  }
  return localWrite(fileName, text);
}

export async function readJsonFile(fileName, fallback) {
  const res = await readTextFile(fileName);
  if (!res.exists || !res.text) return { data: fallback, sha: null, exists: false };
  try {
    return { data: JSON.parse(res.text), sha: res.sha, exists: true };
  } catch {
    return { data: fallback, sha: res.sha, exists: true };
  }
}

export async function writeJsonFile(fileName, data, message) {
  const text = JSON.stringify(data, null, 2) + '\n';
  if (useGithub()) {
    let lastErr;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const cur = await ghGetFile(fileName);
        return await ghPutFile(fileName, text, message, cur.exists ? cur.sha : null);
      } catch (e) {
        lastErr = e;
        if (e.status === 409 || e.status === 422) {
          await new Promise(r => setTimeout(r, 180 * (attempt + 1)));
          continue;
        }
        throw e;
      }
    }
    throw lastErr || new Error('GitHub save failed');
  }
  const env = getEnv();
  if (env.isVercel) {
    throw new Error('GitHub storage is not configured. Add GITHUB_TOKEN and GITHUB_REPO in Vercel Environment Variables.');
  }
  return localWrite(fileName, text);
}

export async function updateJsonFile(fileName, updater, message, fallback = []) {
  if (useGithub()) {
    let lastErr;
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        const cur = await ghGetFile(fileName);
        let data = fallback;
        if (cur.exists && cur.text) {
          try { data = JSON.parse(cur.text); } catch { data = fallback; }
        }
        const next = await updater(data);
        const text = JSON.stringify(next, null, 2) + '\n';
        return await ghPutFile(fileName, text, message, cur.exists ? cur.sha : null);
      } catch (e) {
        lastErr = e;
        if (e.status === 409 || e.status === 422) {
          await new Promise(r => setTimeout(r, 180 * (attempt + 1)));
          continue;
        }
        throw e;
      }
    }
    throw lastErr || new Error('GitHub save failed');
  }
  const env = getEnv();
  if (env.isVercel) {
    throw new Error('GitHub storage is not configured. Add GITHUB_TOKEN and GITHUB_REPO in Vercel Environment Variables.');
  }
  const cur = await localRead(fileName);
  let data = fallback;
  if (cur.exists && cur.text) {
    try { data = JSON.parse(cur.text); } catch { data = fallback; }
  }
  const next = await updater(data);
  return localWrite(fileName, JSON.stringify(next, null, 2) + '\n');
}

export async function repoInfo() {
  const env = getEnv();
  if (!env.githubToken || !env.githubRepo) return { configured: false, private: null, repo: env.githubRepo || '' };
  try {
    const { owner, repo } = splitRepo(env.githubRepo);
    const r = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers: ghHeaders(env.githubToken) });
    if (!r.ok) return { configured: true, private: null, repo: env.githubRepo };
    const data = await r.json();
    return {
      configured: true,
      private: !!data.private,
      repo: env.githubRepo,
      branch: env.githubBranch,
      defaultBranch: data.default_branch || env.githubBranch,
      url: data.html_url || `https://github.com/${env.githubRepo}`,
      permissions: data.permissions || null,
    };
  } catch {
    return { configured: true, private: null, repo: env.githubRepo };
  }
}

export function stripSecrets(config) {
  const clone = JSON.parse(JSON.stringify(config || {}));
  delete clone.api;
  delete clone.admin;
  delete clone.setup;
  delete clone.secrets;
  if (clone.store) {
    delete clone.store.githubToken;
    delete clone.store.imgbbKey;
  }
  return clone;
}

export function authSecret() {
  const env = getEnv();
  if (env.authSecret) return env.authSecret;
  return crypto.createHash('sha256')
    .update(`tt:${env.adminPassword}:${env.setupPassword}:${env.githubToken || 'local'}`)
    .digest('hex');
}

export function signToken(role) {
  const payload = {
    role,
    iat: Date.now(),
    exp: Date.now() + 1000 * 60 * 60 * 12,
    nonce: crypto.randomBytes(6).toString('hex'),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', authSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac('sha256', authSecret()).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function passwordFor(role) {
  const env = getEnv();
  if (role === 'admin') {
    if (env.adminPassword) return env.adminPassword;
    if (!env.isProduction) return 'admin123';
    return '';
  }
  if (role === 'setup') {
    if (env.setupPassword) return env.setupPassword;
    if (!env.isProduction) return 'setup123';
    return '';
  }
  return '';
}
