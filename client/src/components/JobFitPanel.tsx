import { useEffect, useState } from "react";
import { Loader2, RefreshCw, Check } from "lucide-react";
import { Card, CardContent, CardHeader } from "./ui/card";
import { Button } from "./ui/button";

interface JobFitPanelProps {
	fitScore: number;
	matchedSkills: string[];
	missingSkills: string[];
	isRegenerating: boolean;
	onRegenerate: (confirmedSkills: string[]) => void;
}

// Sidebar analysis of how the candidate's original CV matches the job: an honest
// fit score, the skills they have, and the gaps the role asks for. Missing skills
// are selectable — picking one is the candidate attesting they genuinely have it,
// so we can regenerate the CV with those skills added honestly.
export function JobFitPanel({
	fitScore,
	matchedSkills,
	missingSkills,
	isRegenerating,
	onRegenerate,
}: JobFitPanelProps) {
	const score = Math.min(100, Math.max(0, Math.round(fitScore)));
	const [selected, setSelected] = useState<string[]>([]);

	// Reset the selection whenever a new analysis arrives (e.g. after regenerating).
	useEffect(() => {
		setSelected([]);
	}, [missingSkills]);

	const toggle = (skill: string) => {
		setSelected((prev) =>
			prev.includes(skill) ? prev.filter((s) => s !== skill) : [...prev, skill]
		);
	};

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
								<p className="mt-2 text-xs text-muted-slate">
									Select the ones you genuinely have, then regenerate to add them.
								</p>
								<div className="mt-3 flex flex-wrap gap-2">
									{missingSkills.map((skill) => {
										const isSelected = selected.includes(skill);
										return (
											<button
												key={skill}
												type="button"
												onClick={() => toggle(skill)}
												aria-pressed={isSelected}
												disabled={isRegenerating}
												className={
													"inline-flex items-center gap-1 rounded-pill border px-3 py-1 text-sm transition-colors disabled:opacity-50 " +
													(isSelected
														? "border-deep-green bg-deep-green text-white"
														: "border-coral-soft bg-coral/5 text-ink hover:bg-coral/10")
												}
											>
												{isSelected && <Check className="h-3.5 w-3.5" />}
												{skill}
											</button>
										);
									})}
								</div>

								{selected.length > 0 && (
									<Button
										size="sm"
										className="mt-4 w-full"
										disabled={isRegenerating}
										onClick={() => onRegenerate(selected)}
									>
										{isRegenerating ? (
											<>
												<Loader2 className="mr-2 h-4 w-4 animate-spin" />
												Regenerating...
											</>
										) : (
											<>
												<RefreshCw className="mr-2 h-4 w-4" />
												Regenerate with {selected.length} skill
												{selected.length > 1 ? "s" : ""}
											</>
										)}
									</Button>
								)}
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
