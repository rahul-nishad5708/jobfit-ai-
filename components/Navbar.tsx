"use client";

import Link from "next/link";
import { useSession, signOut } from "next-auth/react";

export function Navbar() {
  const { data: session, status } = useSession();
  const loading = status === "loading";

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--border)] glass">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2">
          <span className="h-8 w-8 rounded-lg bg-brand-600 flex items-center justify-center text-white font-bold text-lg shadow-sm">
            J
          </span>
          <span className="font-semibold text-xl tracking-tight">
            JobFit<span className="text-brand-500 font-normal">.ai</span>
          </span>
        </Link>

        {/* Nav links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[var(--muted-foreground)]">
          <Link href="/#features" className="hover:text-foreground transition-colors">
            Features
          </Link>
          <Link href="/#demo" className="hover:text-foreground transition-colors">
            How it Works
          </Link>
          <Link href="/pricing" className="hover:text-foreground transition-colors">
            Pricing
          </Link>
        </nav>

        {/* Auth actions */}
        <div className="flex items-center gap-3">
          {loading ? (
            <div className="h-8 w-24 rounded-lg bg-zinc-100 dark:bg-zinc-800 animate-pulse" />
          ) : session?.user ? (
            <>
              <Link
                href="/dashboard/history"
                id="nav-history-link"
                className="hidden sm:inline-block text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
              >
                History
              </Link>
              <Link
                href="/pricing"
                id="nav-pricing-link"
                className="hidden sm:inline-block text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"
              >
                Pricing
              </Link>
              <Link
                href="/dashboard"
                id="nav-dashboard-link"
                className="hidden sm:flex items-center gap-2 text-sm font-medium hover:text-brand-600 transition-colors"
              >
                <span className="h-7 w-7 rounded-full bg-brand-600 flex items-center justify-center text-white text-xs font-bold">
                  {(session.user.name || session.user.email || "U")
                    .charAt(0)
                    .toUpperCase()}
                </span>
                <span className="max-w-[120px] truncate">
                  {session.user.name || session.user.email}
                </span>
              </Link>
              <button
                id="nav-btn-logout"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="text-sm font-medium bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700 px-4 py-2 rounded-lg transition-colors"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <Link
                href="/login"
                id="nav-btn-signin"
                className="text-sm font-medium hover:text-brand-600 transition-colors"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                id="nav-btn-getstarted"
                className="text-sm font-medium bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-lg shadow-sm transition-all hover:scale-[1.02]"
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
