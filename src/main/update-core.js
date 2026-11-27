/**
 * 설치본과 저장소를 비교하는 순수한 규칙.
 * 네트워크와 창은 여기 없다. 테스트가 이 파일만으로 판정을 확인한다.
 *
 * 기준은 버전 번호가 아니라 공개 깃허브 main의 커밋 SHA다.
 * 숫자가 그대로여도 커밋이 달라지면 새 버전으로 본다.
 * 받아 두는 것은 게임 소스(src)뿐이다. 세이브와 설치 프로그램은 건드리지 않는다.
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const tar = require("tar");

export const REPO = Object.freeze({
  owner: "gkffhdnls12345-byte",
  name: "reforge",
  branch: "main",
});

/**
 * 공개 설치 스크립트(downloads.cursor.com/origin/install)에 박혀 있는 최신 채널.
 * 앱이 처음 로그인할 때 이 파일을 받아 두고, SHA256이 같아야만 실행한다.
 */
export const ORIGIN_RELEASES = Object.freeze({
  "win32-x64": {
    version: "2026.11.27-14-13-03-830ba5d",
    url: "https://downloads.cursor.com/co/2026.11.27-14-13-03-830ba5d/windows-x64/co.tar.gz",
    sha256: "e35ad3ceaa6afbd8d4ee13546dfe09de0f18ae9d3ba168e21906e89c908fb089",
    binary: "origin.exe",
  },
  "linux-x64": {
    version: "2026.11.27-14-13-03-830ba5d",
    url: "https://downloads.cursor.com/co/2026.11.27-14-13-03-830ba5d/linux-x64/co.tar.gz",
    sha256: "4c7a656385daf44854e4209ef1f867ed1f77f9f3375ca94a90be35a3d640e49f",
    binary: "origin",
  },
  "linux-arm64": {
    version: "2026.11.27-14-13-03-830ba5d",
    url: "https://downloads.cursor.com/co/2026.11.27-14-13-03-830ba5d/linux-arm64/co.tar.gz",
    sha256: "5f8f3cfccb4439caad555f259637e861816b843ad25078b3c50988314fdaff0d",
    binary: "origin",
  },
  "darwin-x64": {
    version: "2026.11.27-14-13-03-830ba5d",
    url: "https://downloads.cursor.com/co/2026.11.27-14-13-03-830ba5d/darwin-x64/co.tar.gz",
    sha256: "17625807d6f5aae13b7decc6c26bbca736ebfb954d97a715a7405d99a9a1b775",
    binary: "origin",
  },
  "darwin-arm64": {
    version: "2026.11.27-14-13-03-830ba5d",
    url: "https://downloads.cursor.com/co/2026.11.27-14-13-03-830ba5d/darwin-arm64/co.tar.gz",
    sha256: "e92c4acf34eb05b3ef0ec72591d566aef0b915d7f4b395e65e4c824a83bba124",
    binary: "origin",
  },
});

export function originRelease(platform = process.platform, arch = process.arch) {
  if (platform === "win32") return ORIGIN_RELEASES["win32-x64"];
  return ORIGIN_RELEASES[`${platform}-${arch}`] || null;
}

export function commitsUrl(repo = REPO) {
  const query = new URLSearchParams({ sha: repo.branch, per_page: "1" });
  return `https://api.github.com/repos/${repo.owner}/${repo.name}/commits?${query}`;
}

export function tarballUrl(repo = REPO) {
  return `https://codeload.github.com/${repo.owner}/${repo.name}/tar.gz/refs/heads/${encodeURIComponent(repo.branch)}`;
}

export function sameRevision(left, right) {
  const a = String(left || "").trim().toLowerCase();
  const b = String(right || "").trim().toLowerCase();
  if (!/^[0-9a-f]{7,64}$/.test(a) || !/^[0-9a-f]{7,64}$/.test(b)) return false;
  return a === b || a.startsWith(b) || b.startsWith(a);
}

/**
 * localSha: 지난번에 받아 둔 게임.
 * bundledSha: 설치 파일 안에 들어 있는 게임.
 * remoteSha: 공개 깃허브 main의 맨 위 커밋.
 * 받아 둔 게임이 없고 설치본이 이미 저장소와 같으면 다시 받지 않는다.
 */
export function updateDecision({ localSha = "", remoteSha = "", bundledSha = "" } = {}) {
  if (!remoteSha) return "offline";
  if (sameRevision(localSha, remoteSha)) return "current";
  if (!localSha && sameRevision(bundledSha, remoteSha)) return "bundled";
  return "download";
}

