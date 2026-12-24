import { test } from "node:test";
import assert from "node:assert/strict";
import { escapeMarkdownV2 } from "./markdown";
import { mainWords, tidySpaces, trimPunctuation } from "./text";

test("punctuation around a word is dropped, inside it stays", () => {
  assert.equal(trimPunctuation("love?"), "love");
  assert.equal(trimPunctuation('"love"!'), "love");
  assert.equal(trimPunctuation("മരം."), "മരം");
  assert.equal(trimPunctuation("don't"), "don't");
  assert.equal(trimPunctuation("😀"), "");
});

test("Malayalam endings survive", () => {
  assert.equal(trimPunctuation("അവന്‍"), "അവന്‍");
  assert.equal(trimPunctuation("പേര്?"), "പേര്");
});

test("spaces and curly apostrophes are tidied", () => {
  assert.equal(tidySpaces(" give \n up "), "give up");
  assert.equal(tidySpaces("don’t"), "don't");
});

test("the main words of a sentence", () => {
  assert.deepEqual(mainWords("what is love?", 4), ["what", "love"]);
  assert.deepEqual(mainWords("the beautiful old house", 2), [
    "beautiful",
    "house",
  ]);
});

test("a backslash is escaped", () => {
  assert.equal(escapeMarkdownV2("a\\"), "a\\\\");
});
