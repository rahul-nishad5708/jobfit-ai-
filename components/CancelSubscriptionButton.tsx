"use client";

import { useState } from "react";

interface Props {
  subscriptionStatus: string;
}

export default function CancelSubscriptionButton({ subscriptionStatus }: Props) {
  const [loading, setLoading] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cancelled, setCancelled] = useState(false);

  if (cancelled) {
    return (
      <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
        ✓ Subscription cancelled. You&apos;ll retain Pro access until the end of your billing period.
      </div>
    );
  }

  const handleCancel = async () => {
    if (!confirmed) {
      setConfirmed(true);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/razorpay/cancel-subscription", { method: "POST" });
      const data = await res.json();

      if (!res.ok || !data.success) {
        setError(data.error ?? "Failed to cancel subscription. Please try again.");
        setLoading(false);
        return;
      }

      setCancelled(true);
      setLoading(false);
      setConfirmed(false);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred.");
      setLoading(false);
    }
  };

  if (subscriptionStatus === "none" || subscriptionStatus === "cancelled") {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      {confirmed && (
        <p className="text-xs text-amber-700 dark:text-amber-400 font-medium">
          Click again to confirm cancellation. You&apos;ll keep Pro access until your billing period ends.
        </p>
      )}
      <button
        id="btn-cancel-subscription"
        onClick={handleCancel}
        disabled={loading}
        className={[
          "text-xs font-semibold px-4 py-2 rounded-lg border transition-colors",
          confirmed
            ? "bg-red-600 hover:bg-red-700 text-white border-red-600"
            : "border-[var(--border)] text-[var(--muted-foreground)] hover:border-red-400 hover:text-red-600 dark:hover:text-red-400",
        ].join(" ")}
      >
        {loading ? "Cancelling…" : confirmed ? "Confirm Cancellation" : "Cancel Subscription"}
      </button>
      {error && (
        <p className="text-xs text-red-600 dark:text-red-400">{error}</p>
      )}
    </div>
  );
}
