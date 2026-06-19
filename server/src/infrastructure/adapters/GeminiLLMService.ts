import { ILLMService, TailorResult } from "../../domain/ports.js";

export class GeminiLLMService implements ILLMService {
  private readonly baseUrl: string;
  private readonly model: string;
  private readonly apiKey: string;

  constructor() {
    this.baseUrl = process.env.LLM_BASE_URL || "";
    this.model = process.env.LLM_MODEL || "";
    this.apiKey = process.env.LLM_API_KEY || "";

    if (!this.baseUrl || !this.model || !this.apiKey) {
      console.warn("Warning: LLM credentials are not fully set up in the environment variables.");
    }
  }

  async tailorCvAndCoverLetter(
    jobText: string,
    cvText: string,
    language = "English",
    confirmedSkills: string[] = []
  ): Promise<TailorResult> {
    if (!this.baseUrl || !this.model || !this.apiKey) {
      throw new Error("LLM Service configuration is incomplete. Check LLM_BASE_URL, LLM_MODEL, and LLM_API_KEY in your .env file.");
    }

    const cleanConfirmedSkills = toStringList(confirmedSkills);

    const system = [
      "You help tailor job applications. The candidate's CV is the ONLY source of",
      "truth for facts. You never invent experience, dates, employers, metrics, or",
      "skills, and you never alter any fact that appears in the CV.",
      "",
      "HARD RULES — never break these:",
      "1. Never change any number, duration, years of experience, date, job title,",
      "   employer, or metric that appears in the CV. If the CV says '5 years',",
      "   keep '5 years'.",
      "2. Never copy a requirement value from the job posting into the CV. If the",
      "   job asks for '3+ years' but the CV shows 5 years, keep 5 years — never",
      "   reduce, inflate, or round a real value to match the posting.",
      "3. Keep ALL real skills from the CV, including skills the job does not ask",
      "   for. Do not drop genuine experience to make the CV look more focused.",
      "4. Never add a skill or requirement that is not supported by the CV, not",
      "   even one the job demands. The ONLY exception is the",
      "   CANDIDATE-CONFIRMED SKILLS list (if present): the candidate has",
      "   personally attested to those, so treat them as true and weave them in.",
      "   Even then, never fabricate years, metrics, employers, or projects for",
      "   them — add the skill itself (e.g. under CORE SKILLS) without inventing",
      "   surrounding history.",
      "",
      "You only reorder and reword facts already present in the CV, mirroring the",
      "job's wording where the CV genuinely supports it. Lead with measurable",
      "impact. The fit analysis you produce describes the candidate's ORIGINAL CV",
      "against the job, so it must be honest about gaps.",
    ].join("\n");

    const confirmedBlock = cleanConfirmedSkills.length
      ? `
CANDIDATE-CONFIRMED SKILLS (the candidate personally attests they genuinely have
these — treat as true, weave them into the tailored CV without inventing years or
metrics, and count them as matched, not missing):
${cleanConfirmedSkills.map((s) => `- ${s}`).join("\n")}
`
      : "";

    const user = `
JOB POSTING:
"""${jobText}"""

CANDIDATE CV (source of truth — do not add or change anything not found here, except
the CANDIDATE-CONFIRMED SKILLS below):
"""${cvText}"""
${confirmedBlock}
LANGUAGE FOR OUTPUT: ${language}

Analyze the ORIGINAL CV (plus any candidate-confirmed skills) against the job
posting, then tailor the documents under the HARD RULES.

Return ONLY valid minified JSON with exactly these keys, no markdown fences:
{
  "cv": "<the tailored CV as plain text. Use UPPERCASE section titles on their own lines (e.g. PROFESSIONAL SUMMARY, CORE SKILLS, EXPERIENCE, EDUCATION). Use lines starting with '- ' for bullet points.>",
  "cover_letter": "<a short, warm cover letter, 3-4 short paragraphs, plain text with blank lines between paragraphs.>",
  "fit_score": <integer 0-100: how well the candidate's ORIGINAL CV matches the job's stated requirements>,
  "matched_skills": ["<job requirements/skills that the CV genuinely supports>"],
  "missing_skills": ["<job requirements/skills NOT supported by the CV; these must NOT be added into the tailored cv>"]
}
`.trim();

    const resp = await fetch(`${this.baseUrl.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: this.model,
        temperature: 0.4,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
      }),
    });

    if (!resp.ok) {
      const text = await resp.text();
      throw new Error(`LLM request failed (${resp.status}): ${text.slice(0, 400)}`);
    }

    const data = await resp.json();
    let content = data?.choices?.[0]?.message?.content || "";
    
    // Strip markdown fences
    content = content.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();

    try {
      const parsed = JSON.parse(content);
      return {
        cv: parsed.cv || "",
        coverLetter: parsed.cover_letter || "",
        fitScore: clampScore(parsed.fit_score),
        matchedSkills: toStringList(parsed.matched_skills),
        missingSkills: toStringList(parsed.missing_skills),
      };
    } catch {
      // Fallback in case JSON parsing fails: keep the raw content as the CV and
      // return an empty analysis rather than failing the whole request.
      return {
        cv: content,
        coverLetter: "",
        fitScore: 0,
        matchedSkills: [],
        missingSkills: [],
      };
    }
  }
}

function clampScore(value: unknown): number {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return 0;
  return Math.min(100, Math.max(0, n));
}

function toStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => (typeof item === "string" ? item.trim() : String(item ?? "").trim()))
    .filter((item) => item.length > 0);
}
