// Job Tailor App — backend
// Serves the page, extracts CV text, calls an OpenAI-compatible LLM, and
// returns / builds .docx files. The API key stays on the server only.

require("dotenv").config();
const path = require("path");
const express = require("express");
const rateLimit = require("express-rate-limit");
const multer = require("multer");
const mammoth = require("mammoth");
const pdfParse = require("pdf-parse");
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
} = require("docx");

const {
  LLM_BASE_URL,
  LLM_MODEL,
  LLM_API_KEY,
  PORT = 3000,
  RATE_WINDOW_MINUTES = 15,
  RATE_MAX_REQUESTS = 10,
} = process.env;

if (!LLM_BASE_URL || !LLM_MODEL || !LLM_API_KEY) {
  console.error("Missing LLM_BASE_URL / LLM_MODEL / LLM_API_KEY. Copy .env.example to .env and fill it in.");
  process.exit(1);
}

const app = express();
app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

// Rate limit the expensive endpoints (protects your API budget)
const limiter = rateLimit({
  windowMs: Number(RATE_WINDOW_MINUTES) * 60 * 1000,
  max: Number(RATE_MAX_REQUESTS),
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many requests. Please wait a few minutes and try again." },
});

// CV upload: in memory, max 5 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

// ── Helpers ──────────────────────────────────────────────────────────────────

async function extractCvText(file) {
  if (!file) return "";
  const name = (file.originalname || "").toLowerCase();
  if (name.endsWith(".pdf")) {
    const data = await pdfParse(file.buffer);
    return data.text || "";
  }
  if (name.endsWith(".docx")) {
    const res = await mammoth.extractRawText({ buffer: file.buffer });
    return res.value || "";
  }
  if (name.endsWith(".txt") || name.endsWith(".md")) {
    return file.buffer.toString("utf8");
  }
  throw new Error("Unsupported CV file. Use PDF, DOCX, TXT, or MD.");
}

async function callLLM(jobText, cvText, language) {
  const system = [
    "You help tailor job applications. You never invent experience, dates,",
    "employers, metrics, or skills. You only reorder and reword facts that are",
    "present in the candidate's CV, mirroring the job's keywords where the CV",
    "genuinely supports them. Use a skills/results-focused approach: lead with",
    "measurable impact and do not draw attention to any experience or",
    "requirement gaps.",
  ].join(" ");

  const user = `
JOB POSTING:
"""${jobText}"""

CANDIDATE CV (source of truth — do not add anything not found here):
"""${cvText}"""

LANGUAGE FOR OUTPUT: ${language || "English"}

Return ONLY valid minified JSON with exactly these two keys, no markdown fences:
{
  "cv": "<the tailored CV as plain text. Use UPPERCASE section titles on their own lines (e.g. PROFESSIONAL SUMMARY, CORE SKILLS, EXPERIENCE, EDUCATION). Use lines starting with '- ' for bullet points.>",
  "cover_letter": "<a short, warm cover letter, 3-4 short paragraphs, plain text with blank lines between paragraphs.>"
}
`.trim();

  const resp = await fetch(`${LLM_BASE_URL.replace(/\/$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.4,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    }),
  });

  if (!resp.ok) {
    const t = await resp.text();
    throw new Error(`LLM request failed (${resp.status}): ${t.slice(0, 400)}`);
  }

  const data = await resp.json();
  let content = data?.choices?.[0]?.message?.content || "";
  // Strip accidental code fences
  content = content.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();

  try {
    const parsed = JSON.parse(content);
    return { cv: parsed.cv || "", cover_letter: parsed.cover_letter || "" };
  } catch {
    // Fallback: return raw text so the user still gets something
    return { cv: content, cover_letter: "" };
  }
}

// Build a .docx from plain text (UPPERCASE lines => headings, "- " => bullets)
function textToDocx(title, text) {
  const lines = String(text).split(/\r?\n/);
  const children = [
    new Paragraph({
      children: [new TextRun({ text: title, bold: true, size: 32, color: "1F4E79" })],
      spacing: { after: 160 },
    }),
  ];
  for (const raw of lines) {
    const line = raw.trimEnd();
    if (!line.trim()) {
      children.push(new Paragraph({ spacing: { after: 60 }, children: [] }));
      continue;
    }
    const isHeading = /^[A-Z0-9 &/.,'-]{3,}$/.test(line.trim()) && line.trim() === line.trim().toUpperCase();
    if (isHeading) {
      children.push(new Paragraph({
        spacing: { before: 160, after: 60 },
        children: [new TextRun({ text: line.trim(), bold: true, color: "1F4E79" })],
      }));
    } else if (/^[-*•]\s+/.test(line.trim())) {
      children.push(new Paragraph({
        bullet: { level: 0 },
        children: [new TextRun({ text: line.trim().replace(/^[-*•]\s+/, "") })],
      }));
    } else {
      children.push(new Paragraph({ children: [new TextRun({ text: line.trim() })] }));
    }
  }

  const doc = new Document({
    styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
    sections: [{
      properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 } } },
      children,
    }],
  });
  return Packer.toBuffer(doc);
}

// ── Routes ───────────────────────────────────────────────────────────────────

app.get("/api/health", (req, res) => res.json({ ok: true, model: LLM_MODEL }));

// Generate tailored text from job + CV
app.post("/api/generate", limiter, upload.single("cv"), async (req, res) => {
  try {
    const jobText = (req.body.job || "").trim();
    const language = (req.body.language || "English").trim();
    if (!jobText) return res.status(400).json({ error: "Please paste the job link or description." });

    let cvText = "";
    try {
      cvText = await extractCvText(req.file);
    } catch (e) {
      return res.status(400).json({ error: e.message });
    }
    if (!cvText.trim()) return res.status(400).json({ error: "Please upload a CV (PDF, DOCX, TXT, or MD)." });

    const result = await callLLM(jobText, cvText, language);
    res.json(result);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Something went wrong generating the documents. Try again." });
  }
});

// Turn a piece of text into a downloadable .docx
app.post("/api/download", async (req, res) => {
  try {
    const { type, text } = req.body || {};
    if (!text) return res.status(400).json({ error: "Nothing to download." });
    const title = type === "cover_letter" ? "Cover Letter" : "Tailored CV";
    const filename = type === "cover_letter" ? "Cover-Letter.docx" : "Tailored-CV.docx";
    const buffer = await textToDocx(title, text);
    res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
    res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
    res.send(buffer);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "Could not build the .docx file." });
  }
});

app.listen(PORT, () => console.log(`Job Tailor running on http://localhost:${PORT}  (model: ${LLM_MODEL})`));
