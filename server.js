import 'dotenv/config';
import express from 'express';
import OpenAI from 'openai';
import { GoogleGenAI } from '@google/genai';

const app = express();
app.use(express.json({ limit: '50mb' }));

const GEMINI_KEY = process.env.GEMINI_API_KEY;
const OPENAI_KEY = process.env.OPENAI_API_KEY;

let provider = null;
let openaiClient = null;
let MODEL = null;

if (GEMINI_KEY) {
  provider = 'gemini';
  MODEL = 'gemini-2.0-flash';
  console.log('Provider: Google Gemini (gemini-2.0-flash)');
} else if (OPENAI_KEY?.startsWith('sk-or-')) {
  provider = 'openrouter';
  openaiClient = new OpenAI({ apiKey: OPENAI_KEY, baseURL: 'https://openrouter.ai/api/v1' });
  MODEL = 'openai/gpt-4o';
  console.log('Provider: OpenRouter (openai/gpt-4o)');
} else if (OPENAI_KEY) {
  provider = 'openai';
  openaiClient = new OpenAI({ apiKey: OPENAI_KEY });
  MODEL = 'gpt-4o';
  console.log('Provider: OpenAI (gpt-4o)');
} else {
  console.warn('WARNING: No API key found. Set GEMINI_API_KEY or OPENAI_API_KEY in .env');
}

function buildPrompt(studentInfo) {
  return `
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
4. Compute the total score and assign a letter grade (A, B, C, D, or F).
5. Also attempt to extract the student's identity from the paper itself if visible.

Return ONLY a valid JSON object with this exact structure (no markdown, no extra text):
{
  "total_score": "X/Y",
  "grade": "A",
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
}

async function gradeWithOpenAI(prompt, cleanScheme, schemeMime, cleanPaper, paperMime) {
  const response = await openaiClient.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [{
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        { type: 'image_url', image_url: { url: `data:${schemeMime};base64,${cleanScheme}` } },
        { type: 'image_url', image_url: { url: `data:${paperMime};base64,${cleanPaper}` } }
      ]
    }]
  });
  return JSON.parse(response.choices[0].message.content);
}

async function gradeWithGemini(prompt, cleanScheme, schemeMime, cleanPaper, paperMime) {
  const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [{
      role: 'user',
      parts: [
        { text: prompt },
        { inlineData: { mimeType: schemeMime, data: cleanScheme } },
        { inlineData: { mimeType: paperMime, data: cleanPaper } }
      ]
    }],
    config: { responseMimeType: 'application/json' }
  });
  return JSON.parse(response.text);
}

app.post('/api/grade', async (req, res) => {
  try {
    if (!provider) {
      return res.status(500).json({ error: true, message: 'No API key configured. Add GEMINI_API_KEY or OPENAI_API_KEY to your .env file.' });
    }

    const { studentInfo, markingScheme, studentPaper } = req.body;

    if (!markingScheme || !studentPaper) {
      return res.status(400).json({ error: true, message: 'Missing marking scheme or student paper data.' });
    }

    const cleanScheme = markingScheme.includes(',') ? markingScheme.split(',')[1] : markingScheme;
    const cleanPaper = studentPaper.includes(',') ? studentPaper.split(',')[1] : studentPaper;
    const schemeMime = markingScheme.startsWith('data:') ? markingScheme.split(';')[0].replace('data:', '') : 'image/jpeg';
    const paperMime = studentPaper.startsWith('data:') ? studentPaper.split(';')[0].replace('data:', '') : 'image/jpeg';

    const prompt = buildPrompt(studentInfo);

    let result;
    if (provider === 'gemini') {
      result = await gradeWithGemini(prompt, cleanScheme, schemeMime, cleanPaper, paperMime);
    } else {
      result = await gradeWithOpenAI(prompt, cleanScheme, schemeMime, cleanPaper, paperMime);
    }

    console.log(`Grading completed via ${provider}.`);
    return res.json(result);

  } catch (error) {
    console.error('Grading error:', error);
    return res.status(500).json({ error: true, message: error.message || 'Failed to complete grading.' });
  }
});

app.get('/api/status', (_req, res) => {
  res.json({ provider, model: MODEL });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Grading API server running on port ${PORT}`);
});
