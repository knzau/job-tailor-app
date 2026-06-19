import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth.js";
import { TailorApplication } from "../../../application/use-cases/TailorApplication.js";
import { GetUserHistory } from "../../../application/use-cases/GetUserHistory.js";
import { MongooseApplicationRepository } from "../../adapters/MongooseApplicationRepository.js";
import { MammothDocumentExtractor } from "../../adapters/MammothDocumentExtractor.js";
import { GeminiLLMService } from "../../adapters/GeminiLLMService.js";
import { DocxGenerator } from "../../adapters/DocxGenerator.js";
import { z } from "zod";

const downloadSchema = z.object({
  type: z.enum(["cv", "cover_letter"]),
  text: z.string().min(1, "Text content is required to download"),
});

// confirmedSkills arrives via multipart form-data, so it is a JSON-encoded
// string (or absent). Parse defensively into a clean, capped string[].
function parseConfirmedSkills(raw: unknown): string[] {
  if (typeof raw !== "string" || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((s): s is string => typeof s === "string")
      .map((s) => s.trim())
      .filter((s) => s.length > 0)
      .slice(0, 30);
  } catch {
    return [];
  }
}

export class ApplicationController {
  private readonly tailorUseCase: TailorApplication;
  private readonly getHistoryUseCase: GetUserHistory;
  private readonly docxGenerator: DocxGenerator;

  constructor() {
    const appRepository = new MongooseApplicationRepository();
    const documentExtractor = new MammothDocumentExtractor();
    const llmService = new GeminiLLMService();
    
    this.tailorUseCase = new TailorApplication(
      documentExtractor,
      llmService,
      appRepository
    );
    this.getHistoryUseCase = new GetUserHistory(appRepository);
    this.docxGenerator = new DocxGenerator();
  }

  async generate(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized access." });
      }

      const jobDescription = (req.body.job || "").trim();
      const language = (req.body.language || "English").trim();
      const confirmedSkills = parseConfirmedSkills(req.body.confirmedSkills);

      if (!jobDescription) {
        return res.status(400).json({ error: "Please paste the job description or link." });
      }

      if (!req.file) {
        return res.status(400).json({ error: "Please upload your CV file (PDF, DOCX, TXT, or MD)." });
      }

      const app = await this.tailorUseCase.execute({
        userId,
        jobDescription,
        cvBuffer: req.file.buffer,
        cvFileName: req.file.originalname,
        language,
        confirmedSkills,
      });

      return res.status(201).json({
        id: app.id,
        cv: app.tailoredCvText,
        coverLetter: app.coverLetterText,
        fitScore: app.fitScore,
        matchedSkills: app.matchedSkills,
        missingSkills: app.missingSkills,
        originalCvFileName: app.originalCvFileName,
        createdAt: app.createdAt,
      });
    } catch (error: any) {
      console.error("Tailor CV Error:", error);
      return res.status(500).json({ error: error.message || "An unexpected error occurred during tailoring." });
    }
  }

  async history(req: AuthenticatedRequest, res: Response): Promise<Response> {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ error: "Unauthorized access." });
      }

      const history = await this.getHistoryUseCase.execute({ userId });
      
      const responseData = history.map((app) => ({
        id: app.id,
        jobDescription: app.jobDescription,
        originalCvFileName: app.originalCvFileName,
        tailoredCvText: app.tailoredCvText,
        coverLetterText: app.coverLetterText,
        fitScore: app.fitScore,
        matchedSkills: app.matchedSkills,
        missingSkills: app.missingSkills,
        createdAt: app.createdAt,
      }));

      return res.json(responseData);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }

  async download(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const { type, text } = downloadSchema.parse(req.body);
      const title = type === "cover_letter" ? "Cover Letter" : "Tailored CV";
      const filename = type === "cover_letter" ? "Cover-Letter.docx" : "Tailored-CV.docx";

      const buffer = type === "cover_letter" 
        ? await this.docxGenerator.generateCoverLetter(title, text)
        : await this.docxGenerator.generateCv(title, text);

      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.send(buffer);
    } catch (error: any) {
      console.error("Download Error:", error);
      res.status(500).json({ error: "Could not generate standard DOCX document." });
    }
  }
}
