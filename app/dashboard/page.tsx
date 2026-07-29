import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { checkAndResetUserLimit } from "@/lib/userLimit";
import CancelSubscriptionButton from "@/components/CancelSubscriptionButton";
import ProUpgradeButton from "@/components/ProUpgradeButton";

export default async function DashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.id) {
    redirect("/login");
  }

  // Ensure monthly reset is checked on read
  const limitInfo = await checkAndResetUserLimit(session.user.id);

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      subscriptionTier: true,
      subscriptionStatus: true,
      analysesThisMonth: true,
      createdAt: true,
    },
  });

  const isPro = limitInfo?.isPro ?? false;
  const razorpayKeyId = process.env.RAZORPAY_KEY_ID ?? "";
  const userEmail = session.user.email ?? "";
  const userName = session.user.name ?? userEmail;
  const subscriptionStatus = user?.subscriptionStatus ?? "none";

  const statusLabel: Record<string, { label: string; color: string }> = {
    active: { label: "Active", color: "text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800" },
    halted: { label: "Halted (Payment Failed)", color: "text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800" },
    cancelled: { label: "Cancelled", color: "text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700" },
    none: { label: "Free Plan", color: "text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700" },
  };

  const currentStatus = statusLabel[subscriptionStatus] ?? statusLabel.none;

  return (
    <div className="min-h-screen bg-background radial-grid">
      {/* Top bar */}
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
              href="/dashboard/history"
              className="text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              History
            </a>
            <a
              href="/pricing"
              className="text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
            >
              Pricing
            </a>
            <div className="flex items-center gap-2">
              {isPro && (
                <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-brand-600 text-white shadow-sm">
                  PRO
                </span>
              )}
              <span className="text-sm text-[var(--muted-foreground)]">
                {session.user.name || session.user.email}
              </span>
            </div>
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
        {/* Welcome banner */}
        <div className="animate-slide-up flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              Welcome back, {user?.name?.split(" ")[0] || "there"} 👋
              {isPro && (
                <span className="text-sm font-bold px-2.5 py-1 rounded-full bg-brand-600 text-white shadow-sm">
                  PRO
                </span>
              )}
            </h1>
            <p className="text-[var(--muted-foreground)] mt-1">
              Here&apos;s your JobFit AI dashboard. Session is active and verified.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <a
              href="/dashboard/history"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[var(--border)] bg-[var(--card)] hover:bg-zinc-50 dark:hover:bg-zinc-800 text-sm font-medium transition-colors shadow-2xs"
            >
              📜 View History
            </a>
            <a
              href="/dashboard/analyze"
              id="btn-analyze-resume"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold transition-colors shadow-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
              Analyze Resume
            </a>
          </div>
        </div>

        {/* Session / Usage cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-semibold text-lg">Session Info</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">User ID</span>
                <span className="font-mono text-xs bg-zinc-100 dark:bg-zinc-800 px-2 py-1 rounded">
                  {session.user.id}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">Name</span>
                <span>{user?.name || "—"}</span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">Email</span>
                <span>{user?.email}</span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[var(--muted-foreground)]">Joined</span>
                <span>{user?.createdAt.toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 flex flex-col gap-4">
            <h2 className="font-semibold text-lg">Usage &amp; Plan</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between py-2 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">Plan</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                    isPro
                      ? "bg-brand-50 text-brand-700 dark:bg-brand-950/30 dark:text-brand-400"
                      : "bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400"
                  }`}
                >
                  {isPro ? "PRO" : "FREE"}
                </span>
              </div>
              <div className="flex justify-between py-2 border-b border-[var(--border)]">
                <span className="text-[var(--muted-foreground)]">Subscription status</span>
                <span className={`px-2 py-0.5 rounded-full text-xs font-semibold border ${currentStatus.color}`}>
                  {currentStatus.label}
                </span>
              </div>
              <div className="flex justify-between py-2">
                <span className="text-[var(--muted-foreground)]">Analyses this month</span>
                <span className="font-semibold">
                  {limitInfo?.analysesThisMonth ?? user?.analysesThisMonth ?? 0}
                  {!isPro && ` / ${limitInfo?.limit ?? 5}`}
                  {isPro && " (unlimited)"}
                </span>
              </div>
            </div>

            {!isPro && (
              <div className="mt-2 pt-4 border-t border-[var(--border)] flex justify-between items-center">
                <p className="text-xs text-[var(--muted-foreground)]">
                  Free plan includes 5 analyses per month.
                </p>
                <a href="/pricing" className="text-xs font-semibold text-brand-600 hover:underline">
                  Upgrade to Pro →
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Subscription Management — shown only for Pro/halted users */}
        {(isPro || subscriptionStatus === "halted") && (
          <div className="animate-fade-in bg-[var(--card)] border border-[var(--border)] rounded-xl p-6 flex flex-col gap-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h2 className="font-semibold text-lg">Manage Subscription</h2>
                <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                  Your current Pro subscription details and controls.
                </p>
              </div>
              <span className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${currentStatus.color}`}>
                {currentStatus.label}
              </span>
            </div>

            {subscriptionStatus === "halted" && (
              <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl text-sm text-amber-800 dark:text-amber-300">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 flex-shrink-0 mt-0.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
                </svg>
                <div>
                  <p className="font-semibold">Payment issue detected</p>
                  <p className="text-xs mt-0.5 opacity-80">
                    Your last payment failed. Razorpay will retry automatically. Please ensure your payment method is valid to avoid losing Pro access.
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-[var(--border)]">
              <p className="text-xs text-[var(--muted-foreground)]">
                Cancellations take effect at the end of your current billing period. You&apos;ll keep Pro access until then.
              </p>
              <CancelSubscriptionButton subscriptionStatus={subscriptionStatus} />
            </div>
          </div>
        )}

        {/* Upgrade CTA — shown only for free users */}
        {!isPro && subscriptionStatus !== "halted" && (
          <div className="animate-fade-in bg-gradient-to-r from-brand-600 to-brand-500 rounded-xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6 text-white shadow-md">
            <div>
              <h2 className="font-bold text-xl">Unlock unlimited analyses with Pro</h2>
              <p className="text-sm mt-1 opacity-90">
                Run as many resume checks as you need — no monthly cap, no waiting.
              </p>
            </div>
            <div className="flex-shrink-0 w-full sm:w-56">
              <ProUpgradeButton
                userEmail={userEmail}
                userName={userName}
                razorpayKeyId={razorpayKeyId}
              />
            </div>
          </div>
        )}

        {/* Quick actions */}
        <div className="animate-fade-in flex flex-col gap-4">
          <h2 className="font-semibold text-lg">Quick Actions</h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <a
              href="/dashboard/analyze"
              id="card-analyze-resume"
              className="group flex items-center gap-5 bg-[var(--card)] border border-[var(--border)] hover:border-brand-400 rounded-xl p-6 transition-all duration-200 hover:shadow-md"
            >
              <div className="h-12 w-12 rounded-xl bg-brand-50 dark:bg-brand-950/30 flex items-center justify-center text-brand-600 flex-shrink-0 group-hover:scale-105 transition-transform">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                </svg>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[var(--foreground)]">
                  Upload &amp; Analyze Resume
                </p>
                <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                  Analyze your resume against a job description to calculate match score.
                </p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--muted-foreground)] group-hover:translate-x-1 transition-transform flex-shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </a>

            <a
              href="/dashboard/history"
              id="card-view-history"
              className="group flex items-center gap-5 bg-[var(--card)] border border-[var(--border)] hover:border-brand-400 rounded-xl p-6 transition-all duration-200 hover:shadow-md"
            >
              <div className="h-12 w-12 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center text-amber-600 flex-shrink-0 group-hover:scale-105 transition-transform">
                <span className="text-xl">📜</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[var(--foreground)]">
                  Analysis History
                </p>
                <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                  Review all past resume evaluations, scores, and ATS suggestions.
                </p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--muted-foreground)] group-hover:translate-x-1 transition-transform flex-shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </a>

            <a
              href="/pricing"
              id="card-pricing"
              className="group flex items-center gap-5 bg-[var(--card)] border border-[var(--border)] hover:border-brand-400 rounded-xl p-6 transition-all duration-200 hover:shadow-md"
            >
              <div className="h-12 w-12 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center text-emerald-600 flex-shrink-0 group-hover:scale-105 transition-transform">
                <span className="text-xl">💎</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-[var(--foreground)]">
                  {isPro ? "View Pricing Plans" : "Upgrade to Pro"}
                </p>
                <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
                  {isPro
                    ? "See what's included in your Pro plan."
                    : "Get unlimited analyses with a Pro subscription."}
                </p>
              </div>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5 text-[var(--muted-foreground)] group-hover:translate-x-1 transition-transform flex-shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
              </svg>
            </a>
          </div>
        </div>
      </main>
    </div>
  );
}
