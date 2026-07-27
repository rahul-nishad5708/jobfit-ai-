// Stub for the Stripe client subscription services

export interface StripeCheckoutOptions {
  userId: string;
  priceId: string;
  successUrl: string;
  cancelUrl: string;
}

export interface StripeSubscriptionStatus {
  isActive: boolean;
  tier: "free" | "pro";
  currentPeriodEnd?: Date;
}

export const stripeClient = {
  createCheckoutSession: async (options: StripeCheckoutOptions): Promise<string> => {
    // Stub implementation to be filled in with Stripe Node SDK integration later
    console.log("Creating checkout session for user:", options.userId);
    return `https://checkout.stripe.com/pay/mock_session_for_${options.userId}`;
  },

  getSubscriptionStatus: async (userId: string): Promise<StripeSubscriptionStatus> => {
    // Stub implementation to query user subscription tier
    console.log("Checking subscription status for user:", userId);
    return {
      isActive: false,
      tier: "free"
    };
  }
};
