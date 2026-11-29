import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { filterOrdersByMonth, historyRevenue } from "./order-history";

const orders = [
  {
    created_at: "2026-11-15T12:00:00Z",
    status: "terminado" as const,
    price: 100,
    quantity: 3,
    currency: "NIO",
  },
  {
    created_at: "2026-11-20T12:00:00Z",
    status: "terminado" as const,
    price: 20,
    quantity: 2,
    currency: "USD",
  },
  {
    created_at: "2026-11-21T12:00:00Z",
    status: "en_proceso" as const,
    price: 500,
    quantity: 1,
    currency: "NIO",
  },
  {
    created_at: "2026-10-15T12:00:00Z",
    status: "terminado" as const,
    price: 900,
    quantity: 1,
    currency: "NIO",
  },
];

describe("monthly order history", () => {
  it("includes only orders from the selected month and year", () => {
    assert.equal(filterOrdersByMonth(orders, "2026-11").length, 3);
    assert.equal(filterOrdersByMonth(orders, "2025-11").length, 0);
    assert.equal(filterOrdersByMonth(orders, "").length, 4);
  });
  it("counts completed income separately in cordobas and dollars with quantities", () => {
    assert.deepEqual(historyRevenue(filterOrdersByMonth(orders, "2026-11")), { NIO: 300, USD: 40 });
  });
});
