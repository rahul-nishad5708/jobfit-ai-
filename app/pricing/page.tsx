import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { Navbar } from "@/components/Navbar";
import ProUpgradeButton from "@/components/ProUpgradeButton";

export const metadata = {
  title: "Pricing — JobFit AI",
  description:
    "Choose the plan that fits your job search. Free plan for casual users; Pro plan for unlimited AI resume analyses.",
};

const FREE_FEATURES = [
  "5 AI resume analyses per month",
  "ATS compatibility check",
  "Missing keyword detection",
  "Bullet point improvement suggestions",
  "Analysis history (last 30 days)",
];

const PRO_FEATURES = [
  "Unlimited AI resume analyses",
  "ATS compatibility check",
  "Missing keyword detection",
  "Bullet point improvement suggestions",
  "Full analysis history",
  "Priority analysis speed",
  "Pro badge on dashboard",
  "Early access to new features",
];

export default async function PricingPage() {
  const session = await getServerSession(authOptions);
  const isLoggedIn = !!session?.user?.id;
  const userEmail = session?.user?.email ?? "";
  const userName = session?.user?.name ?? userEmail;
  const razorpayKeyId = process.env.RAZORPAY_KEY_ID ?? "";

  return (
    <div className="relative min-h-screen flex flex-col radial-grid">
      <Navbar />

      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 flex flex-col gap-16">
        {/* Header */}
        <section className="text-center flex flex-col items-center gap-4">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand-50 text-brand-700 dark:bg-brand-950/40 dark:text-brand-300 border border-brand-200/50 dark:border-brand-800/30">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-500 animate-pulse" />
            Simple, transparent pricing
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-none text-balance">
            Invest in your{" "}
            <span className="text-brand-600 dark:text-brand-400">career.</span>
          </h1>
          <p className="text-lg text-[var(--muted-foreground)] max-w-xl text-balance">
            Start free and upgrade when you need unlimited power to land your dream role.
          </p>
        </section>

        {/* Pricing Cards */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          {/* Free Plan */}
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-2xl p-8 flex flex-col gap-6 shadow-sm">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--muted-foreground)]">
                Free
              </span>
              <div className="flex items-end gap-1">
                <span className="text-4xl font-extrabold tracking-tight">₹0</span>
                <span className="text-sm text-[var(--muted-foreground)] pb-1">/month</span>
              </div>
              <p className="text-sm text-[var(--muted-foreground)]">
                Perfect for occasional job seekers.
              </p>
            </div>

            <ul className="flex flex-col gap-3">
              {FREE_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="text-[var(--foreground)]">{f}</span>
                </li>
              ))}
            </ul>

            <div className="mt-auto">
              {isLoggedIn ? (
                <div className="w-full text-center text-sm font-medium text-[var(--muted-foreground)] py-3 rounded-xl border border-[var(--border)] bg-[var(--muted)]/40">
                  Current Plan
                </div>
              ) : (
                <a
                  href="/signup"
                  id="btn-free-signup"
                  className="w-full flex items-center justify-center px-6 py-3 rounded-xl border border-[var(--border)] text-sm font-semibold hover:bg-zinc-50 dark:hover:bg-zinc-900 transition-colors"
                >
                  Get started free
                </a>
              )}
            </div>
          </div>

          {/* Pro Plan */}
          <div className="relative bg-[var(--card)] border-2 border-brand-500 dark:border-brand-600 rounded-2xl p-8 flex flex-col gap-6 shadow-xl ring-2 ring-brand-500/10">
            {/* Popular badge */}
            <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
              <span className="bg-brand-600 text-white text-xs font-bold px-4 py-1 rounded-full shadow-sm">
                MOST POPULAR
              </span>
            </div>

            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                Pro
              </span>
              <div className="flex items-end gap-1">
                <span className="text-4xl font-extrabold tracking-tight">₹199</span>
                <span className="text-sm text-[var(--muted-foreground)] pb-1">/ 30 days</span>
              </div>
              <p className="text-sm text-[var(--muted-foreground)]">
                Unlimited analyses for 30 days. Land more interviews.
              </p>
            </div>

            <ul className="flex flex-col gap-3">
              {PRO_FEATURES.map((f) => (
                <li key={f} className="flex items-start gap-2.5 text-sm">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="w-4 h-4 text-brand-500 flex-shrink-0 mt-0.5"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span className="text-[var(--foreground)] font-medium">{f}</span>
                </li>
              ))}
            </ul>

            <div className="mt-auto">
              {isLoggedIn ? (
                <ProUpgradeButton
                  userEmail={userEmail}
                  userName={userName}
                  razorpayKeyId={razorpayKeyId}
                />
              ) : (
                <a
                  href="/signup"
                  id="btn-pro-signup"
                  className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition-all"
                >
                  Get started — Sign up free
                </a>
              )}
            </div>
          </div>
        </section>

        {/* FAQ / Trust block */}
        <section className="flex flex-col gap-6 max-w-2xl mx-auto w-full text-sm">
          <h2 className="text-xl font-bold text-center">Common questions</h2>
          {[
            {
              q: "How does payment work?",
              a: "You pay a one-time fee via Razorpay for 30 days of unlimited Pro access. There are no recurring auto-debits or subscriptions.",
            },
            {
              q: "What payment methods are accepted?",
              a: "All major credit/debit cards, UPI, and net banking are accepted via Razorpay.",
            },
            {
              q: "Is my payment information secure?",
              a: "Yes. Payments are processed entirely by Razorpay — we never store your card details.",
            },
            {
              q: "What happens when I reach the free limit?",
              a: "Free users can run 5 analyses per calendar month. After that, you'll see an upgrade prompt. Your data and history are always preserved.",
            },
          ].map(({ q, a }) => (
            <div key={q} className="border-b border-[var(--border)] pb-5 last:border-0">
              <p className="font-semibold mb-1">{q}</p>
              <p className="text-[var(--muted-foreground)]">{a}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-[var(--border)] bg-[var(--card)] py-8 text-center text-xs text-[var(--muted-foreground)]">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4">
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
