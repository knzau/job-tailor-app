import { Request, Response } from "express";
import { z } from "zod";
import { RegisterUser } from "../../../application/use-cases/RegisterUser.js";
import { AuthenticateUser } from "../../../application/use-cases/AuthenticateUser.js";
import { AuthenticateGoogleUser } from "../../../application/use-cases/AuthenticateGoogleUser.js";
import { MongooseUserRepository } from "../../adapters/MongooseUserRepository.js";
import { GoogleAuthService } from "../../adapters/GoogleAuthService.js";
import { generateToken } from "../middleware/auth.js";

const registerSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

const googleLoginSchema = z.object({
  token: z.string().min(1, "Google token is required"),
});

export class AuthController {
  private readonly registerUseCase: RegisterUser;
  private readonly authenticateUseCase: AuthenticateUser;
  private readonly authenticateGoogleUseCase: AuthenticateGoogleUser;

  constructor() {
    const userRepository = new MongooseUserRepository();
    const googleAuthService = new GoogleAuthService();

    this.registerUseCase = new RegisterUser(userRepository);
    this.authenticateUseCase = new AuthenticateUser(userRepository);
    this.authenticateGoogleUseCase = new AuthenticateGoogleUser(userRepository, googleAuthService);
  }

  async register(req: Request, res: Response): Promise<Response> {
    try {
      const { email, password } = registerSchema.parse(req.body);
      const user = await this.registerUseCase.execute({ email, password });
      
      const token = generateToken({ id: user.id, email: user.email });
      return res.status(201).json({
        token,
        user: {
          id: user.id,
          email: user.email,
        },
      });
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  async login(req: Request, res: Response): Promise<Response> {
    try {
      const { email, password } = loginSchema.parse(req.body);
      const user = await this.authenticateUseCase.execute({ email, password });
      
      const token = generateToken({ id: user.id, email: user.email });
      return res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          picture: user.picture,
        },
      });
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }

  async googleLogin(req: Request, res: Response): Promise<Response> {
    try {
      const { token: googleToken } = googleLoginSchema.parse(req.body);
      const user = await this.authenticateGoogleUseCase.execute({ token: googleToken });
      
      const token = generateToken({ id: user.id, email: user.email });
      return res.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          picture: user.picture,
        },
      });
    } catch (error: any) {
      return res.status(400).json({ error: error.message });
    }
  }
}
