import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { AuthController } from "./controllers/auth.controller.js";
import { ApplicationController } from "./controllers/application.controller.js";
import { authMiddleware } from "./middleware/auth.js";

const upload = multer({
	storage: multer.memoryStorage(),
	limits: { fileSize: 5 * 1024 * 1024 } // 5 MB
});

const generateLimiter = rateLimit({
	windowMs: Number(process.env.RATE_WINDOW_MINUTES || 15) * 60 * 1000,
	max: Number(process.env.RATE_MAX_REQUESTS || 10),
	standardHeaders: true,
	legacyHeaders: false,
	message: { error: "Too many tailoring requests. Please wait a few minutes and try again." }
});

export function setupRoutes(): Router {
	const router = Router();
	const authController = new AuthController();
	const applicationController = new ApplicationController();

	// Public Health Check
	router.get("/health", (req, res) => {
		res.json({ ok: true, model: process.env.LLM_MODEL });
	});

	// Auth Routes
	router.post("/auth/register", (req, res) => authController.register(req, res));
	router.post("/auth/login", (req, res) => authController.login(req, res));
	router.post("/auth/google", (req, res) => authController.googleLogin(req, res));

	// Application Routes (Authenticated)
	router.post(
		"/generate",
		async (req, res, next) => {
			await authMiddleware(req as any, res, next);
		},
		generateLimiter,
		upload.single("cv"),
		(req, res) => applicationController.generate(req as any, res)
	);
	router.get(
		"/history",
		async (req, res, next) => {
			await authMiddleware(req as any, res, next);
		},
		(req, res) => applicationController.history(req as any, res)
	);
	router.post(
		"/download",
		async (req, res, next) => {
			await authMiddleware(req as any, res, next);
		},
		(req, res) => applicationController.download(req as any, res)
	);

	return router;
}
