import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { razorpay } from "@/lib/razorpay";
import { db } from "@/lib/db";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, razorpaySubscriptionId: true, subscriptionStatus: true },
  });

  if (!user?.razorpaySubscriptionId) {
    return NextResponse.json(
      { error: "No active subscription found." },
      { status: 404 }
    );
  }

  if (user.subscriptionStatus === "none" || user.subscriptionStatus === "cancelled") {
    return NextResponse.json(
      { error: "Subscription is already cancelled." },
      { status: 409 }
    );
  }

  try {
    // Cancel at end of current billing period (cancel_at_cycle_end = 1)
    await razorpay.subscriptions.cancel(user.razorpaySubscriptionId, true);

    // Optimistically update DB — webhook will also fire subscription.cancelled
    await db.user.update({
      where: { id: user.id },
      data: {
        subscriptionTier: "free",
        subscriptionStatus: "none",
        razorpaySubscriptionId: null,
      },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: unknown) {
    console.error("Razorpay cancel-subscription error:", err);
    const msg = err instanceof Error ? err.message : "Failed to cancel subscription.";
    const description = (err as { error?: { description?: string } })?.error?.description;
    return NextResponse.json(
      { error: description ?? msg },
      { status: 500 }
    );
  }
}
