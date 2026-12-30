import { afterEach, describe, expect, it, vi } from "vitest";
import { mpesaViaPaystack, providerFor } from "@/lib/server/payments";

afterEach(() => vi.unstubAllEnvs());

describe("which provider takes each payment method", () => {
  it("sends M-Pesa through Paystack when Safaricom (Daraja) isn't set up", () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_x");
    vi.stubEnv("MPESA_CONSUMER_KEY", "");
    expect(mpesaViaPaystack()).toBe(true);
    expect(providerFor("mpesa")?.id).toBe("paystack");
    expect(providerFor("card")?.id).toBe("paystack");
  });
  it("falls back to the simulator only when neither is set up, outside production", () => {
    vi.stubEnv("PAYSTACK_SECRET_KEY", "");
    vi.stubEnv("APP_ENVIRONMENT", "preview");
    expect(mpesaViaPaystack()).toBe(false);
    expect(providerFor("mpesa")?.id).toBe("sandbox");
    vi.stubEnv("APP_ENVIRONMENT", "production");
    expect(providerFor("mpesa")).toBeNull();
  });
});
