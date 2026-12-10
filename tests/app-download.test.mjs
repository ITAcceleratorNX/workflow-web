import assert from "node:assert/strict";
import test from "node:test";
import { detectMobilePlatform } from "../lib/app-download.ts";

test("detects iOS devices", () => {
  assert.equal(detectMobilePlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)"), "ios");
  assert.equal(detectMobilePlatform("Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X)"), "ios");
  assert.equal(detectMobilePlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", "MacIntel", 5), "ios");
});
test("detects Android devices", () => {
  assert.equal(detectMobilePlatform("Mozilla/5.0 (Linux; Android 15; Pixel 9)"), "android");
});

test("keeps desktop and unknown devices on the chooser", () => {
  assert.equal(detectMobilePlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"), "other");
  assert.equal(detectMobilePlatform(""), "other");
});
