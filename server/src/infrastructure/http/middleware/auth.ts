import { Request as ExpressRequest, Response, NextFunction } from "express";
import { initAuth } from "../../auth/auth.config.js";

export interface AuthenticatedRequest extends ExpressRequest {
	user?: {
		id: string;
		email: string;
	};
}

export async function authMiddleware(
	req: AuthenticatedRequest,
	res: Response,
	next: NextFunction
): Promise<Response | void> {
	const auth = initAuth();
	if (!auth) {
		return res.status(500).json({ error: "Auth not initialized" });
	}

	try {
		console.log("Auth middleware - Cookie header:", req.headers.cookie);

		const headers = new Headers();
		Object.entries(req.headers).forEach(([key, value]) => {
			if (Array.isArray(value)) {
				value.forEach((v) => headers.append(key, v));
			} else if (value) {
				headers.set(key, value);
			}
		});

		const session = await auth.api.getSession({
			headers,
			query: { disableCookieCache: true }
		});

		console.log("Auth middleware - Session:", session);

		if (!session || !session.user) {
			return res.status(401).json({ error: "Access denied. No valid session." });
		}

		req.user = {
			id: session.user.id,
			email: session.user.email
		};
		next();
	} catch (error) {
		console.error("Auth middleware error:", error);
		return res.status(401).json({ error: "Invalid or expired session." });
	}
}

export function generateToken(payload: { id: string; email: string }): string {
	// This is no longer needed with better-auth, but kept for backward compatibility
	return "";
}
