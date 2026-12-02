import { describe, expect, it, vi } from "vitest";

vi.hoisted(() => {
  process.env.NEXT_PUBLIC_BRAND = "inkqubo";
});

import { activeResources, getResource } from "@/lib/admin/resources";

describe("a brand without payments", () => {
  it("offers no discount codes in admin", () => {
    expect(getResource("discounts")).toBeUndefined();
  });

  it("hides every price and deposit field", () => {
    const names = activeResources.flatMap((r) => r.fields.map((f) => f.name));
    expect(names).not.toContain("price_cents");
    expect(names).not.toContain("price_from_cents");
    expect(names).not.toContain("booking_deposit_cents");
  });
});
