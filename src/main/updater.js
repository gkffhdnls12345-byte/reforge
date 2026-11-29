/**
 * 실행할 때마다 공개 깃허브를 로그인 없이 읽어 본다.
 * 새 커밋이 있으면 게임 내용만 받아 맞추고, 실패하면 가진 파일로 바로 연다.
 */

import { createHash } from "node:crypto";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import https from "node:https";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import {
  commitsUrl,
  installSnapshot,
  loginUrlFromOutput,
  originRelease,
  parseCommitSha,
  parseToken,
  preparePlayableIndex,
  tarballUrl,
  updateDecision,
} from "./update-core.js";

const require = createRequire(import.meta.url);
const tar = require("tar");

function aborted(signal) {
  if (!signal?.aborted) return;
  const error = new Error("aborted");
  error.code = "abort";
  throw error;
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

export function readBundledSha(file) {
  const sha = readJson(file)?.sha;
  return typeof sha === "string" ? sha.trim().toLowerCase() : "";
}

export function readLocalSha(liveDir) {
  const sha = readJson(path.join(liveDir, "revision.json"))?.sha;
  return typeof sha === "string" ? sha.trim().toLowerCase() : "";
}

function sha256File(file) {
  const hash = createHash("sha256");
  hash.update(fs.readFileSync(file));
  return hash.digest("hex");
}

function requestOnce(url, { headers, signal, timeoutMs = 8000 }) {
  return new Promise((resolve, reject) => {
    const lib = new URL(url).protocol === "http:" ? http : https;
    const req = lib.request(url, { method: "GET", headers: { "User-Agent": "BladeForge", ...headers } }, (res) => {
      resolve(res);
    });
    req.setTimeout(timeoutMs, () => {
      req.destroy(Object.assign(new Error("timeout"), { code: "timeout" }));
    });
    const stop = () => req.destroy(Object.assign(new Error("aborted"), { code: "abort" }));
    signal?.addEventListener("abort", stop, { once: true });
    req.on("error", (error) => {
      signal?.removeEventListener("abort", stop);
      reject(error);
    });
    req.on("close", () => signal?.removeEventListener("abort", stop));
    req.end();
  });
}

function readBody(res, { onProgress, signal, dest } = {}) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    const file = dest ? fs.createWriteStream(dest) : null;
    let received = 0;
    let settled = false;
    const total = Number(res.headers["content-length"]) || 0;
    const fail = (error) => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", stop);
      file?.destroy();
      res.destroy();
      if (dest) fs.rmSync(dest, { force: true });
      reject(error);
    };
    const stop = () => fail(Object.assign(new Error("aborted"), { code: "abort" }));
    signal?.addEventListener("abort", stop, { once: true });
    res.on("data", (chunk) => {
      received += chunk.length;
      if (file) file.write(chunk);
      else chunks.push(chunk);
      if (onProgress && total > 0) onProgress(Math.min(1, received / total));
    });
    res.on("error", fail);
    res.on("end", () => {
      if (settled) return;
      if (!file) {
        settled = true;
        signal?.removeEventListener("abort", stop);
        resolve(Buffer.concat(chunks));
        return;
      }
      file.end();
    });
    file?.on("error", fail);
    file?.on("finish", () => {
      if (settled) return;
      settled = true;
      signal?.removeEventListener("abort", stop);
      resolve(dest);
    });
  });
}

