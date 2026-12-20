import { test } from "node:test";
import assert from "node:assert/strict";
import { wordLanguage } from "./language";

test("plain English words are English", () => {
  assert.equal(wordLanguage("run"), "english");
  assert.equal(wordLanguage("give up"), "english");
});

test("English words with hyphens, apostrophes or dots are English", () => {
  assert.equal(wordLanguage("well-being"), "english");
  assert.equal(wordLanguage("don't"), "english");
  assert.equal(wordLanguage("e.g."), "english");
  assert.equal(wordLanguage("café"), "english");
});

test("Malayalam words are Malayalam", () => {
  assert.equal(wordLanguage("ഓടുക"), "malayalam");
  assert.equal(wordLanguage("അവൻ"), "malayalam");
  assert.equal(wordLanguage("കല്‍പന"), "malayalam");
});
