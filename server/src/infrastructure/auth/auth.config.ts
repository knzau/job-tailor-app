import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import mongoose from "mongoose";

let authInstance: any = null;

export function initAuth() {
	// Check if mongoose is connected (1 = connected)
	if (!authInstance && mongoose.connection.readyState === 1 && mongoose.connection.db) {
		// Trust the dev origins plus whatever the deployment configures (the
		// production domain). Without the prod origin here, better-auth rejects
		// real requests once the app is behind a domain.
		const trustedOrigins = Array.from(
			new Set(
				[
					"http://localhost:5173",
					"http://localhost:5174",
					process.env.CLIENT_URL,
					process.env.BETTER_AUTH_URL,
				].filter((origin): origin is string => Boolean(origin))
			)
		);

		authInstance = betterAuth({
			secret: process.env.BETTER_AUTH_SECRET,
			database: mongodbAdapter(mongoose.connection.db as any),
			baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
			trustedOrigins,
			emailAndPassword: {
				enabled: true,
				requireEmailVerification: false
			},
			socialProviders: {
				google: {
					clientId: process.env.GOOGLE_CLIENT_ID || "",
					clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
					enabled: !!process.env.GOOGLE_CLIENT_ID && !!process.env.GOOGLE_CLIENT_SECRET
				}
			},
			session: {
				expiresIn: 60 * 60 * 24 * 7, // 7 days
				updateAge: 60 * 60 * 24, // 1 day,
				cookieCache: {
					enabled: true,
					maxAge: 5 * 60 // 5 minutes
				}
			},
			advanced: {
				useCookies: true,
				crossSubDomainCookies: {
					enabled: false
				}
			}
		});
	}
	return authInstance;
}

export const auth = {
	get handler() {
		return initAuth()?.handler;
	}
};