export function parseCommitSha(payload) {
  const commits = Array.isArray(payload)
    ? payload
    : payload?.commits || payload?.data?.commits || payload?.items;
  const sha = Array.isArray(commits) ? commits[0]?.sha : payload?.sha;
  if (typeof sha !== "string") return "";
  const normal = sha.trim().toLowerCase();
  return /^[0-9a-f]{7,64}$/.test(normal) ? normal : "";
}

export function parseToken(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  for (const line of lines.reverse()) {
    const value = line
      .replace(/^bearer\s+/i, "")
      .replace(/^token[:=]\s*/i, "")
      .replace(/^["']|["']$/g, "");
    if (/^[A-Za-z0-9._~+/=-]{20,}$/.test(value)) return value;
  }
  return "";
}

const LOGIN_HOST = /(^|\.)cursor\.(com|sh)$/;

export function loginUrlFromOutput(text) {
  const found = String(text || "").match(/https:\/\/[^\s<>"']+/g) || [];
  for (const raw of found) {
    try {
      const url = new URL(raw.replace(/[).,]+$/, ""));
      if (url.protocol === "https:" && LOGIN_HOST.test(url.hostname)) return url.href;
    } catch {
      // 주소가 아니면 다음 조각을 본다.
    }
  }
  return "";
}

export function rewriteFontLinks(html, fontHref) {
  const base = String(fontHref || "").replace(/\/$/, "");
  if (!base) return html;
  return html.replaceAll("../../node_modules/@fontsource", base);
}

export function preparePlayableIndex(rendererDir, fontHref) {
  const indexPath = path.join(rendererDir, "index.html");
  const html = fs.readFileSync(indexPath, "utf8");
  if (!fontHref || !html.includes("../../node_modules/@fontsource")) return indexPath;
  const playPath = path.join(rendererDir, "index.play.html");
  fs.writeFileSync(playPath, rewriteFontLinks(html, fontHref));
  return playPath;
}

function copyFiles(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    if (entry.isSymbolicLink()) continue;
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyFiles(source, target);
    else if (entry.isFile()) fs.copyFileSync(source, target);
  }
}

export function snapshotRoot(extractedDir) {
  const own = path.join(extractedDir, "src", "renderer", "index.html");
  if (fs.existsSync(own)) return extractedDir;
  const children = fs.readdirSync(extractedDir, { withFileTypes: true }).filter((entry) => {
    return entry.isDirectory() && !entry.isSymbolicLink() && !entry.name.startsWith(".");
  });
  if (children.length !== 1) {
    throw new Error("스냅샷의 최상위 폴더를 알 수 없다.");
  }
  const nested = path.join(extractedDir, children[0].name);
  if (!fs.existsSync(path.join(nested, "src", "renderer", "index.html"))) {
    throw new Error("스냅샷에 게임이 없다.");
  }
  return nested;
}

export function copyGameSource(fromDir, toDir) {
  const source = path.join(fromDir, "src");
  if (!fs.existsSync(path.join(source, "renderer", "index.html"))) {
    throw new Error("스냅샷에 게임이 없다.");
  }
  fs.mkdirSync(toDir, { recursive: true });
  copyFiles(source, path.join(toDir, "src"));
  const manifest = path.join(fromDir, "package.json");
  const stat = fs.existsSync(manifest) ? fs.lstatSync(manifest) : null;
  if (stat?.isFile()) fs.copyFileSync(manifest, path.join(toDir, "package.json"));
}

/**
 * 압축을 임시 폴더에 푼 뒤 src와 package.json만 남긴다.
 * 심볼릭 링크와 src 밖의 파일은 복사하지 않는다.
 * 받는 도중 실패하면 이전에 받아 둔 게임을 그대로 둔다.
 */
export async function installSnapshot(archivePath, destDir) {
  const scratch = fs.mkdtempSync(path.join(os.tmpdir(), "bladeforge-"));
  const next = `${destDir}-next`;
  const prev = `${destDir}-prev`;
  try {
    await tar.x({ file: archivePath, cwd: scratch });
    const root = snapshotRoot(scratch);
    fs.rmSync(next, { recursive: true, force: true });
    copyGameSource(root, next);
    fs.rmSync(prev, { recursive: true, force: true });
    let movedAside = false;
    try {
      if (fs.existsSync(destDir)) {
        fs.renameSync(destDir, prev);
        movedAside = true;
      }
      fs.renameSync(next, destDir);
      fs.rmSync(prev, { recursive: true, force: true });
    } catch (error) {
      if (movedAside && !fs.existsSync(destDir) && fs.existsSync(prev)) {
        fs.renameSync(prev, destDir);
      }
      throw error;
    }
    return destDir;
  } finally {
    fs.rmSync(scratch, { recursive: true, force: true });
    fs.rmSync(next, { recursive: true, force: true });
  }
}
