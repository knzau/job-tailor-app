import { Application } from "../../domain/entities.js";
import {
  IApplicationRepository,
  IDocumentExtractor,
  ILLMService,
} from "../../domain/ports.js";

export interface TailorApplicationInput {
  userId: string;
  jobDescription: string;
  cvBuffer: Buffer;
  cvFileName: string;
  language?: string;
  /** Skills the candidate confirmed they have, to be honestly added to the CV. */
  confirmedSkills?: string[];
}

export class TailorApplication {
  constructor(
    private readonly documentExtractor: IDocumentExtractor,
    private readonly llmService: ILLMService,
    private readonly applicationRepository: IApplicationRepository
  ) {}

  async execute(input: TailorApplicationInput): Promise<Application> {
    const originalCvText = await this.documentExtractor.extractText(
      input.cvBuffer,
      input.cvFileName
    );

    if (!originalCvText.trim()) {
      throw new Error("Unable to extract text from the provided CV. Please check if it's empty or corrupt.");
    }

    const {
      cv: tailoredCvText,
      coverLetter: coverLetterText,
      fitScore,
      matchedSkills,
      missingSkills,
    } = await this.llmService.tailorCvAndCoverLetter(
      input.jobDescription,
      originalCvText,
      input.language,
      input.confirmedSkills
    );

    const application = new Application(
      "", // Will be populated by database
      input.userId,
      input.jobDescription,
      input.cvFileName,
      originalCvText,
      tailoredCvText,
      coverLetterText,
      fitScore,
      matchedSkills,
      missingSkills
    );

    return this.applicationRepository.save(application);
  }
}
