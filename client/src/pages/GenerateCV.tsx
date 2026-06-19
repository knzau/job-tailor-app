import { useState } from "react";
import { useStore } from "../store/useStore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Textarea } from "../components/ui/textarea";
import { Label } from "../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { FileText, Download, Loader2, LogOut } from "lucide-react";
import { authClient } from "../lib/auth";
import { JobFitPanel } from "../components/JobFitPanel";

export default function GenerateCV() {
	const { formData, result, isLoading, error, setFormData, setResult, setLoading, setError } = useStore();
	const [fileError, setFileError] = useState<string>("");

	const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			if (file.size > 5 * 1024 * 1024) {
				setFileError("File size must be less than 5MB");
				setFormData({ cv: null });
				return;
			}
			const validTypes = [
				"application/pdf",
				"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
				"text/plain",
				"text/markdown"
			];
			if (!validTypes.includes(file.type) && !file.name.endsWith(".md")) {
				setFileError("Only PDF, DOCX, TXT, or MD files are allowed");
				setFormData({ cv: null });
				return;
			}
			setFileError("");
			setFormData({ cv: file });
		}
	};

	const runGenerate = async (confirmedSkills: string[] = []) => {
		if (!formData.job || !formData.cv) {
			setError("Please provide both job description and CV");
			return;
		}

		setLoading(true);
		setError("");

		try {
			const fd = new FormData();
			fd.append("job", formData.job);
			fd.append("cv", formData.cv);
			fd.append("language", formData.language);
			if (confirmedSkills.length > 0) {
				fd.append("confirmedSkills", JSON.stringify(confirmedSkills));
			}

			const res = await fetch("/api/generate", {
				method: "POST",
				credentials: "include",
				body: fd
			});

			const data = await res.json();
			if (!res.ok) throw new Error(data.error || "Request failed");

			setResult(data);
		} catch (err) {
			setError(err instanceof Error ? err.message : "An error occurred");
		} finally {
			setLoading(false);
		}
	};

	const handleSubmit = (e: React.FormEvent) => {
		e.preventDefault();
		runGenerate();
	};

	const handleDownload = async (type: "cv" | "cover_letter") => {
		if (!result) return;

		const text = type === "cover_letter" ? result.coverLetter : result.cv;
		if (!text) return;

		try {
			const res = await fetch("/api/download", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				credentials: "include",
				body: JSON.stringify({ type, text })
			});

			if (!res.ok) {
				alert("Download failed");
				return;
			}

			const blob = await res.blob();
			const url = URL.createObjectURL(blob);
			const a = document.createElement("a");
			a.href = url;
			a.download = type === "cover_letter" ? "Cover-Letter.docx" : "Tailored-CV.docx";
			a.click();
			URL.revokeObjectURL(url);
		} catch (err) {
			alert("Download failed");
		}
	};

	const handleSignOut = async () => {
		await authClient.signOut();
		window.location.href = "/signin";
	};

	return (
		<div className="min-h-screen bg-canvas">
			<header className="bg-deep-green text-white">
				<div className="container mx-auto max-w-editorial px-6 py-section">
					<div className="flex items-start justify-between gap-6">
						<div className="max-w-2xl">
							<span className="mono-label text-coral-soft">AI-assisted applications</span>
							<h1 className="mt-4 font-display text-section-display font-medium">
								CV &amp; Cover Letter Tailor
							</h1>
							<p className="mt-5 text-body-large text-white/80">
								Paste a job, upload your CV, and get a tailored CV and cover letter as Word files.
							</p>
						</div>
						<Button
							variant="outline"
							size="sm"
							onClick={handleSignOut}
							className="shrink-0 border-white/30 text-white hover:bg-white/10"
						>
							<LogOut className="mr-2 h-4 w-4" />
							Sign out
						</Button>
					</div>
				</div>
			</header>

			<main className="container mx-auto max-w-editorial px-6 py-16">
				<Card className="p-2">
					<CardHeader>
						<span className="mono-label text-action-blue">Step 1</span>
						<CardTitle className="mt-2">Generate tailored documents</CardTitle>
						<CardDescription className="text-base text-body-muted">
							Fill in the job details and upload your CV to get started.
						</CardDescription>
					</CardHeader>
					<CardContent>
						<form onSubmit={handleSubmit} className="space-y-6">
							<div className="space-y-2">
								<Label htmlFor="job">Job Description</Label>
								<Textarea
									id="job"
									placeholder="Paste the job link OR the full job description here..."
									value={formData.job}
									onChange={(e) => setFormData({ job: e.target.value })}
									className="min-h-[130px]"
								/>
							</div>

							<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
								<div className="space-y-2">
									<Label htmlFor="cv">Your CV</Label>
									<input
										id="cv"
										type="file"
										accept=".pdf,.docx,.txt,.md"
										onChange={handleFileChange}
										className="flex h-11 w-full rounded-sm border border-hairline bg-canvas px-4 py-2 text-base text-ink file:mr-4 file:rounded-pill file:border-0 file:bg-primary file:px-4 file:py-1.5 file:text-sm file:font-medium file:text-white hover:file:bg-primary/85 focus-visible:outline-none focus-visible:border-form-focus focus-visible:ring-1 focus-visible:ring-form-focus"
									/>
									{fileError && <p className="text-sm text-destructive">{fileError}</p>}
									<p className="text-sm text-muted-slate">PDF, DOCX, TXT or MD (max 5 MB)</p>
								</div>

								<div className="space-y-2">
									<Label htmlFor="language">Language</Label>
									<Select
										value={formData.language}
										onValueChange={(value) => setFormData({ language: value })}
									>
										<SelectTrigger>
											<SelectValue />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="English">English</SelectItem>
											<SelectItem value="Portuguese">Portuguese</SelectItem>
											<SelectItem value="Spanish">Spanish</SelectItem>
											<SelectItem value="French">French</SelectItem>
										</SelectContent>
									</Select>
								</div>
							</div>

							<Button type="submit" disabled={isLoading} className="w-full">
								{isLoading ? (
									<>
										<Loader2 className="mr-2 h-4 w-4 animate-spin" />
										Generating...
									</>
								) : (
									"Generate Documents"
								)}
							</Button>

							{error && (
								<div className="p-3 rounded-sm bg-destructive/10 text-destructive text-sm">{error}</div>
							)}
						</form>
					</CardContent>
				</Card>

				{result && (
					<div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
						<div className="space-y-6">
							<Card>
								<CardHeader>
									<div className="flex items-center justify-between">
										<div className="flex items-center gap-2">
											<FileText className="h-5 w-5 text-deep-green" />
											<CardTitle className="text-feature-heading">Tailored CV</CardTitle>
										</div>
										<Button variant="outline" size="sm" onClick={() => handleDownload("cv")}>
											<Download className="mr-2 h-4 w-4" />
											Download .docx
										</Button>
									</div>
								</CardHeader>
								<CardContent>
									<pre className="whitespace-pre-wrap font-sans text-sm text-ink bg-soft-stone p-5 rounded-sm overflow-auto max-h-96">
										{result.cv || "(empty)"}
									</pre>
								</CardContent>
							</Card>

							<Card>
								<CardHeader>
									<div className="flex items-center justify-between">
										<div className="flex items-center gap-2">
											<FileText className="h-5 w-5 text-deep-green" />
											<CardTitle className="text-feature-heading">Cover Letter</CardTitle>
										</div>
										<Button variant="outline" size="sm" onClick={() => handleDownload("cover_letter")}>
											<Download className="mr-2 h-4 w-4" />
											Download .docx
										</Button>
									</div>
								</CardHeader>
								<CardContent>
									<pre className="whitespace-pre-wrap font-sans text-sm text-ink bg-soft-stone p-5 rounded-sm overflow-auto max-h-96">
										{result.coverLetter || "(empty)"}
									</pre>
								</CardContent>
							</Card>
						</div>

						<JobFitPanel
							fitScore={result.fitScore}
							matchedSkills={result.matchedSkills}
							missingSkills={result.missingSkills}
							isRegenerating={isLoading}
							onRegenerate={runGenerate}
						/>
					</div>
				)}

				<footer className="mt-section border-t border-hairline pt-8 text-center text-sm text-muted-slate">
					Always review the output before sending. The tool reorders facts from your CV — it should never
					invent any.
				</footer>
			</main>
		</div>
	);
}
