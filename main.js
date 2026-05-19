import { app, BrowserWindow, ipcMain } from "electron";
import path from "path";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    frame: false,
    webPreferences: {
      preload: path.join(app.getAppPath(), "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadURL("http://localhost:3000");

  win.on('maximize', () => win.webContents.send('window-maximized-change', true));
  win.on('unmaximize', () => win.webContents.send('window-maximized-change', false));

  ipcMain.on('window-minimize', () => win.minimize());
  ipcMain.on('window-maximize', () => win.isMaximized() ? win.unmaximize() : win.maximize());
  ipcMain.on('window-close', () => win.close());
}

ipcMain.handle('analyze-student-paper', async (event, payload) => {
  try {
    console.log("Starting OpenAI Grading Pipeline...");

    const { studentInfo, markingScheme, studentPaper } = payload;

    if (!markingScheme || !studentPaper) {
      throw new Error("Missing marking scheme or student paper data.");
    }

    const cleanScheme = markingScheme.includes(',') ? markingScheme.split(',')[1] : markingScheme;
    const cleanPaper = studentPaper.includes(',') ? studentPaper.split(',')[1] : studentPaper;

    const schemeMime = markingScheme.startsWith('data:') ? markingScheme.split(';')[0].replace('data:', '') : 'image/jpeg';
    const paperMime = studentPaper.startsWith('data:') ? studentPaper.split(';')[0].replace('data:', '') : 'image/jpeg';

    const promptMessage = `
You are an expert academic evaluator. Grade the provided student answer paper strictly against the attached marking scheme.

Student Metadata (may be incomplete — extract from the paper if missing):
- Name: ${studentInfo?.name || 'Unknown'}
- Reg No: ${studentInfo?.regNo || 'Unknown'}
- Course Code: ${studentInfo?.courseCode || 'Unknown'}
- Program: ${studentInfo?.program || 'Unknown'}
- Year: ${studentInfo?.year || 'Unknown'}
- Exam Date: ${studentInfo?.examDate || 'Unknown'}

Instructions:
1. Study the marking scheme carefully to understand all questions and their maximum marks.
2. Examine the student paper and evaluate each answer against the scheme.
3. Assign a score per question and provide brief, constructive feedback for each.
4. Compute the total score and assign a letter grade.
5. Also attempt to extract the student's identity from the paper itself if visible.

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

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: promptMessage },
            {
              type: "image_url",
              image_url: { url: `data:${schemeMime};base64,${cleanScheme}` }
            },
            {
              type: "image_url",
              image_url: { url: `data:${paperMime};base64,${cleanPaper}` }
            }
          ]
        }
      ]
    });

    const resultText = response.choices[0].message.content;
    console.log("Grading completed successfully by OpenAI.");
    return JSON.parse(resultText);

  } catch (error) {
    console.error("Error in OpenAI Pipeline:", error);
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
