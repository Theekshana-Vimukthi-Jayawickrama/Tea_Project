import assert from "node:assert/strict";
import test from "node:test";
import { isRequestId, parseOrder, whatsappLink } from "../lib/order.ts";

const sample = { name: " Test Customer ", phone: " +94 70 000 0000 ",
  address: " Test delivery address ", quantity: 2, website: "" };

test("normalizes an order, preserving the human-readable phone number", () => {
  assert.deepEqual(parseOrder(sample), {
    name: "Test Customer", phone: "+94 70 000 0000", phoneDigits: "94700000000",
    address: "Test delivery address", quantity: 2,
  });
});

test("rejects invalid quantities, phone input, oversized fields and the honeypot", () => {
  const invalid = [
    { quantity: 0 }, { quantity: 101 }, { quantity: 1.5 }, { quantity: "2" },
    { phone: "1" }, { phone: "call me now" }, { phone: "1234567890123456" },
    { name: "A".repeat(101) }, { address: "A".repeat(601) }, { website: "Filled" },
  ];
  for (const changed of invalid) assert.equal(parseOrder({ ...sample, ...changed }), null);
  for (const changed of [undefined, null, {}, 1, "order"]) assert.equal(parseOrder(changed), null);
});

test("checks the format of a version-four request identifier", () => {
  assert.equal(isRequestId("130f653e-9eef-4a30-a301-916e39d8fb3a"), true);
  assert.equal(isRequestId("130f653e-9eef-2a30-a301-916e39d8fb3a"), false);
  assert.equal(isRequestId(null), false);
});

test("provides WhatsApp follow-up only for a configured international number", () => {
  assert.equal(whatsappLink(undefined, "SABRA-1234"), undefined);
  assert.equal(whatsappLink("0700000000", "SABRA-1234"), undefined);
  const link = new URL(whatsappLink("+94700000000", "SABRA-1234"));
  assert.equal(link.hostname, "wa.me");
  assert.equal(link.pathname, "/94700000000");
  assert.match(link.searchParams.get("text"), /SABRA-1234/);
});
