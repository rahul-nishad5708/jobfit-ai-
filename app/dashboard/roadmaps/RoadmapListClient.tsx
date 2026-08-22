"use client";

import { useState } from "react";

export interface RoadmapRecord {
  id: string;
  targetRole: string;
  weeksJson: {
    weekNumber: number;
    focus: string;
    topics: string[];
    resources: { name: string; url: string; type: "video" | "article" | "course" }[];
    miniProject: string;
  }[];
  createdAt: string;
}

interface Props {
  userName: string;
  roadmaps: RoadmapRecord[];
}

export default function RoadmapListClient({ userName, roadmaps }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(roadmaps[0]?.id || null);

  const firstName = userName.split(" ")[0];

  return (
    <div className="min-h-screen bg-background radial-grid">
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
              href="/dashboard"
              className="text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              ← Dashboard
            </a>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8">
        <div className="animate-slide-up flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Skill Gap Roadmaps, {firstName} 🗺️
            </h1>
            <p className="text-[var(--muted-foreground)] mt-1">
              Review your customized learning plans to bridge your skill gaps.
            </p>
          </div>
        </div>

        {roadmaps.length === 0 ? (
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-10 flex flex-col items-center justify-center gap-4 animate-fade-in shadow-sm">
            <span className="text-4xl">📭</span>
            <div className="text-center">
              <h3 className="font-bold text-lg text-[var(--foreground)]">No Roadmaps Yet</h3>
              <p className="text-sm text-[var(--muted-foreground)] mt-1 max-w-sm mx-auto">
                You haven&apos;t generated any skill gap roadmaps yet.
              </p>
            </div>
            <a
              href="/dashboard/analyze"
              className="mt-2 px-6 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl shadow-sm transition-colors"
            >
              Analyze Resume & Generate Roadmap
            </a>
          </div>
        ) : (
          <div className="flex flex-col gap-6 animate-fade-in">
            {roadmaps.map((roadmap) => (
              <div
                key={roadmap.id}
                className="bg-[var(--card)] border border-[var(--border)] rounded-2xl shadow-sm overflow-hidden"
              >
                {/* Header */}
                <button
                  onClick={() => setExpandedId(expandedId === roadmap.id ? null : roadmap.id)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors text-left"
                >
                  <div className="flex flex-col gap-1">
                    <h3 className="font-bold text-lg text-[var(--foreground)]">
                      {roadmap.targetRole}
                    </h3>
                    <p className="text-xs text-[var(--muted-foreground)]">
                      Generated on {new Date(roadmap.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={1.5}
                    stroke="currentColor"
                    className={`w-5 h-5 text-[var(--muted-foreground)] transition-transform ${
                      expandedId === roadmap.id ? "rotate-180" : ""
                    }`}
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
                  </svg>
                </button>

                {/* Body */}
                {expandedId === roadmap.id && (
                  <div className="px-6 pb-6 pt-2 border-t border-[var(--border)]">
                    <div className="space-y-4 mt-4">
                      {roadmap.weeksJson.map((week) => (
                        <div key={week.weekNumber} className="border border-[var(--border)] rounded-xl overflow-hidden bg-zinc-50 dark:bg-zinc-900/30">
                          <div className="px-4 py-3 bg-[var(--card)] border-b border-[var(--border)] flex items-center justify-between">
                            <span className="font-semibold text-brand-600 dark:text-brand-400">
                              Week {week.weekNumber}: {week.focus}
                            </span>
                          </div>
                          <div className="p-4 space-y-4">
                            <div>
                              <h5 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider mb-2">Topics</h5>
                              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {week.topics.map((t, idx) => (
                                  <li key={idx} className="flex items-start gap-2 text-sm text-[var(--foreground)]">
                                    <span className="text-emerald-500 mt-0.5 flex-shrink-0">✓</span> {t}
                                  </li>
                                ))}
                              </ul>
                            </div>
                            
                            <div>
                              <h5 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider mb-2">Resources</h5>
                              <div className="flex flex-col gap-2">
                                {week.resources.map((r, idx) => (
                                  <a key={idx} href={r.url} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-blue-600 dark:text-blue-400 hover:underline">
                                    <span className="bg-blue-100 dark:bg-blue-900/40 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold tracking-wider">
                                      {r.type}
                                    </span>
                                    {r.name}
                                  </a>
                                ))}
                              </div>
                            </div>

                            <div>
                              <h5 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider mb-1.5">Mini-Project</h5>
                              <p className="text-sm text-[var(--foreground)] bg-white dark:bg-zinc-950 p-3 rounded-lg border border-zinc-200 dark:border-zinc-800 shadow-2xs">
                                {week.miniProject}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
