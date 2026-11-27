/**
 * 렌더러와 메인 사이의 좁은 문.
 * 저장은 메인 프로세스의 electron-store만 건드리고,
 * 페이지에는 load / write 두 함수만 노출한다.
 * write는 sendSync라서 창을 닫는 순간에도 마지막 강화가 디스크에 남는다.
 */

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("forgeAPI", {
  load() {
    return ipcRenderer.sendSync("save:load");
  },
  write(state) {
    return ipcRenderer.sendSync("save:write", state);
  },
});
