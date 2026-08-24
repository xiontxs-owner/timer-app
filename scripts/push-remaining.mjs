#!/usr/bin/env node
/**
 * Upload all tracked project files to GitHub using a personal access token.
 * Usage: GITHUB_TOKEN=ghp_xxx node scripts/push-remaining.mjs
 */
import fs from 'fs';
import https from 'https';
import { execSync } from 'child_process';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error('Set GITHUB_TOKEN with repo scope');
  process.exit(1);
}
const owner = 'manuelalvarezmirand-pixel';
const repo = 'pulse-timers';
const branch = 'main';

function api(method, path, body) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const req = https.request({
      hostname: 'api.github.com', path, method,
      headers: {
        Authorization: `Bearer ${token}`,
        'User-Agent': 'pulse-timers',
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
        ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
      },
    }, res => {
      let buf = '';
      res.on('data', c => buf += c);
      res.on('end', () => {
        const j = buf ? JSON.parse(buf) : {};
        if (res.statusCode >= 300) reject(new Error(res.statusCode + ' ' + buf.slice(0, 500)));
        else resolve(j);
      });
    });
    req.on('error', reject);
    if (data) req.write(data);
    req.end();
  });
}

const files = execSync('git ls-files', { encoding: 'utf8' })
  .trim().split('\n').filter(f => f && !f.endsWith('.ico') && !f.startsWith('.upload'));

const ref = await api('GET', `/repos/${owner}/${repo}/git/ref/heads/${branch}`);
const baseCommit = await api('GET', `/repos/${owner}/${repo}/git/commits/${ref.object.sha}`);
const tree = [];
for (const filePath of files) {
  const content = fs.readFileSync(filePath);
  const blob = await api('POST', `/repos/${owner}/${repo}/git/blobs`, {
    content: content.toString('base64'), encoding: 'base64',
  });
  tree.push({ path: filePath, mode: '100644', type: 'blob', sha: blob.sha });
  process.stdout.write('.');
}
console.log('\nCreating tree...');
const newTree = await api('POST', `/repos/${owner}/${repo}/git/trees`, {
  base_tree: baseCommit.tree.sha, tree,
});
const newCommit = await api('POST', `/repos/${owner}/${repo}/git/commits`, {
  message: 'Primera versión de la app de timers personalizados',
  tree: newTree.sha,
  parents: [ref.object.sha],
});
await api('PATCH', `/repos/${owner}/${repo}/git/refs/heads/${branch}`, { sha: newCommit.sha });
console.log('Done:', newCommit.sha);
