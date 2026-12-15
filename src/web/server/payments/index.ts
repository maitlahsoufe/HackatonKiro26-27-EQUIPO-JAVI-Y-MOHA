import type { PaymentMethod } from "../donations";

export interface CheckoutRequest {
  reference: string;
  publicToken: string;
  amountCents: number;
  method: Exclude<PaymentMethod, "TRANSFER">;
  locale: string;
}

export interface PaymentProvider {
  name: string;
  /** Returns the URL where the donor completes the payment. */
  createCheckout(req: CheckoutRequest): Promise<{ redirectUrl: string }>;
}

/**
 * Demo provider: sends the donor to a local page that simulates the payment.
 * Real providers (Redsys for Bizum, Google Pay and Apple Pay) implement the same
 * interface and confirm payments through a signed webhook.
 */
class MockProvider implements PaymentProvider {
  name = "mock";
  async createCheckout(req: CheckoutRequest) {
    return { redirectUrl: `/${req.locale}/donate/pay/${req.publicToken}` };
  }
}

export function getPaymentProvider(): PaymentProvider {
  const name = process.env.PAYMENT_PROVIDER ?? "mock";
  if (name === "mock") return new MockProvider();
  throw new Error(`Payment provider "${name}" is not implemented yet`);
}
