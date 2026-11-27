/**
 * 강화 게임 — Electron 메인 프로세스.
 * 창을 만들기 전에 저장소 main과 지금 게임을 비교한다.
 * 게임 규칙은 받아 둔 src에 있고, 메인은 저장과 업데이트만 맡는다.
 * 세이브는 userData/BladeForge/save.json 에 두며, 업데이트가 지우지 않는다.
 */

import { app, BrowserWindow, ipcMain, Menu } from "electron";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Store from "electron-store";
import { readBundledSha, syncGame } from "./updater.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** 개발/패키징, 윈도우/리눅스에서 같은 폴더를 쓰기 위해 이름을 고정한다. */
app.setPath("userData", path.join(app.getPath("appData"), "BladeForge"));
app.setName("강화 게임");
app.setAppUserModelId("com.bladeforge.game");

let store;
let splash = null;
let game = null;
let handedOff = false;
let choiceWaiter = null;
const updateAbort = new AbortController();

function openStore() {
  store = new Store({
    name: "save",
  });
}

function readState() {
  try {
    return store.get("state", null);
  } catch {
    return null;
  }
}

/** 렌더러가 아무 객체나 기록하지 못하게, JSON으로 직렬화되는 작은 객체만 받는다. */
function isSavable(state) {
  if (!state || typeof state !== "object" || Array.isArray(state)) return false;
  try {
    const json = JSON.stringify(state);
    return json.length > 2 && json.length < 200000;
  } catch {
    return false;
  }
}

function fontsourceDir() {
  const unpacked = path.join(process.resourcesPath, "app.asar.unpacked", "node_modules", "@fontsource");
  if (fs.existsSync(unpacked)) return unpacked;
  const dev = path.join(app.getAppPath(), "node_modules", "@fontsource");
  return fs.existsSync(dev) ? dev : "";
}

function sendStatus(status) {
  if (splash && !splash.isDestroyed()) splash.webContents.send("splash:status", status);
}

function resolveChoice(agreed) {
  if (!choiceWaiter) return;
  const resolve = choiceWaiter;
  choiceWaiter = null;
  resolve(agreed);
}

function createSplash() {
  splash = new BrowserWindow({
    width: 560,
    height: 380,
    resizable: false,
    maximizable: false,
    backgroundColor: "#0c0b09",
    title: "강화 게임",
    autoHideMenuBar: true,
    show: false,
    icon: path.join(__dirname, "../../build/icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "splash-preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  splash.on("closed", () => {
    splash = null;
    if (!handedOff) app.quit();
  });
  return splash;
}

function createGame(indexPath) {
  game = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 1180,
    minHeight: 800,
    backgroundColor: "#0c0b09",
    title: "강화 게임",
    autoHideMenuBar: true,
    show: false,
    icon: path.join(__dirname, "../../build/icon.png"),
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  let fellBack = false;
  game.webContents.on("did-fail-load", () => {
    const bundled = path.join(__dirname, "../renderer/index.html");
    if (fellBack || indexPath === bundled) return;
    fellBack = true;
    game.loadFile(bundled);
  });

  game.once("ready-to-show", () => {
    handedOff = true;
    game.show();
    if (splash && !splash.isDestroyed()) splash.close();
  });
  game.loadFile(indexPath);
}

function focusRunning() {
  const window = game && !game.isDestroyed() ? game : splash;
  if (!window || window.isDestroyed()) return;
  if (window.isMinimized()) window.restore();
  window.focus();
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", focusRunning);

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    openStore();

    ipcMain.on("save:load", (event) => {
      event.returnValue = readState();
    });

    ipcMain.on("save:write", (event, state) => {
      if (!isSavable(state)) {
        event.returnValue = false;
        return;
      }
      store.set("state", state);
      event.returnValue = true;
    });

    ipcMain.on("splash:choose", (_event, choice) => {
      if (choice === "skip") updateAbort.abort();
      resolveChoice(choice === "login");
    });

    const opening = createSplash();
    await opening.loadFile(path.join(__dirname, "splash.html"));
    if (!splash || splash.isDestroyed()) return;
    splash.show();

    const result = await syncGame({
      liveDir: path.join(app.getPath("userData"), "live"),
      originDir: path.join(app.getPath("userData"), "origin-cli"),
      bundledDir: path.join(__dirname, ".."),
      bundledSha: readBundledSha(path.join(__dirname, "bundled-revision.json")),
      fontDir: fontsourceDir(),
      signal: updateAbort.signal,
      onStatus: sendStatus,
    });

    if (!splash || splash.isDestroyed()) return;
    const indexPath = result.indexPath || path.join(__dirname, "../renderer/index.html");
    createGame(indexPath);
  });

  app.on("window-all-closed", () => {
    app.quit();
  });
}
