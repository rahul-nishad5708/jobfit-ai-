import React from "react";
import { Navbar } from "@/components/Navbar";

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col radial-grid">
      <Navbar />

      {/* Main Content */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 flex flex-col gap-24">
        {/* Hero Section */}
        <section className="text-center flex flex-col items-center gap-6 max-w-3xl mx-auto animate-slide-up">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300 border border-brand-200/50 dark:border-brand-800/30">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse"></span>
            Powered by Next.js 14 &amp; Gemini AI
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-none text-balance">
            Fit your resume to your dream job.{" "}
            <span className="text-brand-600 dark:text-brand-400">Instantly.</span>
          </h1>
          <p className="text-lg sm:text-xl text-[var(--muted-foreground)] text-balance">
            Stop sending hundreds of generic resumes. Analyze your job fit, get actionable
            AI-tailored recommendations, and bypass ATS screeners.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 mt-4 w-full sm:w-auto">
            <a
              href="/signup"
              className="bg-brand-600 hover:bg-brand-700 text-white font-medium px-8 py-3 rounded-lg shadow-md transition-all hover:scale-[1.02] flex items-center justify-center"
              id="btn-hero-cta"
            >
              Optimize Your Resume
            </a>
            <a
              href="#demo"
              className="bg-[var(--card)] border border-[var(--border)] text-foreground font-medium px-8 py-3 rounded-lg shadow-sm hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-all flex items-center justify-center"
              id="btn-hero-secondary"
            >
              See How It Works
            </a>
          </div>
        </section>

        {/* Demo Analysis Dashboard Mock */}
        <section
          id="demo"
          className="w-full bg-[var(--card)] border border-[var(--border)] rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col gap-6 max-w-4xl mx-auto animate-fade-in"
        >
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-4">
            <div>
              <h3 className="font-semibold text-lg">AI Fit Analysis</h3>
              <p className="text-xs text-[var(--muted-foreground)]">Software Engineer II Position</p>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-950/30 text-emerald-700 dark:text-emerald-400 px-3 py-1 rounded-full text-xs font-semibold border border-emerald-200/50 dark:border-emerald-800/30">
              87% Match Score
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="border border-[var(--border)] p-4 rounded-xl flex flex-col gap-2">
              <span className="text-xs text-[var(--muted-foreground)] uppercase tracking-wider font-semibold">
                Strengths
              </span>
              <ul className="text-sm space-y-2 text-zinc-700 dark:text-zinc-300">
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500">✓</span> Fullstack architecture setup aligns
                  with guidelines
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-emerald-500">✓</span> Strong TypeScript and Next.js match
                </li>
              </ul>
            </div>
            <div className="border border-[var(--border)] p-4 rounded-xl flex flex-col gap-2">
              <span className="text-xs text-[var(--muted-foreground)] uppercase tracking-wider font-semibold">
                Gaps Found
              </span>
              <ul className="text-sm space-y-2 text-zinc-700 dark:text-zinc-300">
                <li className="flex items-start gap-2">
                  <span className="text-amber-500">!</span> Tailwind CSS custom layouts could be
                  highlighted
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-amber-500">!</span> No mentioning of PostgreSQL caching
                  techniques
                </li>
              </ul>
            </div>
            <div className="border border-[var(--border)] p-4 rounded-xl flex flex-col gap-2">
              <span className="text-xs text-[var(--muted-foreground)] uppercase tracking-wider font-semibold">
                AI Recommendation
              </span>
              <p className="text-sm text-zinc-700 dark:text-zinc-300">
                &quot;Rewrite your project description to mention optimizing Postgres queries using
                Prisma indexes to match their database requirements.&quot;
              </p>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section id="features" className="flex flex-col gap-12">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight">
              Everything you need to land interviews
            </h2>
            <p className="text-[var(--muted-foreground)] mt-2">
              Maximize your hiring success rate with advanced tooling.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                num: "01",
                title: "Instant Tailored Feedback",
                desc: "Get precise analysis on how well your resume matches the job post requirements, including missing keywords and phrasing improvements.",
              },
              {
                num: "02",
                title: "ATS Optimization",
                desc: "Our parser highlights ATS triggers and structural mistakes that cause resumes to get automatically filtered out before human review.",
              },
              {
                num: "03",
                title: "Track & Iteratively Improve",
                desc: "Monitor your optimization history, compare different versions of your resume, and track monthly usage stats on your premium dashboard.",
              },
            ].map((f) => (
              <div
                key={f.num}
                className="bg-[var(--card)] p-6 rounded-xl border border-[var(--border)] shadow-sm hover:shadow-md transition-all hover:translate-y-[-2px] flex flex-col gap-3"
              >
                <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-950/50 flex items-center justify-center text-brand-600 dark:text-brand-400 font-semibold">
                  {f.num}
                </div>
                <h3 className="font-semibold text-lg">{f.title}</h3>
                <p className="text-sm text-[var(--muted-foreground)]">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[var(--border)] bg-[var(--card)] py-12 text-center text-xs text-[var(--muted-foreground)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p>© {new Date().getFullYear()} JobFit AI. All rights reserved.</p>
          <div className="flex gap-6">
            <a href="#" className="hover:text-foreground">Privacy Policy</a>
            <a href="#" className="hover:text-foreground">Terms of Service</a>
            <a href="#" className="hover:text-foreground">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
