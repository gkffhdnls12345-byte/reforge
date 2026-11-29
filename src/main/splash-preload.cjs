/**
 * 시작 창에만 쓰는 문.
 * 받는 중 상태를 보여 주고, 예전 버전으로 건너뛰는 선택은 없다.
 */

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("splash", {
  onStatus(callback) {
    ipcRenderer.on("splash:status", (_event, status) => callback(status));
  },
});
