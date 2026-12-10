import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { brewFrames, journey, media, whyFrames } from "../lib/content.ts";

const readBundle = (locale) => JSON.parse(readFileSync(new URL("../messages/" + locale + ".json", import.meta.url), "utf8"));

function flattenKeys(object, prefix = "") {
  return Object.entries(object).flatMap(([key, value]) => {
    const path = prefix + key;
    return typeof value === "object" ? flattenKeys(value, path + ".") : [path];
  }).sort();
}

test("English, Sinhala and Tamil contain the same translation keys", () => {
  const english = readBundle("en");
  for (const locale of ["si", "ta"]) {
    assert.deepEqual(flattenKeys(readBundle(locale)), flattenKeys(english));
  }
  for (const { key } of journey.slice(1)) assert.ok(english.journey[key]);
});

test("all storyboard, portrait and product images used by the site are bundled", () => {
  const names = new Set([
    ...journey.map((shot) => shot.image), ...brewFrames, ...whyFrames,
    "sabra-diamond", "pack-front", "basket-detail", "worker-left", "worker-right",
    "cup-water-portrait", "cup-portrait", "tea-shoot", "tea-shoot-brown",
    ...Array.from({ length: 4 }, (_, index) => "harvest-action-" + index),
  ]);
  for (const name of names) assert.ok(existsSync(new URL("../public" + media(name), import.meta.url)), name);
});
