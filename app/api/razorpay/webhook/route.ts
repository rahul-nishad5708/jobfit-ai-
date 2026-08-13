/**
 * NOTE: The application uses a standard one-time payment model via Razorpay Orders API.
 * Subscription events (`subscription.*`) are no longer actively used for Pro access entitlement,
 * but this route is retained in case subscription functionality is revisited in the future.
 */
import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import crypto from "crypto";

// Razorpay sends the raw body — we must read it as text for signature verification
export async function POST(req: NextRequest) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    console.error("RAZORPAY_WEBHOOK_SECRET is not set — rejecting webhook");
    return NextResponse.json({ error: "Server misconfiguration." }, { status: 500 });
  }

  // Read raw body as text (needed for HMAC)
  const rawBody = await req.text();

  // --- CRITICAL: Verify webhook signature ---
  const receivedSignature = req.headers.get("x-razorpay-signature") ?? "";
  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  if (expectedSignature !== receivedSignature) {
    console.error("Razorpay webhook signature mismatch — request rejected");
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  interface RazorpayWebhookEvent {
    event?: string;
    payload?: {
      subscription?: {
        entity?: {
          id?: string;
          notes?: Record<string, string>;
        };
      };
    };
  }

  let event: RazorpayWebhookEvent;
  try {
    event = JSON.parse(rawBody) as RazorpayWebhookEvent;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const eventType: string = event?.event ?? "";
  const subscriptionId: string =
    event?.payload?.subscription?.entity?.id ?? "";
  const notes: Record<string, string> =
    event?.payload?.subscription?.entity?.notes ?? {};

  if (!subscriptionId) {
    // Not a subscription event — acknowledge and ignore
    return NextResponse.json({ received: true }, { status: 200 });
  }

  // Find user by subscription ID stored at creation time
  // We also try the notes.userId as a fallback
  let user = await db.user.findFirst({
    where: { razorpaySubscriptionId: subscriptionId },
    select: { id: true },
  });

  if (!user && notes.userId) {
    user = await db.user.findUnique({
      where: { id: notes.userId },
      select: { id: true },
    });
  }

  if (!user) {
    // Unknown subscription — acknowledge so Razorpay doesn't retry endlessly
    console.warn(`Webhook: no user found for subscription ${subscriptionId}`);
    return NextResponse.json({ received: true }, { status: 200 });
  }

  try {
    switch (eventType) {
      case "subscription.activated":
        await db.user.update({
          where: { id: user.id },
          data: {
            subscriptionTier: "pro",
            subscriptionStatus: "active",
            razorpaySubscriptionId: subscriptionId,
          },
        });
        console.log(`Webhook: subscription.activated for user ${user.id}`);
        break;

      case "subscription.charged":
        // Renewal payment succeeded — ensure status stays active
        await db.user.update({
          where: { id: user.id },
          data: {
            subscriptionTier: "pro",
            subscriptionStatus: "active",
          },
        });
        console.log(`Webhook: subscription.charged for user ${user.id}`);
        break;

      case "subscription.halted":
        // Payment failed after retries — grace period, not yet cancelled
        await db.user.update({
          where: { id: user.id },
          data: { subscriptionStatus: "halted" },
        });
        console.log(`Webhook: subscription.halted for user ${user.id}`);
        break;

      case "subscription.cancelled":
        await db.user.update({
          where: { id: user.id },
          data: {
            subscriptionTier: "free",
            subscriptionStatus: "none",
            razorpaySubscriptionId: null,
          },
        });
        console.log(`Webhook: subscription.cancelled for user ${user.id}`);
        break;

      default:
        // Unknown event type — acknowledge and ignore
        console.log(`Webhook: unhandled event type "${eventType}" — ignoring`);
    }
  } catch (err) {
    console.error(`Webhook: DB update failed for event "${eventType}":`, err);
    // Return 500 so Razorpay retries the event
    return NextResponse.json({ error: "Internal error processing event." }, { status: 500 });
  }

  return NextResponse.json({ received: true }, { status: 200 });
}
