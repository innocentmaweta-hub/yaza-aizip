import { app, BrowserWindow, ipcMain } from "electron";
import path, { dirname } from "path";
import { fileURLToPath } from "url";
import OpenAI from "openai";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

// ESM-compatible __dirname polyfill
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Disable GPU and sandbox to prevent network service crashes on some systems
app.commandLine.appendSwitch('disable-gpu');
app.commandLine.appendSwitch('disable-software-rasterizer');
app.commandLine.appendSwitch('no-sandbox');

dotenv.config();

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const OPENAI_KEY = process.env.OPENAI_API_KEY;

let provider = null;
let openaiClient = null;
let MODEL = null;

if (GEMINI_KEY) {
  provider = 'gemini';
  MODEL = 'gemini-2.0-flash';
  console.log('Electron Provider: Google Gemini (gemini-2.0-flash)');
} else if (OPENAI_KEY?.startsWith('sk-or-')) {
  provider = 'openrouter';
  openaiClient = new OpenAI({ apiKey: OPENAI_KEY, baseURL: 'https://openrouter.ai/api/v1' });
  MODEL = 'openai/gpt-4o';
  console.log('Electron Provider: OpenRouter (openai/gpt-4o)');
} else if (OPENAI_KEY) {
  provider = 'openai';
  openaiClient = new OpenAI({ apiKey: OPENAI_KEY });
  MODEL = 'gpt-4o';
  console.log('Electron Provider: OpenAI (gpt-4o)');
} else {
  console.warn('WARNING: No API key found for Electron. Set GEMINI_API_KEY or OPENAI_API_KEY in .env file.');
}

function createWindow() {
  // Determine the icon path based on whether we're in development or production
  const isDev = !app.isPackaged;
  const iconPath = isDev
    ? path.join(__dirname, 'src', 'assets', 'logo.png')
    : path.join(process.resourcesPath, 'src', 'assets', 'logo.png');

  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    frame: false,
    icon: iconPath,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  if (isDev) {
    win.loadURL("http://localhost:5000");
    win.webContents.openDevTools();
  } else {
    win.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }

  // Error handling for failed loads
  win.webContents.on('did-fail-load', (event, errorCode, errorDescription) => {
    console.error('Failed to load:', errorDescription);
  });

  win.on('maximize', () => win.webContents.send('window-maximized-change', true));
  win.on('unmaximize', () => win.webContents.send('window-maximized-change', false));

  ipcMain.on('window-minimize', () => win.minimize());
  ipcMain.on('window-maximize', () => win.isMaximized() ? win.unmaximize() : win.maximize());
  ipcMain.on('window-close', () => win.close());
}

ipcMain.handle('analyze-student-paper', async (event, payload) => {
  try {
    if (!provider) {
      throw new Error('No AI provider configured. Set GEMINI_API_KEY or OPENAI_API_KEY in .env file.');
    }

    console.log(`Starting grading pipeline via ${provider}...`);

    const { studentInfo, markingScheme, studentPaper } = payload;

    if (!studentPaper) {
      throw new Error("Missing student paper data.");
    }

    const hasScheme = !!markingScheme;
    const cleanPaper = studentPaper.includes(',') ? studentPaper.split(',')[1] : studentPaper;
    const paperMime = studentPaper.startsWith('data:') ? studentPaper.split(';')[0].replace('data:', '') : 'image/jpeg';

    let cleanScheme = null;
    let schemeMime = null;
    if (hasScheme) {
      cleanScheme = markingScheme.includes(',') ? markingScheme.split(',')[1] : markingScheme;
      schemeMime = markingScheme.startsWith('data:') ? markingScheme.split(';')[0].replace('data:', '') : 'image/jpeg';
    }

    const promptMessage = `
You are an expert academic evaluator. ${hasScheme ? 'Grade the student\'s answers strictly against the attached marking scheme.' : 'Grade the student\'s answers using standard academic criteria.'}

Student Metadata (may be incomplete — extract from the paper if missing):
- Name: ${studentInfo?.name || 'Unknown'}
- Reg No: ${studentInfo?.regNo || 'Unknown'}
- Course Code: ${studentInfo?.courseCode || 'Unknown'}
- Program: ${studentInfo?.program || 'Unknown'}
- Year: ${studentInfo?.year || 'Unknown'}
- Exam Date: ${studentInfo?.examDate || 'Unknown'}

Instructions:
1. ${hasScheme ? 'Study the marking scheme carefully to understand all questions and their maximum marks.' : 'Identify all questions from the student paper and estimate appropriate marks for each.'}
2. Examine the student paper and evaluate each answer.
3. Assign a score per question and provide brief, constructive feedback for each.
4. Compute the total score and assign a letter grade.
5. Also attempt to extract the student's identity from the paper itself if visible.
${!hasScheme ? '6. Note in the overall feedback that no marking scheme was provided and general criteria were used.' : ''}

Return ONLY a valid JSON object with this exact structure (no markdown, no extra text):
{
  "total_score": "X/Y",
  "grade": "A|B|C|D|F",
  "questions": [
    { "q": 1, "score": "X/Y", "feedback": "Brief feedback for this question" }
  ],
  "feedback": "Overall summary of the student's performance.",
  "extracted_info": {
    "name": "",
    "regNo": "",
    "program": "",
    "year": "",
    "courseCode": "",
    "examDate": ""
  }
}
`;

    let result;
    if (provider === 'gemini') {
      const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });
      const parts = [{ text: promptMessage }];
      if (hasScheme) {
        parts.push({ inlineData: { mimeType: schemeMime, data: cleanScheme } });
      }
      parts.push({ inlineData: { mimeType: paperMime, data: cleanPaper } });

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: [{ role: 'user', parts }],
        config: { responseMimeType: 'application/json' }
      });
      result = JSON.parse(response.text);
    } else {
      const content = [
        { type: 'text', text: promptMessage },
        { type: 'image_url', image_url: { url: `data:${paperMime};base64,${cleanPaper}` } }
      ];
      if (hasScheme) {
        content.splice(1, 0, { type: 'image_url', image_url: { url: `data:${schemeMime};base64,${cleanScheme}` } });
      }

      const response = await openaiClient.chat.completions.create({
        model: MODEL,
        response_format: { type: "json_object" },
        messages: [{ role: "user", content }]
      });

      result = JSON.parse(response.choices[0].message.content);
    }

    console.log(`Grading completed successfully via ${provider}.`);
    return result;

  } catch (error) {
    console.error("Error in grading pipeline:", error);
    return {
      error: true,
      message: error.message || "Failed to complete grading process."
    };
  }
});

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  ipcMain.removeAllListeners('window-minimize');
  ipcMain.removeAllListeners('window-maximize');
  ipcMain.removeAllListeners('window-close');
  ipcMain.removeHandler('analyze-student-paper');
  if (process.platform !== 'darwin') app.quit();
});