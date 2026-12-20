
import Stripe from "stripe";

const secretKey = process.env.STRIPE_SECRET_KEY;

if (!secretKey) {
  throw new Error("STRIPE_SECRET_KEY is not configured");
}

export const stripe = new Stripe(secretKey);

export const checkStripeAccount = async () => {
  const response = await fetch("https://api.stripe.com/v1/account", {
    headers: {
      Authorization: `Bearer ${secretKey}`,
    },
  });

  if (!response.ok) {
    throw new Error("Unable to verify Stripe account");
  }

  const account = (await response.json()) as { id: string };

  console.log("Backend Stripe Account ID:", account.id);
};
