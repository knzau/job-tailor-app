export class User {
  constructor(
    public readonly id: string,
    public readonly email: string,
    public readonly passwordHash?: string,
    public readonly googleId?: string,
    public readonly name?: string,
    public readonly picture?: string,
    public readonly createdAt?: Date,
    public readonly updatedAt?: Date
  ) {}
}

export class Application {
  constructor(
    public readonly id: string,
    public readonly userId: string,
    public readonly jobDescription: string,
    public readonly originalCvFileName: string,
    public readonly originalCvText: string,
    public readonly tailoredCvText: string,
    public readonly coverLetterText: string,
    public readonly fitScore: number = 0,
    public readonly matchedSkills: string[] = [],
    public readonly missingSkills: string[] = [],
    public readonly createdAt?: Date
  ) {}
}
