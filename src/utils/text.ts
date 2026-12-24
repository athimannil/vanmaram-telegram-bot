export const MAX_LENGTH = 100;

/** Single spaces, and the plain apostrophe instead of the phone's curly one. */
export const tidySpaces = (text: string) =>
  text.replace(/[‘’]/g, "'").replace(/\s+/g, " ").trim();

// Letters, marks (Malayalam vowel signs), digits, and the invisible joiners
// that belong to some Malayalam letters.
const EDGES =
  /^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}\u200C\u200D]+$/gu;

/** "love?" becomes "love". Marks inside a word, as in "don't", stay. */
export const trimPunctuation = (text: string) => text.replace(EDGES, "");

/** The longest words of a sentence, in their own order. */
export const mainWords = (text: string, count: number): string[] => {
  const words = [
    ...new Set(tidySpaces(text).split(" ").map(trimPunctuation)),
  ].filter((word) => word.length > 2);
  const longest = [...words]
    .sort((a, b) => b.length - a.length)
    .slice(0, count);
  return words.filter((word) => longest.includes(word));
};
