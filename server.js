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
  console.warn('WARNING: No API key found. Set GEMINI_API_KEY or OPENAI_API_KEY in .env file.');
}

function buildPrompt(studentInfo, hasScheme) {
  const gradeInstructions = hasScheme
    ? `Grade the student's answers strictly against the attached marking scheme. Use the scheme's allocation of marks per question exactly.`
    : `No marking scheme was provided. Grade the student's answers using standard academic criteria:
- Completeness and accuracy of answers
- Depth of understanding demonstrated
- Logical structure and coherence
- Clarity of expression
Estimate reasonable marks out of 100 total, distributing across questions as appropriate for a university-level exam.`;

  return `
You are an expert academic evaluator. ${gradeInstructions}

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
4. Compute the total score and assign a letter grade (A+, A, B+, B, C+, C, D, or F).
5. Also attempt to extract the student's identity from the paper itself if visible.
${!hasScheme ? '6. Note in the overall feedback that no marking scheme was provided and general criteria were used.' : ''}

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

async function gradeWithOpenAI(prompt, cleanScheme, schemeMime, cleanPaper, paperMime, hasScheme) {
  const content = [{ type: 'text', text: prompt }];
  if (hasScheme) {
    content.push({ type: 'image_url', image_url: { url: `data:${schemeMime};base64,${cleanScheme}` } });
  }
  content.push({ type: 'image_url', image_url: { url: `data:${paperMime};base64,${cleanPaper}` } });

  const response = await openaiClient.chat.completions.create({
    model: MODEL,
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content }]
  });
  return JSON.parse(response.choices[0].message.content);
}

async function gradeWithGemini(prompt, cleanScheme, schemeMime, cleanPaper, paperMime, hasScheme) {
  const ai = new GoogleGenAI({ apiKey: GEMINI_KEY });
  const parts = [{ text: prompt }];
  if (hasScheme) {
    parts.push({ inlineData: { mimeType: schemeMime, data: cleanScheme } });
  }
  parts.push({ inlineData: { mimeType: paperMime, data: cleanPaper } });

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [{ role: 'user', parts }],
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

    if (!studentPaper) {
      return res.status(400).json({ error: true, message: 'Student paper is required.' });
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

    const prompt = buildPrompt(studentInfo, hasScheme);

    let result;
    if (provider === 'gemini') {
      result = await gradeWithGemini(prompt, cleanScheme, schemeMime, cleanPaper, paperMime, hasScheme);
    } else {
      result = await gradeWithOpenAI(prompt, cleanScheme, schemeMime, cleanPaper, paperMime, hasScheme);
    }

    console.log(`Grading completed via ${provider} (scheme: ${hasScheme ? 'yes' : 'no'}).`);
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
