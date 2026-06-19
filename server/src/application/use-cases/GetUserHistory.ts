import { Application } from "../../domain/entities.js";
import { IApplicationRepository } from "../../domain/ports.js";

export interface GetUserHistoryInput {
  userId: string;
}

export class GetUserHistory {
  constructor(private readonly applicationRepository: IApplicationRepository) {}

  async execute(input: GetUserHistoryInput): Promise<Application[]> {
    if (!input.userId) {
      throw new Error("User ID is required.");
    }
    return this.applicationRepository.findByUserId(input.userId);
  }
}
