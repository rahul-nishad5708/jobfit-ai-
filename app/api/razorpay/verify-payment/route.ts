import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return NextResponse.json(
      { error: "Server misconfiguration: missing RAZORPAY_KEY_SECRET." },
      { status: 500 }
    );
  }

  let body: {
    razorpay_payment_id?: string;
    razorpay_order_id?: string;
    razorpay_signature?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { razorpay_payment_id, razorpay_order_id, razorpay_signature } = body;

  if (!razorpay_payment_id || !razorpay_order_id || !razorpay_signature) {
    return NextResponse.json(
      { error: "Missing required payment verification fields." },
      { status: 400 }
    );
  }

  // --- CRITICAL: Verify HMAC SHA256 signature for Razorpay Order ---
  // Razorpay signs: order_id + "|" + payment_id
  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    console.error("Razorpay signature mismatch — possible tampered payload");
    return NextResponse.json(
      { error: "Payment verification failed: invalid signature." },
      { status: 400 }
    );
  }

  // Signature is valid — grant user Pro access for 30 days
  try {
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
    const proExpiresAt = new Date(Date.now() + THIRTY_DAYS_MS);

    await db.user.update({
      where: { id: session.user.id },
      data: {
        subscriptionTier: "pro",
        proExpiresAt,
      },
    });

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: unknown) {
    console.error("DB update after payment verification failed:", err);
    return NextResponse.json(
      { error: "Payment verified but failed to update account. Contact support." },
      { status: 500 }
    );
  }
}
