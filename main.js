import { app, BrowserWindow, ipcMain } from "electron";
import path from "path";
import OpenAI from "openai";
import dotenv from "dotenv";

// Load environment variables from .env file
dotenv.config();

// Initialize the OpenAI SDK
// It automatically picks up process.env.OPENAI_API_KEY
const openai = new OpenAI();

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

  // Window controls handlers
  ipcMain.on('window-minimize', () => win.minimize());
  ipcMain.on('window-maximize', () => win.isMaximized() ? win.unmaximize() : win.maximize());
  ipcMain.on('window-close', () => win.close());
}

// Completed Step 3: Core AI Evaluation Engine using OpenAI Vision
ipcMain.handle('analyze-student-paper', async (event, payload) => {
  try {
    console.log("Starting OpenAI Grading Pipeline...");
    
    const { studentInfo, markingScheme, studentPaper } = payload;

    if (!markingScheme?.base64 || !studentPaper?.base64) {
      throw new Error("Missing marking scheme or student paper data.");
    }

    // Clean up base64 metadata headers if present
    const cleanScheme = markingScheme.base64.split(',')[1] || markingScheme.base64;
    const cleanPaper = studentPaper.base64.split(',')[1] || studentPaper.base64;

    const promptMessage = `
      You are an expert academic evaluator. Your task is to grade the provided student paper strictly against the attached marking scheme.
      
      Student Metadata:
      - Name: ${studentInfo.name || 'N/A'}
      - Reg No: ${studentInfo.regNo || 'N/A'}
      - Course Code: ${studentInfo.courseCode || 'N/A'}
      - Program: ${studentInfo.program || 'N/A'}
      
      Instructions:
      1. Carefully study the criteria outlined in the marking scheme image.
      2. Examine the student's written response paper image.
      3. Compute a total score based on accuracy and matching requirements.
      4. Provide a clear breakdown of criteria, what was done well, and what was missed.
      
      Return your response strictly as a JSON object matching this structure:
      {
        "totalScore": number,
        "maxScore": number,
        "grade": "string",
        "summary": "Overall assessment statement...",
        "breakdown": [
          { "criteria": "Criteria name", "score": number, "max": number, "feedback": "feedback string" }
        ],
        "recommendations": ["Recommendation 1", "Recommendation 2"]
      }
    `;

    // Execute using the OpenAI SDK format
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" }, // Enforces strict JSON back to the UI
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: promptMessage },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${cleanScheme}`,
              },
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${cleanPaper}`,
              },
            },
          ],
        },
      ],
    });

    const resultText = response.choices[0].message.content;
    console.log("Grading completed smoothly by OpenAI.");
    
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
  if (process.platform !== 'darwin') app.quit();
});