import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import express, { Request as ExpressRequest, Response, NextFunction } from "express";
import cors from "cors";
import { connectDatabase } from "./infrastructure/database/connection.js";
import { setupRoutes } from "./infrastructure/http/routes.js";
import { initAuth } from "./infrastructure/auth/auth.config.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "../../.env") });
const PORT = Number(process.env.PORT || 3000);
const MONGODB_URI = process.env.DATABASE_URL || "mongodb://localhost:27017/job-tailor";
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:5173";

async function startServer() {
	const app = express();

	// Middleware
	app.use(express.json({ limit: "1mb" }));
	app.use(
		cors({
			origin: [CLIENT_URL, "http://localhost:3000"],
			credentials: true
		})
	);

	// Setup Better Auth - only for auth routes
	app.use("/api/auth", async (req: ExpressRequest, res: Response, next: NextFunction) => {
		const auth = initAuth();
		if (!auth) {
			return res.status(500).json({ error: "Auth not initialized" });
		}

		// Create a standard Request object from Express request
		const protocol = req.protocol;
		const host = req.get("host");
		const url = new URL(req.originalUrl || req.url, `${protocol}://${host}`);

		const headers = new Headers();
		Object.entries(req.headers).forEach(([key, value]) => {
			if (Array.isArray(value)) {
				value.forEach((v) => headers.append(key, v));
			} else if (value) {
				headers.set(key, value);
			}
		});

		// Only add body for non-GET/HEAD requests
		const body = req.method !== "GET" && req.method !== "HEAD" && req.body ? JSON.stringify(req.body) : undefined;

		// @ts-ignore - Create standard Request
		const request = new Request(url.toString(), {
			method: req.method,
			headers,
			body
		});

		// Call better-auth handler
		const response = await auth.handler(request);

		// Convert Response to Express response
		if (response) {
			const status = response.status;

			// Copy all headers EXCEPT set-cookie, which must be handled per-cookie.
			// Headers.forEach() collapses multiple Set-Cookie headers into one
			// comma-joined string, which corrupts cookies (e.g. the session_token
			// cookie gets dropped, leaving only session_data on the client).
			response.headers.forEach((value: string, key: string) => {
				if (key.toLowerCase() === "set-cookie") return;
				res.setHeader(key, value);
			});

			// Emit each Set-Cookie header individually so the browser stores
			// both better-auth.session_token and better-auth.session_data.
			const setCookies = response.headers.getSetCookie?.() ?? [];
			for (const cookie of setCookies) {
				res.append("Set-Cookie", cookie);
			}

			console.log(`[Better Auth] ${req.method} ${req.originalUrl} -> ${status}, Set-Cookie:`, setCookies.length ? setCookies : "none");

			const data = await response.json();
			res.status(status).json(data);
		} else {
			next();
		}
	});

	// Setup API Routes
	app.use("/api", setupRoutes());

	// Serve Static Frontend Assets in Production
	if (process.env.NODE_ENV === "production") {
		const clientBuildPath = path.join(__dirname, "../../client/dist");
		app.use(express.static(clientBuildPath));

		// Fallback to React SPA router index.html for other paths
		app.get("*", (req: ExpressRequest, res: Response) => {
			res.sendFile(path.join(clientBuildPath, "index.html"));
		});
	}

	// Global Error Handler
	app.use((err: any, req: ExpressRequest, res: Response, next: NextFunction) => {
		console.error("Unhandled Error:", err);
		res.status(500).json({ error: "Internal Server Error." });
	});

	// Connect Database & Listen
	try {
		await connectDatabase(MONGODB_URI);
		app.listen(PORT, () => {
			console.log(`Server running at http://localhost:${PORT}`);
		});
	} catch (error) {
		console.error("Failed to start server due to database connection issue:", error);
		process.exit(1);
	}
}

startServer();
