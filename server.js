import 'dotenv/config';
import express from 'express';
import OpenAI from 'openai';

const app = express();
app.use(express.json({ limit: '50mb' }));

const apiKey = process.env.OPENAI_API_KEY || '';
const isOpenRouter = apiKey.startsWith('sk-or-');

const openai = new OpenAI({
  apiKey,
  ...(isOpenRouter && { baseURL: 'https://openrouter.ai/api/v1' })
});

const MODEL = isOpenRouter ? 'openai/gpt-4o' : 'gpt-4o';

app.post('/api/grade', async (req, res) => {
  try {
    const { studentInfo, markingScheme, studentPaper } = req.body;

    if (!markingScheme || !studentPaper) {
      return res.status(400).json({ error: true, message: "Missing marking scheme or student paper data." });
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
      model: MODEL,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: promptMessage },
            {
              type: 'image_url',
              image_url: { url: `data:${schemeMime};base64,${cleanScheme}` }
            },
            {
              type: 'image_url',
              image_url: { url: `data:${paperMime};base64,${cleanPaper}` }
            }
          ]
        }
      ]
    });

    const resultText = response.choices[0].message.content;
    const parsed = JSON.parse(resultText);
    console.log("Grading completed successfully.");
    return res.json(parsed);

  } catch (error) {
    console.error("Error in grading pipeline:", error);
    return res.status(500).json({ error: true, message: error.message || "Failed to complete grading." });
  }
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Grading API server running on port ${PORT}`);
});
