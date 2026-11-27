/**
 * 시작 창에만 쓰는 문.
 * 게임 저장은 열지 않고, 로그인할지 그냥 실행할지만 메인에 전한다.
 */

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("splash", {
  onStatus(callback) {
    ipcRenderer.on("splash:status", (_event, status) => callback(status));
  },
  choose(choice) {
    ipcRenderer.send("splash:choose", choice === "login" ? "login" : "skip");
  },
});
