import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { authClient } from "../lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { Loader2 } from "lucide-react";

export default function SignIn() {
	const navigate = useNavigate();
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [name, setName] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");

	const handleEmailSignIn = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		try {
			const result = await authClient.signIn.email({
				email,
				password
			});
			console.log("Sign in result:", result);
			// Store the token in localStorage
			if (result.data?.token) {
				localStorage.setItem("auth_token", result.data.token);
			}
			// Wait a moment for session to be established
			await new Promise((resolve) => setTimeout(resolve, 100));
			navigate("/");
		} catch (err) {
			console.error("Sign in error:", err);
			setError(err instanceof Error ? err.message : "Sign in failed");
		} finally {
			setIsLoading(false);
		}
	};

	const handleGoogleSignIn = async () => {
		setIsLoading(true);
		setError("");

		try {
			await authClient.signIn.social({
				provider: "google",
				callbackURL: "/"
			});
		} catch (err) {
			setError(err instanceof Error ? err.message : "Google sign in failed");
			setIsLoading(false);
		}
	};

	const handleSignUp = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		try {
			const result = await authClient.signUp.email({
				email,
				password,
				name: name || email.split("@")[0]
			});
			console.log("Sign up result:", result);
			// Store the token in localStorage
			if (result.data?.token) {
				localStorage.setItem("auth_token", result.data.token);
			}
			// Wait a moment for session to be established
			await new Promise((resolve) => setTimeout(resolve, 100));
			navigate("/");
		} catch (err) {
			console.error("Sign up error:", err);
			setError(err instanceof Error ? err.message : "Sign up failed");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="min-h-screen bg-canvas flex items-center justify-center p-6">
			<Card className="w-full max-w-md p-2">
				<CardHeader className="space-y-3">
					<span className="mono-label text-coral">CV &amp; Cover Letter Tailor</span>
					<CardTitle className="text-section-heading">Sign in</CardTitle>
					<CardDescription className="text-base text-body-muted">
						Access the tailor to generate a CV and cover letter matched to any role.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleEmailSignIn} className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="email">Email</Label>
							<input
								id="email"
								type="email"
								value={email}
								onChange={(e) => setEmail(e.target.value)}
								className="flex h-11 w-full rounded-sm border border-hairline bg-canvas px-4 py-2 text-base text-ink placeholder:text-muted-slate focus-visible:outline-none focus-visible:border-form-focus focus-visible:ring-1 focus-visible:ring-form-focus"
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="name">Name (optional for sign up)</Label>
							<input
								id="name"
								type="text"
								value={name}
								onChange={(e) => setName(e.target.value)}
								className="flex h-11 w-full rounded-sm border border-hairline bg-canvas px-4 py-2 text-base text-ink placeholder:text-muted-slate focus-visible:outline-none focus-visible:border-form-focus focus-visible:ring-1 focus-visible:ring-form-focus"
								placeholder="Your name"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="password">Password</Label>
							<input
								id="password"
								type="password"
								value={password}
								onChange={(e) => setPassword(e.target.value)}
								className="flex h-11 w-full rounded-sm border border-hairline bg-canvas px-4 py-2 text-base text-ink placeholder:text-muted-slate focus-visible:outline-none focus-visible:border-form-focus focus-visible:ring-1 focus-visible:ring-form-focus"
								required
							/>
						</div>

						{error && (
							<div className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">{error}</div>
						)}

						<div className="flex gap-2">
							<Button type="submit" disabled={isLoading} className="flex-1">
								{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
								Sign In
							</Button>
							<Button
								type="button"
								variant="outline"
								onClick={handleSignUp}
								disabled={isLoading}
								className="flex-1"
							>
								{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
								Sign Up
							</Button>
						</div>

						<div className="relative">
							<div className="absolute inset-0 flex items-center">
								<span className="w-full border-t" />
							</div>
							<div className="relative flex justify-center">
								<span className="mono-label bg-canvas px-3 text-muted-slate">Or continue with</span>
							</div>
						</div>

						<Button
							type="button"
							variant="outline"
							onClick={handleGoogleSignIn}
							disabled={isLoading}
							className="w-full"
						>
							{isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
							Google
						</Button>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
