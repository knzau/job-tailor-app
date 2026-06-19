import { IGoogleAuthService, IGoogleUserPayload } from "../../domain/ports.js";
import { OAuth2Client } from "google-auth-library";

export class GoogleAuthService implements IGoogleAuthService {
  private client: OAuth2Client;
  private clientId: string;

  constructor() {
    this.clientId = process.env.GOOGLE_CLIENT_ID || "";
    this.client = new OAuth2Client(this.clientId);
    if (!this.clientId) {
      console.warn("Warning: GOOGLE_CLIENT_ID is not configured in the environment variables.");
    }
  }

  async verifyToken(token: string): Promise<IGoogleUserPayload> {
    if (!this.clientId) {
      throw new Error("Google Authentication is not configured on the server. Please check GOOGLE_CLIENT_ID in your environment.");
    }

    try {
      const ticket = await this.client.verifyIdToken({
        idToken: token,
        audience: this.clientId,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new Error("Invalid token payload returned from Google.");
      }

      if (!payload.sub || !payload.email) {
        throw new Error("Token payload is missing Google ID (sub) or email.");
      }

      return {
        googleId: payload.sub,
        email: payload.email,
        name: payload.name,
        picture: payload.picture,
      };
    } catch (error: any) {
      throw new Error(`Google token verification failed: ${error.message}`);
    }
  }
}
