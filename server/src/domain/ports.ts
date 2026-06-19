import { User, Application } from "./entities.js";

export interface IUserRepository {
  findById(id: string): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findByGoogleId(googleId: string): Promise<User | null>;
  save(user: Omit<User, "id"> & { id?: string }): Promise<User>;
}

export interface IApplicationRepository {
  findById(id: string): Promise<Application | null>;
  findByUserId(userId: string): Promise<Application[]>;
  save(application: Omit<Application, "id"> & { id?: string }): Promise<Application>;
}

export interface TailorResult {
  cv: string;
  coverLetter: string;
  /** 0-100: how well the original CV matches the job's stated requirements. */
  fitScore: number;
  /** Job requirements/skills the CV genuinely supports. */
  matchedSkills: string[];
  /** Job requirements/skills NOT supported by the CV. */
  missingSkills: string[];
}

export interface ILLMService {
  tailorCvAndCoverLetter(
    jobText: string,
    cvText: string,
    language?: string,
    /**
     * Skills the candidate has explicitly confirmed they genuinely have (e.g. by
     * selecting them from the missing-skills list). Treated as user-attested
     * facts and woven into the CV, not fabricated.
     */
    confirmedSkills?: string[]
  ): Promise<TailorResult>;
}

export interface IDocumentExtractor {
  extractText(buffer: Buffer, originalName: string): Promise<string>;
}

export interface IDocumentGenerator {
  generateCv(title: string, text: string): Promise<Buffer>;
  generateCoverLetter(title: string, text: string): Promise<Buffer>;
}

export interface IGoogleUserPayload {
  googleId: string;
  email: string;
  name?: string;
  picture?: string;
}

export interface IGoogleAuthService {
  verifyToken(token: string): Promise<IGoogleUserPayload>;
}
