import { User } from "../../domain/entities.js";
import { IUserRepository, IGoogleAuthService } from "../../domain/ports.js";

export interface AuthenticateGoogleUserInput {
  token: string;
}

export class AuthenticateGoogleUser {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly googleAuthService: IGoogleAuthService
  ) {}

  async execute(input: AuthenticateGoogleUserInput): Promise<User> {
    const payload = await this.googleAuthService.verifyToken(input.token);

    // 1. Try to find by Google ID
    let user = await this.userRepository.findByGoogleId(payload.googleId);
    if (user) {
      return user;
    }

    // 2. Try to find by Email to link accounts
    user = await this.userRepository.findByEmail(payload.email.toLowerCase().trim());
    if (user) {
      // Link Google Account info
      const updatedUser = new User(
        user.id,
        user.email,
        user.passwordHash,
        payload.googleId,
        payload.name || user.name,
        payload.picture || user.picture
      );
      return this.userRepository.save(updatedUser);
    }

    // 3. Register a new user
    const newUser = new User(
      "",
      payload.email.toLowerCase().trim(),
      undefined, // No local password hash
      payload.googleId,
      payload.name,
      payload.picture
    );

    return this.userRepository.save(newUser);
  }
}