async function downloadToFile(url, dest, { headers, onProgress, signal, allowRedirect = true, timeoutMs } = {}, hops = 0) {
  aborted(signal);
  if (hops > 4) throw new Error("redirect");
  const response = await requestOnce(url, { headers, signal, timeoutMs });
  const status = response.statusCode || 0;
  if (status >= 300 && status < 400) {
    response.resume();
    if (!allowRedirect) throw Object.assign(new Error(`HTTP ${status}`), { status });
    const next = response.headers.location;
    if (!next) throw new Error("redirect");
    return downloadToFile(new URL(next, url).href, dest, { onProgress, signal, allowRedirect: true }, hops + 1);
  }
  if (status === 401 || status === 403) {
    response.resume();
    throw Object.assign(new Error("auth"), { status, code: "auth" });
  }
  if (status !== 200) {
    response.resume();
    throw Object.assign(new Error(`HTTP ${status}`), { status });
  }
  const type = String(response.headers["content-type"] || "");
  if (type.includes("json")) {
    const payload = JSON.parse((await readBody(response, { signal })).toString("utf8"));
    if (payload?.downloadUrl) {
      return downloadToFile(payload.downloadUrl, dest, { onProgress, signal }, hops + 1);
    }
    throw new Error("압축 주소가 없다.");
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  await readBody(response, { onProgress, signal, dest });
  return dest;
}

function existingOriginBins() {
  const localApp = process.env.LOCALAPPDATA;
  return [
    localApp && path.join(localApp, "cursor", "bin", "origin.exe"),
    path.join(os.homedir(), ".local", "bin", "origin"),
    path.join(os.homedir(), ".local", "bin", "origin.exe"),
  ].filter(Boolean);
}

function managedOrigin(root, release) {
  return path.join(root, release.version, release.binary);
}

async function ensureOrigin(root, release, { onProgress, signal }) {
  const managed = managedOrigin(root, release);
  if (fs.existsSync(managed)) return managed;
  const archive = path.join(root, `${release.version}.tar.gz`);
  fs.mkdirSync(root, { recursive: true });
  await downloadToFile(release.url, archive, {
    onProgress,
    signal,
    allowRedirect: false,
  });
  const actual = sha256File(archive);
  if (actual !== release.sha256) {
    fs.rmSync(archive, { force: true });
    throw new Error("업데이트 도구의 해시가 일치하지 않는다.");
  }
  const staging = path.join(root, `${release.version}.incoming`);
  fs.rmSync(staging, { recursive: true, force: true });
  fs.mkdirSync(staging, { recursive: true });
  await tar.x({ file: archive, cwd: staging });
  const found = findUnpackedBinary(staging, release.binary);
  if (!found) throw new Error("업데이트 도구 압축에 실행 파일이 없다.");
  const versionDir = path.join(root, release.version);
  fs.rmSync(versionDir, { recursive: true, force: true });
  fs.mkdirSync(versionDir, { recursive: true });
  fs.copyFileSync(found, managed);
  if (process.platform !== "win32") fs.chmodSync(managed, 0o755);
  fs.rmSync(staging, { recursive: true, force: true });
  fs.rmSync(archive, { force: true });
  return managed;
}

function findUnpackedBinary(dir, name) {
  const direct = path.join(dir, name);
  if (fs.existsSync(direct) && fs.lstatSync(direct).isFile()) return direct;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.isSymbolicLink()) continue;
    const nested = path.join(dir, entry.name, name);
    if (fs.existsSync(nested) && fs.lstatSync(nested).isFile()) return nested;
  }
  return "";
}

function runCommand(binary, args, { signal, onOutput, timeoutMs = 0 }) {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, {
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    const out = [];
    const err = [];
    let opened = "";
    const publish = () => {
      if (!onOutput) return;
      const url = loginUrlFromOutput(`${out.join("")}\n${err.join("")}`);
      if (!url || url === opened) return;
      opened = url;
      onOutput(url);
    };
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      out.push(chunk);
      publish();
    });
    child.stderr.on("data", (chunk) => {
      err.push(chunk);
      publish();
    });
    const stop = () => child.kill();
    const timer = timeoutMs > 0 ? setTimeout(stop, timeoutMs) : null;
    signal?.addEventListener("abort", stop, { once: true });
    child.on("error", (error) => {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
      reject(error);
    });
    child.on("close", (code) => {
      if (timer) clearTimeout(timer);
      signal?.removeEventListener("abort", stop);
      if (signal?.aborted) {
        const error = new Error("aborted");
        error.code = "abort";
        reject(error);
        return;
      }
      resolve({ code: code ?? 1, stdout: out.join(""), stderr: err.join("") });
    });
  });
}

async function tokenFrom(binary, signal) {
  const result = await runCommand(binary, ["auth", "token"], { signal, timeoutMs: 30000 });
  if (result.code !== 0) return "";
  return parseToken(result.stdout);
}

