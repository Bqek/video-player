const { app, BrowserWindow, ipcMain, dialog, screen } = require("electron");
const path = require("path");

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 480,
    height: 360,
    minWidth: 400,
    minHeight: 300,
    frame: false,
    transparent: false,
    resizable: true,
    backgroundColor: "#1a1a1a",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile("renderer/index.html");

  // 开发时打开开发者工具
  // mainWindow.webContents.openDevTools();

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

// IPC 处理器

// 选择视频文件
ipcMain.handle("select-video", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile"],
    filters: [
      {
        name: "视频文件",
        extensions: ["mp4", "mkv", "avi", "mov", "webm", "flv", "wmv"],
      },
      { name: "所有文件", extensions: ["*"] },
    ],
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// 切换窗口置顶(强制刷新模式)
ipcMain.handle('toggle-always-on-top', (event, shouldBeOnTop) => {
  if (mainWindow) {
    if (shouldBeOnTop) {
      // 关键组合：先设为 false 再设为 true，有时能解决 macOS 上的状态失效问题
      mainWindow.setAlwaysOnTop(false);
      mainWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
      // 延迟一点点应用，确保系统状态切换完成
      setTimeout(() => {
        mainWindow.setAlwaysOnTop(true, 'screen-saver');
      }, 10);
    } else {
      mainWindow.setAlwaysOnTop(false);
      mainWindow.setVisibleOnAllWorkspaces(false);
    }
    return shouldBeOnTop;
  }
  return false;
});

// 设置窗口透明度
ipcMain.handle('set-opacity', (event, opacity) => {
  if (mainWindow) {
    // 允许完全透明
    const clampedOpacity = Math.max(0, Math.min(1.0, opacity));
    mainWindow.setOpacity(clampedOpacity);
    return clampedOpacity;
  }
  return 1.0;
});

// 最小化窗口
ipcMain.handle("minimize-window", () => {
  if (mainWindow) {
    mainWindow.minimize();
  }
});

// 最大化/还原窗口
ipcMain.handle("maximize-window", () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
      return false;
    } else {
      mainWindow.maximize();
      return true;
    }
  }
  return false;
});

// 关闭窗口
ipcMain.handle("close-window", () => {
  if (mainWindow) {
    mainWindow.close();
  }
});

// 检查鼠标是否在窗口内(用于解决 drag 区域不触发事件的问题)
ipcMain.handle('check-mouse-in-window', () => {
  if (!mainWindow) return false;
  const point = screen.getCursorScreenPoint();
  const bounds = mainWindow.getBounds();
  return (
    point.x >= bounds.x &&
    point.x <= bounds.x + bounds.width &&
    point.y >= bounds.y &&
    point.y <= bounds.y + bounds.height
  );
});
