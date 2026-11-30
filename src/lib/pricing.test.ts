import { describe, it } from "node:test";
import { strict as assert } from "node:assert";
import { calculateSuggestedPricing, suggestedVolumeDiscount } from "./pricing";

describe("suggested product pricing", () => {
  it("calculates unit and quantity totals from the recipe cost", () => {
    const pricing = calculateSuggestedPricing(55, 3, 0);
    assert.ok(Math.abs(pricing.unitPrice - 100) < 0.000001);
    assert.ok(Math.abs(pricing.quantityTotal - 300) < 0.000001);
    assert.ok(Math.abs(pricing.marginPct - 45) < 0.000001);
    assert.equal(pricing.belowMinimum, false);
  });

  it("applies the existing volume discount thresholds", () => {
    assert.equal(suggestedVolumeDiscount(11), 0);
    assert.equal(suggestedVolumeDiscount(12), 5);
    assert.equal(suggestedVolumeDiscount(23), 5);
    assert.equal(suggestedVolumeDiscount(24), 10);
  });

  it("uses a manual discount instead of the volume suggestion", () => {
    const pricing = calculateSuggestedPricing(55, 24, 2);
    assert.equal(pricing.discountPct, 2);
    assert.ok(Math.abs(pricing.unitPrice - 98) < 0.000001);
    assert.equal(pricing.belowMinimum, true);
  });

  it("keeps zero-cost and invalid-cost calculations finite", () => {
    for (const cost of [0, -1, NaN, Infinity]) {
      const pricing = calculateSuggestedPricing(cost, 1, null);
      assert.equal(pricing.unitPrice, 0);
      assert.equal(pricing.quantityTotal, 0);
      assert.equal(pricing.belowMinimum, false);
    }
  });
});