async function remoteSha(token, signal) {
  aborted(signal);
  const headers = { Accept: "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await requestOnce(commitsUrl(), {
    headers,
    signal,
    timeoutMs: 8000,
  });
  const status = response.statusCode || 0;
  if (status === 401 || status === 403) {
    response.resume();
    throw Object.assign(new Error("auth"), { code: "auth", status });
  }
  if (status !== 200) {
    response.resume();
    throw Object.assign(new Error(`HTTP ${status}`), { status });
  }
  const raw = await readBody(response, { signal });
  return parseCommitSha(JSON.parse(raw.toString("utf8")));
}

async function fetchSnapshot(token, archivePath, signal) {
  const headers = { Accept: "application/gzip" };
  if (token) headers.Authorization = `Bearer ${token}`;
  await downloadToFile(tarballUrl(), archivePath, {
    headers,
    signal,
    timeoutMs: 120000,
  });
}

function playable(liveDir, fontHref) {
  const renderer = path.join(liveDir, "src", "renderer");
  if (!fs.existsSync(path.join(renderer, "index.html"))) return "";
  return preparePlayableIndex(renderer, fontHref);
}

function bundledIndex(bundledDir) {
  const index = path.join(bundledDir, "renderer", "index.html");
  return fs.existsSync(index) ? index : "";
}

function fontHref(fontDir) {
  if (!fontDir || !fs.existsSync(fontDir)) return "";
  return pathToFileURL(fontDir).href;
}

/**
 * 파일을 가진 사람은 로그인 없이 바로 연다.
 * 공개 깃허브를 읽을 수 있을 때만 최신 게임을 받아 온다.
 * 읽지 못하면 받아 둔 게임, 없으면 설치본을 연다.
 */
export async function syncGame({
  liveDir,
  originDir,
  bundledDir,
  bundledSha = "",
  fontDir = "",
  signal,
  onStatus,
}) {
  const fallback = () => ({
    indexPath: playable(liveDir, fontHref(fontDir)) || bundledIndex(bundledDir),
    source: fs.existsSync(path.join(liveDir, "src", "renderer", "index.html")) ? "live" : "bundled",
    sha: readLocalSha(liveDir) || bundledSha,
  });

  const report = (text, extra = {}) => onStatus?.({ text, ...extra });

  try {
    aborted(signal);
    report("게임을 여는 중입니다.", { showLogin: false });

    const remote = await remoteSha("", signal);
    const decision = updateDecision({
      localSha: readLocalSha(liveDir),
      remoteSha: remote,
      bundledSha,
    });
    if (decision === "current") {
      report("이미 저장소와 같은 버전입니다.", { showLogin: false });
      const indexPath = playable(liveDir, fontHref(fontDir));
      return indexPath
        ? { indexPath, source: "live", sha: remote }
        : fallback();
    }
    if (decision === "offline") {
      report("저장소에 연결하지 못했습니다. 설치된 버전으로 엽니다.", { showLogin: false });
      return fallback();
    }
    if (decision === "bundled") {
      report("이미 저장소와 같은 버전입니다.", { showLogin: false });
      return { indexPath: bundledIndex(bundledDir), source: "bundled", sha: bundledSha };
    }

    report("새 버전을 받는 중입니다.", { showLogin: false });
    const archive = path.join(originDir, "game.tar.gz");
    await fetchSnapshot("", archive, signal);
    const magic = Buffer.alloc(2);
    const handle = fs.openSync(archive, "r");
    fs.readSync(handle, magic, 0, 2, 0);
    fs.closeSync(handle);
    if (magic[0] !== 0x1f || magic[1] !== 0x8b) throw new Error("압축이 아니다.");
    await installSnapshot(archive, liveDir);
    fs.rmSync(archive, { force: true });
    fs.writeFileSync(
      path.join(liveDir, "revision.json"),
      `${JSON.stringify({ sha: remote }, null, 2)}\n`,
    );
    const indexPath = playable(liveDir, fontHref(fontDir));
    if (!indexPath) return fallback();
    report("저장소와 같은 버전으로 맞췄습니다.", { showLogin: false });
    return { indexPath, source: "live", sha: remote };
  } catch (error) {
    if (error?.code === "abort" || signal?.aborted) return fallback();
    const auth = error?.code === "auth" || error?.status === 401 || error?.status === 403;
    report(
      auth
        ? "저장소를 읽지 못했습니다. 설치된 버전으로 엽니다."
        : "저장소에 연결하지 못했습니다. 설치된 버전으로 엽니다.",
      { showLogin: auth },
    );
    return fallback();
  }
}
