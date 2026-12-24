#!/usr/bin/env node
/**
 * Assembles the complete Coolify-deployable Manifest---Ghost-Palette release tree
 * from the 7 private source repositories (manifest-core + 6 manifest-* games).
 *
 * - In GitHub Actions / CI: clones each private repo using MANIFEST_RELEASE_TOKEN (or GITHUB_TOKEN).
 * - Locally on macOS/dev: syncs from sibling folders (../manifest-core, ../manifest-<game>)
 *   unless --remote or MANIFEST_RELEASE_TOKEN is provided.
 * - Preserves release-repo files (.git, .github, release.config.json, scripts/, AGENTS.md).
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const repoRoot = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(repoRoot, 'release.config.json'), 'utf8'));

const owner = process.env.MANIFEST_GITHUB_OWNER || config.owner;
const token = (process.env.MANIFEST_RELEASE_TOKEN || process.env.GAMES_GITHUB_TOKEN || process.env.GITHUB_TOKEN || '').trim();
const forceRemote = process.argv.includes('--remote') || process.env.CI === 'true';

function scrubToken(str) {
  if (!token || !str) return String(str || '');
  return String(str).split(token).join('***');
}

const SKIP_NAMES = new Set(['.git', '.github', 'node_modules', 'dist', '.DS_Store', 'AGENTS.md']);

function copyClean(src, dst, preserveNodeModules = false) {
  const stat = fs.statSync(src);
  if (!stat.isDirectory()) {
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
    if (stat.mode & 0o111) {
      fs.chmodSync(dst, stat.mode);
    }
    return;
  }

  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP_NAMES.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const dstPath = path.join(dst, entry.name);
    if (entry.isDirectory()) {
      copyClean(srcPath, dstPath, preserveNodeModules);
    } else {
      fs.copyFileSync(srcPath, dstPath);
    }
  }
}

function cleanDir(targetDir, preserveNodeModules = false) {
  if (!fs.existsSync(targetDir)) return;
  if (!preserveNodeModules) {
    fs.rmSync(targetDir, { recursive: true, force: true });
    return;
  }
  for (const entry of fs.readdirSync(targetDir)) {
    if (entry === 'node_modules') continue;
    fs.rmSync(path.join(targetDir, entry), { recursive: true, force: true });
  }
}

function acquireRepoSource(repoName, branch) {
  const siblingDir = path.resolve(repoRoot, '..', repoName);
  if (!forceRemote && !token && fs.existsSync(siblingDir)) {
    console.log(`[assemble] Using local sibling ../${repoName}`);
    return { dir: siblingDir, cleanup: () => {} };
  }

  const tmpDir = path.join(repoRoot, `.tmp_assemble_${repoName}`);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  const remoteUrl = token
    ? `https://x-access-token:${token}@github.com/${owner}/${repoName}.git`
    : `https://github.com/${owner}/${repoName}.git`;

  console.log(`[assemble] Cloning ${owner}/${repoName}@${branch}`);
  try {
    execFileSync('git', ['clone', '--depth', '1', '--branch', branch, remoteUrl, tmpDir], {
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }
    });
  } catch (err) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    const stderr = scrubToken(err?.stderr?.toString?.() || err?.message || '');
    console.error(`[assemble] ERROR: Failed to clone ${owner}/${repoName}@${branch}`);
    if (stderr) console.error(`[assemble] Details: ${stderr.trim()}`);
    console.error('[assemble] Set MANIFEST_RELEASE_TOKEN (GitHub PAT with Contents: Read on all 7 private manifest-* repos).');
    process.exit(1);
  }

  // Strip .git immediately so remote credentials never sit on disk
  fs.rmSync(path.join(tmpDir, '.git'), { recursive: true, force: true });
  return {
    dir: tmpDir,
    cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true })
  };
}

// 1. Assemble manifest-core
const coreSrc = acquireRepoSource(config.core.repo, config.core.branch || 'main');
try {
  for (const relPath of config.core.copyPaths) {
    const srcPath = path.join(coreSrc.dir, relPath);
    const dstPath = path.join(repoRoot, relPath);
    if (!fs.existsSync(srcPath)) continue;
    const isDir = fs.statSync(srcPath).isDirectory();
    if (isDir) {
      cleanDir(dstPath, !forceRemote);
    }
    copyClean(srcPath, dstPath, !forceRemote);
  }
} finally {
  coreSrc.cleanup();
}

// Ensure release repo package.json keeps the assemble script
const pkgPath = path.join(repoRoot, 'package.json');
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
pkg.scripts = pkg.scripts || {};
pkg.scripts.assemble = 'node scripts/assemble-release.mjs';
fs.writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');

// 2. Assemble all 6 games
for (const game of config.games) {
  const gameSrc = acquireRepoSource(game.repo, game.branch || 'main');
  try {
    const targetDir = path.join(repoRoot, game.dir);
    cleanDir(targetDir, !forceRemote);
    copyClean(gameSrc.dir, targetDir, !forceRemote);
  } finally {
    gameSrc.cleanup();
  }
}

console.log(`[assemble] Assembled manifest-core + ${config.games.length} games into Manifest---Ghost-Palette.`);
