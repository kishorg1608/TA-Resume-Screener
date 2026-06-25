import express from 'express';
import path from 'path';
import os from 'os';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import * as mammoth from 'mammoth';
import { createServer as createViteServer } from 'vite';
import fs from 'fs';

const upload = multer({ dest: os.tmpdir() });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  app.post('/api/screen', upload.array('resumes'), async (req, res) => {
    try {
      const jd = req.body.jobDescription;
      const files = req.files as Express.Multer.File[];

      if (!jd || !files || files.length === 0) {
        return res.status(400).json({ error: 'Job description and files are required' });
      }

      const deepseekApiKey = process.env.DEEPSEEK_API_KEY;
      if (!deepseekApiKey) {
        return res.status(500).json({ error: 'DEEPSEEK_API_KEY is not configured in environment variables' });
      }

      const results = [];

      for (const file of files) {
        let text = '';
        try {
          const fileBuffer = await fs.promises.readFile(file.path);
          if (file.mimetype === 'application/pdf') {
            const parser = new PDFParse({ data: fileBuffer });
            const pdfData = await parser.getText();
            text = pdfData.text;
          } else if (
            file.mimetype === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
            file.originalname.endsWith('.docx')
          ) {
            const docxData = await mammoth.extractRawText({ buffer: fileBuffer });
            text = docxData.value;
          } else {
            text = fileBuffer.toString('utf-8');
          }
        } catch (e) {
          console.error(`Failed to parse ${file.originalname}`, e);
          continue;
        } finally {
          // Cleanup tmp file
          try {
            await fs.promises.unlink(file.path);
          } catch(e) {}
        }

        if (!text.trim()) {
           results.push({ fileName: file.originalname, score: 0, reasoning: 'Could not extract text from document.' });
           continue;
        }

        const prompt = `You are a strict and expert Talent Acquisition Screener. Evaluate the following candidate resume against the provided Job Description.
You must be STRICT and CRITICAL in your evaluation. Do not be overly generous or liberal with scoring. Generic resumes with only tangential or surface-level similarity to the core requirements must receive a low score.
A high score (80+) should ONLY be given to candidates who demonstrate direct, proven experience and strong proficiency in the specific core technologies, responsibilities, and domain expertise required.

Do not give the candidate the benefit of the doubt without clear evidence in their resume. Pay close attention to actual accomplishments vs generic responsibilities.

Return a JSON object with the following structure exactly (this must be valid JSON):
{
  "score": <number 0-100 indicating percentage fit. Be rigorous, 50 is an average tangential match, 80+ is a highly specific and excellent fit>,
  "reasoning": "<string summarizing specific strengths and critical gaps justifying the strict score, max 3 sentences>"
}

Job Description:
${jd}

Candidate Resume:
${text.substring(0, 30000)}`;

        try {
          const response = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${deepseekApiKey}`
            },
            body: JSON.stringify({
              model: 'deepseek-chat',
              messages: [{ role: 'user', content: prompt }],
              response_format: { type: 'json_object' }
            })
          });

          if (!response.ok) {
            const errText = await response.text();
            console.error('Deepseek API error:', errText);
            results.push({ fileName: file.originalname, score: 0, reasoning: `API Request Failed: ${response.status}` });
            continue;
          }

          const respData = await response.json();
          const content = respData.choices[0].message.content;
          let parsed;
          try {
            parsed = JSON.parse(content);
          } catch (e) {
             console.error('Failed to parse JSON from LLM: ', content);
             parsed = { score: 0, reasoning: 'Failed to process AI response format.' };
          }

          results.push({
             fileName: file.originalname,
             score: parsed.score || 0,
             reasoning: parsed.reasoning || "No reasoning provided."
          });
        } catch (e: any) {
          console.error('Error contacting AI:', e);
          results.push({ fileName: file.originalname, score: 0, reasoning: `Request error: ${e.message}` });
        }
      }

      results.sort((a, b) => b.score - a.score);
      res.json({ results });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Internal server error processing documents.' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
