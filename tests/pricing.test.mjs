import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateCartTotals,
  calculateCustomItemPrice,
  formatPrice,
} from "../src/utils/pricing.mjs";
import { TRANSLATIONS } from "../src/data/translations.mjs";

test("cart totals: discount, free shipping threshold, VAT 15%", () => {
  const t = calculateCartTotals(
    [{ unitPrice: 400, quantity: 1 }],
    "NAKHEEL10",
    "ar",
  );
  assert.equal(t.subtotal, 400);
  assert.equal(t.discountAmount, 40);
  assert.equal(t.shippingFee, 35); // 360 < 500 threshold
  assert.equal(t.vatAmount, 59.25); // 15% of 395
  assert.equal(t.totalAmount, 454.25);
});

test("free shipping at threshold after discount", () => {
  const t = calculateCartTotals([{ unitPrice: 600, quantity: 1 }], "", "ar");
  assert.equal(t.shippingFee, 0);
  assert.equal(t.vatAmount, 90);
  assert.equal(t.totalAmount, 690);
});

test("unknown promo code is rejected, totals unchanged", () => {
  const t = calculateCartTotals([{ unitPrice: 100, quantity: 2 }], "VIP20", "en");
  assert.equal(t.discountAmount, 0);
  assert.ok(t.promoError);
});

test("empty cart totals are zero with no shipping", () => {
  const t = calculateCartTotals([], "", "ar");
  assert.equal(t.totalAmount, 0);
  assert.equal(t.shippingFee, 0);
});

test("custom item price scales with size, frame, paper, tahmir", () => {
  const base = calculateCustomItemPrice({ basePrice: 340 });
  const big = calculateCustomItemPrice({
    basePrice: 340,
    sizeId: "70x100",
    frameId: "gold",
    paperId: "handmade",
    tahmir: true,
  });
  assert.ok(big > base);
  assert.equal(base, 340 + 120);
});

test("formatPrice localises currency label", () => {
  assert.match(formatPrice(1234, "ar"), /ر\.س/);
  assert.match(formatPrice(1234, "en"), /SAR/);
});

test("Arabic and English translations have identical keys", () => {
  assert.deepEqual(
    Object.keys(TRANSLATIONS.ar).sort(),
    Object.keys(TRANSLATIONS.en).sort(),
  );
  for (const lang of ["ar", "en"]) {
    for (const [key, value] of Object.entries(TRANSLATIONS[lang])) {
      assert.ok(String(value).trim(), `${lang}.${key} is empty`);
    }
  }
});
