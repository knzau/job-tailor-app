import { User } from "../../domain/entities.js";
import { IUserRepository } from "../../domain/ports.js";
import bcrypt from "bcrypt";

export interface RegisterUserInput {
  email: string;
  password?: string;
}

export class RegisterUser {
  constructor(private readonly userRepository: IUserRepository) {}

  async execute(input: RegisterUserInput): Promise<User> {
    const emailNormalized = input.email.toLowerCase().trim();
    const existing = await this.userRepository.findByEmail(emailNormalized);
    if (existing) {
      throw new Error("A user with this email address already exists.");
    }

    let passwordHash: string | undefined;
    if (input.password) {
      if (input.password.length < 6) {
        throw new Error("Password must be at least 6 characters long.");
      }
      const salt = await bcrypt.genSalt(10);
      passwordHash = await bcrypt.hash(input.password, salt);
    }

    const user = new User("", emailNormalized, passwordHash);
    return this.userRepository.save(user);
  }
}
