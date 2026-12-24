#!/usr/bin/env node
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const configPath = path.join(repoRoot, 'games.config.json');

const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
const owner = process.env.GAMES_GITHUB_OWNER || config.owner;
const token = (process.env.GAMES_GITHUB_TOKEN || process.env.GITHUB_TOKEN || '').trim();
const isDocker = process.env.DOCKER_BUILD === '1' || process.env.CI === 'true';
const preferLocal = process.env.GAMES_PREFER_LOCAL === '1' || (!token && !isDocker);
const skipFetch = process.env.SKIP_GAMES_FETCH === '1';

function scrubToken(str) {
  if (!token || !str) return String(str || '');
  return String(str).split(token).join('***');
}

function copyDirClean(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  const skip = new Set(['.git', 'node_modules', 'dist', '.DS_Store']);
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skip.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyDirClean(srcPath, dstPath);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function cleanTargetPreservingNodeModules(targetDir) {
  if (!fs.existsSync(targetDir)) return;
  if (isDocker) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    return;
  }
  for (const entry of fs.readdirSync(targetDir)) {
    if (entry === 'node_modules') continue;
    fs.rmSync(path.join(targetDir, entry), { recursive: true, force: true });
  }
}

for (const game of config.games) {
  const targetDir = path.join(repoRoot, game.dir);
  const branch = game.branch || 'main';
  const siblingDir = path.resolve(repoRoot, '..', game.repo);

  if (skipFetch && fs.existsSync(targetDir)) {
    console.log(`[games] Skipping ${game.id} (SKIP_GAMES_FETCH=1 and ${game.dir}/ exists)`);
    continue;
  }

  // Local dev convenience: sync from sibling repo checkout if present and no token forced
  if (preferLocal && fs.existsSync(siblingDir)) {
    console.log(`[games] Syncing ${game.id} from local sibling ../${game.repo} -> ./${game.dir}`);
    cleanTargetPreservingNodeModules(targetDir);
    copyDirClean(siblingDir, targetDir);
    continue;
  }

  const remoteUrl = token
    ? `https://x-access-token:${token}@github.com/${owner}/${game.repo}.git`
    : `https://github.com/${owner}/${game.repo}.git`;

  console.log(`[games] Cloning ${owner}/${game.repo}@${branch} -> ./${game.dir}`);
  const tempCloneDir = path.join(repoRoot, `.tmp_clone_${game.id}`);
  fs.rmSync(tempCloneDir, { recursive: true, force: true });

  try {
    execFileSync(
      'git',
      ['clone', '--depth', '1', '--branch', branch, remoteUrl, tempCloneDir],
      {
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }
      }
    );
  } catch (err) {
    fs.rmSync(tempCloneDir, { recursive: true, force: true });
    const stderr = scrubToken(err?.stderr?.toString?.() || err?.message || '');
    console.error(`[games] ERROR: Could not clone private repo ${owner}/${game.repo}@${branch}.`);
    if (stderr) console.error(`[games] Details: ${stderr.trim()}`);
    console.error(
      '[games] Fix: In Coolify (or your build environment), set Build Variable GAMES_GITHUB_TOKEN to a GitHub Fine-Grained PAT with Contents (Read-only) access to the manifest-* game repos.'
    );
    process.exit(1);
  }

  // Always strip .git so tokens in remote URLs are never left behind on disk or in Docker layers
  fs.rmSync(path.join(tempCloneDir, '.git'), { recursive: true, force: true });
  cleanTargetPreservingNodeModules(targetDir);
  copyDirClean(tempCloneDir, targetDir);
  fs.rmSync(tempCloneDir, { recursive: true, force: true });
}

console.log(`[games] Ready: synced ${config.games.length} game repositories.`);
