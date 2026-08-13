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
    select: {
      id: true,
      email: true,
      name: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  try {
    // Standard one-time order amount: ₹199 = 19900 paise
    const amount = 19900;
    const currency = "INR";

    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt: `receipt_${user.id.slice(-8)}_${Date.now()}`,
      notes: {
        userId: user.id,
        userEmail: user.email ?? "",
      },
    });

    return NextResponse.json(
      {
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    console.error("Razorpay create-order error:", err);
    const msg = err instanceof Error ? err.message : "Failed to create order.";
    const description = (err as { error?: { description?: string } })?.error?.description;
    return NextResponse.json(
      { error: description ?? msg },
      { status: 500 }
    );
  }
}
