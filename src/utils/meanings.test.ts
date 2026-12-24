import { test } from "node:test";
import assert from "node:assert/strict";
import { uniqueWords } from "./meanings";

test("spellings that look the same are kept once, in order", () => {
  assert.deepEqual(uniqueWords(["സ്‌നേഹം", "ഓമന", "സ്നേഹം"]), ["സ്‌നേഹം", "ഓമന"]);
  assert.deepEqual(uniqueWords(["അവന്‍", "അവൻ"]), ["അവന്‍"]);
  assert.deepEqual(uniqueWords(["Tree", "tree ", ""]), ["Tree"]);
});

test("different words are all kept", () => {
  assert.deepEqual(uniqueWords(["അവന്", "അവൻ"]), ["അവന്", "അവൻ"]);
});
