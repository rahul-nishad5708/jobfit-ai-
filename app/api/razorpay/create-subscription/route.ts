import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { razorpay, RAZORPAY_PLAN_ID } from "@/lib/razorpay";
import { db } from "@/lib/db";

export async function POST() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!RAZORPAY_PLAN_ID) {
    return NextResponse.json(
      { error: "RAZORPAY_PLAN_ID is not configured." },
      { status: 500 }
    );
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: {
      id: true,
      email: true,
      name: true,
      razorpayCustomerId: true,
      subscriptionStatus: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  if (user.subscriptionStatus === "active") {
    return NextResponse.json(
      { error: "You already have an active Pro subscription." },
      { status: 409 }
    );
  }

  try {
    // Create Razorpay customer if not already stored
    let customerId = user.razorpayCustomerId;

    if (!customerId) {
      const customer = await razorpay.customers.create({
        name: user.name ?? user.email ?? "JobFit User",
        email: user.email ?? "",
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        fail_existing: 0 as any,
      });
      customerId = customer.id;

      await db.user.update({
        where: { id: user.id },
        data: { razorpayCustomerId: customerId },
      });
    }

    // Create Razorpay subscription
    const subscription = await razorpay.subscriptions.create({
      plan_id: RAZORPAY_PLAN_ID,
      customer_notify: 1,
      quantity: 1,
      total_count: 12, // 12 billing cycles (1 year); adjust as needed
      addons: [],
      notes: {
        userId: user.id,
        userEmail: user.email ?? "",
      },
    });

    // Persist subscription ID on user row
    await db.user.update({
      where: { id: user.id },
      data: { razorpaySubscriptionId: subscription.id },
    });

    return NextResponse.json(
      { subscriptionId: subscription.id },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("Razorpay create-subscription error:", err);
    const msg = err instanceof Error ? err.message : "Failed to create subscription.";
    const description = (err as { error?: { description?: string } })?.error?.description;
    return NextResponse.json(
      { error: description ?? msg },
      { status: 500 }
    );
  }
}
