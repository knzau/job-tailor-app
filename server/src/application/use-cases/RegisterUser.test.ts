import { describe, it, expect, vi, beforeEach } from "vitest";
import { RegisterUser } from "./RegisterUser.js";
import { User } from "../../domain/entities.js";
import { IUserRepository } from "../../domain/ports.js";
import bcrypt from "bcrypt";

describe("RegisterUser Use Case", () => {
  let mockUserRepository: IUserRepository;

  beforeEach(() => {
    mockUserRepository = {
      findById: vi.fn(),
      findByEmail: vi.fn(),
      findByGoogleId: vi.fn(),
      save: vi.fn().mockImplementation((user: User) => {
        return Promise.resolve(
          new User("new-id-999", user.email, user.passwordHash, user.googleId, user.name, user.picture)
        );
      }),
    };
  });

  it("should successfully register a new user and hash their password", async () => {
    vi.mocked(mockUserRepository.findByEmail).mockResolvedValue(null);

    const useCase = new RegisterUser(mockUserRepository);
    const result = await useCase.execute({
      email: "test@example.com",
      password: "securepassword123",
    });

    expect(mockUserRepository.findByEmail).toHaveBeenCalledWith("test@example.com");
    expect(mockUserRepository.save).toHaveBeenCalled();
    expect(result.id).toBe("new-id-999");
    expect(result.email).toBe("test@example.com");
    
    // Verify password was hashed
    expect(result.passwordHash).not.toBe("securepassword123");
    const isMatch = await bcrypt.compare("securepassword123", result.passwordHash || "");
    expect(isMatch).toBe(true);
  });

  it("should throw an error if the email is already in use", async () => {
    vi.mocked(mockUserRepository.findByEmail).mockResolvedValue(
      new User("existing-id", "test@example.com", "somehash")
    );

    const useCase = new RegisterUser(mockUserRepository);

    await expect(
      useCase.execute({
        email: "test@example.com",
        password: "securepassword123",
      })
    ).rejects.toThrow("A user with this email address already exists.");
  });

  it("should throw an error if password is too short", async () => {
    vi.mocked(mockUserRepository.findByEmail).mockResolvedValue(null);

    const useCase = new RegisterUser(mockUserRepository);

    await expect(
      useCase.execute({
        email: "test@example.com",
        password: "123",
      })
    ).rejects.toThrow("Password must be at least 6 characters long.");
  });
});
