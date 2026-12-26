import "server-only";
import { HttpError } from "./auth";

/**
 * Payment boundary. Neither provider here takes money online and collects no card or wallet details.
 * A Paystack provider belongs here in Phase 2, using sk_test_ keys until launch is approved.
 */
interface Charge { provider: string; amount: number; orderId: string }
const providers: Record<string, (c: Charge) => Promise<"sandbox" | "due">> = {
  sandbox: async () => "sandbox",
  // money changes hands on delivery; staff mark the order paid afterwards
  manual: async () => "due",
};
export async function charge(c: Charge) {
  const provider = providers[c.provider];
  if (!provider) throw new HttpError(503, "This payment method is not available.");
  return provider(c);
}
