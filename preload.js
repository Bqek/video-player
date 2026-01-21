const { contextBridge, ipcRenderer } = require('electron');

// 暴露安全的 API 给渲染进程
contextBridge.exposeInMainWorld('electronAPI', {
  // 选择视频文件
  selectVideo: () => ipcRenderer.invoke('select-video'),
  
  // 窗口控制
  toggleAlwaysOnTop: (flag) => ipcRenderer.invoke('toggle-always-on-top', flag),
  setOpacity: (opacity) => ipcRenderer.invoke('set-opacity', opacity),
  checkMouseInWindow: () => ipcRenderer.invoke('check-mouse-in-window'),
  minimizeWindow: () => ipcRenderer.send('minimize-window'),
  maximizeWindow: () => ipcRenderer.invoke('maximize-window'),
  closeWindow: () => ipcRenderer.invoke('close-window'),
});
