import 'dotenv/config';
import { app, BrowserWindow, ipcMain } from "electron";
import path from "path";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({});

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    frame: false,
    webPreferences: {
      preload: path.join(app.getAppPath(), "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.loadURL("http://localhost:3000");

  ipcMain.on('window-minimize', () => win.minimize());

  ipcMain.on('window-maximize', () => {
    if (win.isMaximized()) {
      win.unmaximize();
    } else {
      win.maximize();
    }
  });

  ipcMain.on('window-close', () => win.close());

  // Send window state updates to the React frontend
  win.on('maximize', () => win.webContents.send('window-maximized-change', true));
  win.on('unmaximize', () => win.webContents.send('window-maximized-change', false));

  ipcMain.handle('analyze-student-paper', async (event, paperContent) => {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `You are an AI assessment assistant. Please grade and analyze this student paper contextually:\n\n${paperContent}`,
      });
      return response.text;
    } catch (error) {
      console.error("Gemini API Pipeline Failure:", error);
      return `Backend Failure processing AI stream: ${error.message}`;
    }
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  ipcMain.removeAllListeners('window-minimize');
  ipcMain.removeAllListeners('window-maximize');
  ipcMain.removeAllListeners('window-close');
  ipcMain.removeHandler('analyze-student-paper');
  if (process.platform !== 'darwin') app.quit();
});