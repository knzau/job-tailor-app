import { User } from "../../domain/entities.js";
import { IUserRepository } from "../../domain/ports.js";
import bcrypt from "bcrypt";

export interface AuthenticateUserInput {
  email: string;
  password?: string;
}

export class AuthenticateUser {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(input: AuthenticateUserInput): Promise<User> {
    const emailNormalized = input.email.toLowerCase().trim();
    const user = await this.userRepository.findByEmail(emailNormalized);

    if (!user) {
      throw new Error("Invalid email or password.");
    }

    if (!input.password) {
      throw new Error("Password is required.");
    }

    if (!user.passwordHash) {
      throw new Error("This account is configured for Google Sign-In. Please sign in with Google.");
    }

    const isMatch = await bcrypt.compare(input.password, user.passwordHash);
    if (!isMatch) {
      throw new Error("Invalid email or password.");
    }

    return user;
  }
}
