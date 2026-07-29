"use client";

import { useState } from "react";

export interface AnalysisRecord {
  id: string;
  resumeFileName: string;
  jobTitle: string | null;
  matchScore: number;
  fullResultJson: {
    matchScore: number;
    missingKeywords: string[];
    weakBulletPoints: { original: string; suggestion: string }[];
    atsFriendly: boolean;
    atsIssues: string[];
  };
  createdAt: string;
}

interface Props {
  userName: string;
  analyses: AnalysisRecord[];
}

export default function HistoryPageClient({ userName, analyses }: Props) {
  const [selectedId, setSelectedId] = useState<string | null>(
    analyses.length > 0 ? analyses[0].id : null
  );

  const selectedAnalysis = analyses.find((a) => a.id === selectedId);

  const getScoreBadgeStyles = (score: number) => {
    if (score >= 70) {
      return {
        bg: "bg-emerald-50 dark:bg-emerald-950/30",
        border: "border-emerald-500",
        text: "text-emerald-700 dark:text-emerald-400",
        badgeBg: "bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 border-emerald-200 dark:border-emerald-800",
        label: "Strong Fit",
        ringColor: "#10b981",
      };
    }
    if (score >= 40) {
      return {
        bg: "bg-amber-50 dark:bg-amber-950/30",
        border: "border-amber-500",
        text: "text-amber-700 dark:text-amber-400",
        badgeBg: "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border-amber-200 dark:border-amber-800",
        label: "Moderate Fit",
        ringColor: "#f59e0b",
      };
    }
    return {
      bg: "bg-red-50 dark:bg-red-950/30",
      border: "border-red-500",
      text: "text-red-700 dark:text-red-400",
      badgeBg: "bg-red-100 dark:bg-red-900/50 text-red-800 dark:text-red-200 border-red-200 dark:border-red-800",
      label: "Low Fit",
      ringColor: "#ef4444",
    };
  };

  return (
    <div className="min-h-screen bg-background radial-grid">
      {/* Header */}
      <header className="border-b border-[var(--border)] bg-[var(--card)] glass sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" className="flex items-center gap-2">
            <span className="h-8 w-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
              J
            </span>
            <span className="font-semibold text-xl tracking-tight">
              JobFit<span className="text-brand-500 font-normal">.ai</span>
            </span>
          </a>
          <div className="flex items-center gap-4">
            <a
              href="/dashboard/analyze"
              className="text-sm font-medium text-brand-600 dark:text-brand-400 hover:underline"
            >
              + New Analysis
            </a>
            <a
              href="/dashboard"
              className="text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              ← Dashboard
            </a>
            <a
              href="/api/auth/signout"
              className="text-sm font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-4 py-2 rounded-lg transition-colors"
              id="btn-logout"
            >
              Logout
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8">
        {/* Title */}
        <div className="animate-slide-up flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Analysis History 📜
            </h1>
            <p className="text-[var(--muted-foreground)] mt-1">
              Review past resume evaluations and match breakdowns.
            </p>
          </div>
          <a
            href="/dashboard/analyze"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors shadow-sm self-start sm:self-auto"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-4 h-4"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 4.5v15m7.5-7.5h-15"
              />
            </svg>
            Analyze New Resume
          </a>
        </div>

        {analyses.length === 0 ? (
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-12 text-center flex flex-col items-center gap-4 animate-fade-in">
            <div className="h-16 w-16 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-500 text-2xl">
              📂
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--foreground)]">
                No analyses saved yet
              </h3>
              <p className="text-sm text-[var(--muted-foreground)] mt-1 max-w-sm">
                When you run a job fit evaluation, your detailed results will appear here automatically.
              </p>
            </div>
            <a
              href="/dashboard/analyze"
              className="px-6 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm transition-colors shadow-sm"
            >
              Run Your First Analysis
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left list column */}
            <div className="lg:col-span-5 flex flex-col gap-3">
              <h2 className="text-xs font-bold tracking-wider uppercase text-[var(--muted-foreground)] px-1">
                Past Analyses ({analyses.length})
              </h2>

              <div className="flex flex-col gap-3">
                {analyses.map((item) => {
                  const styles = getScoreBadgeStyles(item.matchScore);
                  const isSelected = item.id === selectedId;
                  const dateStr = new Date(item.createdAt).toLocaleDateString(
                    undefined,
                    {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }
                  );

                  return (
                    <div
                      key={item.id}
                      onClick={() => setSelectedId(item.id)}
                      className={[
                        "p-4 rounded-xl border cursor-pointer transition-all duration-200 flex items-center justify-between gap-4",
                        isSelected
                          ? "border-brand-500 bg-brand-50/40 dark:bg-brand-950/20 shadow-sm ring-1 ring-brand-500"
                          : "border-[var(--border)] bg-[var(--card)] hover:border-zinc-300 dark:hover:border-zinc-700",
                      ].join(" ")}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Score badge */}
                        <div
                          className={`h-11 w-11 rounded-xl flex items-center justify-center text-sm font-extrabold flex-shrink-0 border ${styles.border} ${styles.bg} ${styles.text}`}
                        >
                          {item.matchScore}%
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-[var(--foreground)] truncate">
                            {item.jobTitle || item.resumeFileName}
                          </p>
                          <p className="text-xs text-[var(--muted-foreground)] truncate mt-0.5">
                            {item.resumeFileName} &nbsp;·&nbsp; {dateStr}
                          </p>
                        </div>
                      </div>

                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={1.5}
                        stroke="currentColor"
                        className={`w-5 h-5 flex-shrink-0 transition-transform ${
                          isSelected
                            ? "text-brand-600 dark:text-brand-400 translate-x-1"
                            : "text-zinc-400"
                        }`}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m8.25 4.5 7.5 7.5-7.5 7.5"
                        />
                      </svg>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right details column */}
            <div className="lg:col-span-7">
              {selectedAnalysis ? (
                <div className="flex flex-col gap-6 bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 shadow-sm animate-fade-in">
                  <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
                    <div>
                      <span className="text-xs text-[var(--muted-foreground)] font-mono">
                        ID: {selectedAnalysis.id}
                      </span>
                      <h2 className="text-xl font-bold text-[var(--foreground)] mt-0.5">
                        {selectedAnalysis.jobTitle || selectedAnalysis.resumeFileName}
                      </h2>
                      <p className="text-xs text-[var(--muted-foreground)] mt-0.5">
                        Uploaded <span className="font-medium">{selectedAnalysis.resumeFileName}</span> on{" "}
                        {new Date(selectedAnalysis.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  {/* Render detailed result using exact same structure */}
                  {(() => {
                    const res = selectedAnalysis.fullResultJson;
                    const styles = getScoreBadgeStyles(res.matchScore);
                    const circumference = 2 * Math.PI * 40;
                    const strokeDashoffset =
                      circumference - (res.matchScore / 100) * circumference;

                    return (
                      <div className="flex flex-col gap-6">
                        {/* 1. Score banner */}
                        <div
                          className={`rounded-2xl p-6 border ${styles.border} ${styles.bg} flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm`}
                        >
                          <div className="flex items-center gap-6">
                            <div className="relative w-20 h-20 flex items-center justify-center flex-shrink-0">
                              <svg
                                className="w-full h-full transform -rotate-90"
                                viewBox="0 0 100 100"
                              >
                                <circle
                                  cx="50"
                                  cy="50"
                                  r="40"
                                  className="stroke-zinc-200 dark:stroke-zinc-800"
                                  strokeWidth="8"
                                  fill="transparent"
                                />
                                <circle
                                  cx="50"
                                  cy="50"
                                  r="40"
                                  stroke={styles.ringColor}
                                  strokeWidth="8"
                                  strokeDasharray={circumference}
                                  strokeDashoffset={strokeDashoffset}
                                  strokeLinecap="round"
                                  fill="transparent"
                                />
                              </svg>
                              <span
                                className={`absolute text-xl font-extrabold ${styles.text}`}
                              >
                                {res.matchScore}%
                              </span>
                            </div>

                            <div>
                              <div className="flex items-center gap-2">
                                <span
                                  className={`text-xs font-bold px-2.5 py-0.5 rounded-full border ${styles.badgeBg}`}
                                >
                                  {styles.label}
                                </span>
                                <span className="text-xs text-[var(--muted-foreground)] font-medium">
                                  Match Score
                                </span>
                              </div>
                              <h3 className="text-lg font-bold mt-1 text-[var(--foreground)]">
                                {res.matchScore >= 70
                                  ? "Great Alignment with Job Role"
                                  : res.matchScore >= 40
                                  ? "Moderate Alignment — Key Gaps Found"
                                  : "Significant Alignment Gaps"}
                              </h3>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 border-t sm:border-t-0 sm:border-l border-[var(--border)] pt-4 sm:pt-0 sm:pl-6 w-full sm:w-auto justify-between">
                            <span className="text-xs text-[var(--muted-foreground)] font-medium">
                              ATS Readability
                            </span>
                            {res.atsFriendly ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-emerald-100 dark:bg-emerald-900/40 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                                ✓ ATS Friendly
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold bg-red-100 dark:bg-red-900/40 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-800">
                                ⚠️ ATS Warnings
                              </span>
                            )}
                          </div>
                        </div>

                        {/* 2. Missing Keywords */}
                        <div className="flex flex-col gap-3">
                          <h4 className="font-bold text-sm text-[var(--foreground)] flex items-center gap-2">
                            🔑 Missing Keywords
                          </h4>
                          {res.missingKeywords.length > 0 ? (
                            <div className="flex flex-wrap gap-2">
                              {res.missingKeywords.map((kw, i) => (
                                <span
                                  key={i}
                                  className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-semibold bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60"
                                >
                                  + {kw}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[var(--muted-foreground)]">
                              No major missing keywords found.
                            </p>
                          )}
                        </div>

                        {/* 3. Bullet Point Improvements */}
                        <div className="flex flex-col gap-3">
                          <h4 className="font-bold text-sm text-[var(--foreground)] flex items-center gap-2">
                            ✍️ Bullet Point Enhancements
                          </h4>
                          {res.weakBulletPoints.length > 0 ? (
                            <div className="flex flex-col gap-3">
                              {res.weakBulletPoints.map((item, i) => (
                                <div
                                  key={i}
                                  className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3.5 rounded-xl bg-zinc-50 dark:bg-zinc-900/40 border border-[var(--border)]"
                                >
                                  <div className="bg-red-50/50 dark:bg-red-950/20 border border-red-200/60 dark:border-red-900/30 p-3 rounded-lg text-xs">
                                    <span className="font-bold text-red-600 block mb-1 uppercase text-[10px]">
                                      Original
                                    </span>
                                    &ldquo;{item.original}&rdquo;
                                  </div>
                                  <div className="bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-200/60 dark:border-emerald-900/30 p-3 rounded-lg text-xs font-medium">
                                    <span className="font-bold text-emerald-600 block mb-1 uppercase text-[10px]">
                                      Suggested Improvement
                                    </span>
                                    &ldquo;{item.suggestion}&rdquo;
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[var(--muted-foreground)]">
                              No weak bullet points identified.
                            </p>
                          )}
                        </div>

                        {/* 4. ATS Warnings */}
                        {(!res.atsFriendly || res.atsIssues.length > 0) && (
                          <div className="flex flex-col gap-2 bg-red-50/40 dark:bg-red-950/20 p-4 rounded-xl border border-red-200 dark:border-red-800">
                            <h4 className="font-bold text-xs text-red-800 dark:text-red-300">
                              ⚠️ ATS Compatibility Warnings
                            </h4>
                            <ul className="space-y-1 text-xs text-red-700 dark:text-red-400">
                              {res.atsIssues.map((issue, i) => (
                                <li key={i}>• {issue}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : (
                <div className="p-8 text-center text-sm text-[var(--muted-foreground)] bg-[var(--card)] border border-[var(--border)] rounded-2xl">
                  Select an analysis from the history list to view full details.
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
