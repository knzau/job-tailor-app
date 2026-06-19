import { describe, it, expect, vi } from "vitest";
import { TailorApplication } from "./TailorApplication.js";
import { Application } from "../../domain/entities.js";
import {
  IDocumentExtractor,
  ILLMService,
  IApplicationRepository,
} from "../../domain/ports.js";

describe("TailorApplication Use Case", () => {
  it("should extract text from CV, call LLM to tailor application, and save the result", async () => {
    // 1. Arrange Mocks
    const mockDocumentExtractor: IDocumentExtractor = {
      extractText: vi.fn().mockResolvedValue("Parsed CV text content"),
    };

    const mockLlmService: ILLMService = {
      tailorCvAndCoverLetter: vi.fn().mockResolvedValue({
        cv: "Tailored CV content from AI",
        coverLetter: "Cover letter content from AI",
        fitScore: 82,
        matchedSkills: ["TypeScript", "Node.js"],
        missingSkills: ["Kubernetes"],
      }),
    };

    const mockAppRepository: IApplicationRepository = {
      findById: vi.fn(),
      findByUserId: vi.fn(),
      save: vi.fn().mockImplementation((app: Application) => {
        return Promise.resolve(
          new Application(
            "app-uuid-1234",
            app.userId,
            app.jobDescription,
            app.originalCvFileName,
            app.originalCvText,
            app.tailoredCvText,
            app.coverLetterText,
            app.fitScore,
            app.matchedSkills,
            app.missingSkills,
            new Date()
          )
        );
      }),
    };

    const useCase = new TailorApplication(
      mockDocumentExtractor,
      mockLlmService,
      mockAppRepository
    );

    const input = {
      userId: "user-123",
      jobDescription: "Staff Software Engineer Position Requirements...",
      cvBuffer: Buffer.from("dummy pdf buffer"),
      cvFileName: "cv.pdf",
      language: "Spanish",
      confirmedSkills: ["GraphQL"],
    };

    // 2. Act
    const result = await useCase.execute(input);

    // 3. Assert
    expect(mockDocumentExtractor.extractText).toHaveBeenCalledWith(
      input.cvBuffer,
      input.cvFileName
    );
    expect(mockLlmService.tailorCvAndCoverLetter).toHaveBeenCalledWith(
      input.jobDescription,
      "Parsed CV text content",
      "Spanish",
      ["GraphQL"]
    );
    expect(mockAppRepository.save).toHaveBeenCalled();
    expect(result.id).toBe("app-uuid-1234");
    expect(result.tailoredCvText).toBe("Tailored CV content from AI");
    expect(result.coverLetterText).toBe("Cover letter content from AI");
    expect(result.originalCvText).toBe("Parsed CV text content");
    expect(result.fitScore).toBe(82);
    expect(result.matchedSkills).toEqual(["TypeScript", "Node.js"]);
    expect(result.missingSkills).toEqual(["Kubernetes"]);
  });

  it("should throw an error if the CV is empty or fails text extraction", async () => {
    const mockDocumentExtractor: IDocumentExtractor = {
      extractText: vi.fn().mockResolvedValue(""), // Empty CV text
    };

    const mockLlmService: ILLMService = {
      tailorCvAndCoverLetter: vi.fn(),
    };

    const mockAppRepository: IApplicationRepository = {
      findById: vi.fn(),
      findByUserId: vi.fn(),
      save: vi.fn(),
    };

    const useCase = new TailorApplication(
      mockDocumentExtractor,
      mockLlmService,
      mockAppRepository
    );

    const input = {
      userId: "user-123",
      jobDescription: "Software Engineer",
      cvBuffer: Buffer.from(""),
      cvFileName: "empty.txt",
    };

    await expect(useCase.execute(input)).rejects.toThrow(
      "Unable to extract text from the provided CV"
    );
  });
});
