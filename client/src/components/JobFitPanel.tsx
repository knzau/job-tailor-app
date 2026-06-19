import { Card, CardContent, CardHeader } from "./ui/card";

interface JobFitPanelProps {
	fitScore: number;
	matchedSkills: string[];
	missingSkills: string[];
}

// Sidebar analysis of how the candidate's original CV matches the job:
// an honest fit score plus the skills they have vs. the gaps the role asks for.
export function JobFitPanel({ fitScore, matchedSkills, missingSkills }: JobFitPanelProps) {
	const score = Math.min(100, Math.max(0, Math.round(fitScore)));

	return (
		<aside className="lg:sticky lg:top-8">
			<Card className="p-2">
				<CardHeader>
					<span className="mono-label text-action-blue">Job fit</span>
					<div className="mt-3 flex items-baseline gap-1">
						<span className="font-display text-section-display font-medium text-ink">{score}</span>
						<span className="text-feature-heading text-muted-slate">%</span>
					</div>
					<div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-soft-stone">
						<div
							className="h-full rounded-full bg-deep-green transition-all"
							style={{ width: `${score}%` }}
						/>
					</div>
					<p className="mt-3 text-sm text-body-muted">
						How your current CV matches the role&apos;s stated requirements.
					</p>
				</CardHeader>

				<CardContent className="space-y-6">
					{matchedSkills.length > 0 && (
						<div>
							<h3 className="mono-label text-deep-green">Matched skills</h3>
							<div className="mt-3 flex flex-wrap gap-2">
								{matchedSkills.map((skill) => (
									<span
										key={skill}
										className="rounded-pill bg-pale-green px-3 py-1 text-sm text-deep-green"
									>
										{skill}
									</span>
								))}
							</div>
						</div>
					)}

					<div>
						<h3 className="mono-label text-coral">The role also asks for</h3>
						{missingSkills.length > 0 ? (
							<>
								<div className="mt-3 flex flex-wrap gap-2">
									{missingSkills.map((skill) => (
										<span
											key={skill}
											className="rounded-pill border border-coral-soft bg-coral/5 px-3 py-1 text-sm text-ink"
										>
											{skill}
										</span>
									))}
								</div>
								<p className="mt-3 text-xs text-muted-slate">
									Not found in your CV — add only if you genuinely have it.
								</p>
							</>
						) : (
							<p className="mt-3 text-sm text-body-muted">
								Nothing missing — your CV covers the stated requirements.
							</p>
						)}
					</div>
				</CardContent>
			</Card>
		</aside>
	);
}
