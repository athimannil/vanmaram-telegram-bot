export const MAX_MEANINGS = 10;

// The dictionary mixes two spellings of the same Malayalam letters: with
// invisible joiners and without. These look the same to the reader.
const OLD_CHILLU: Record<string, string> = {
  ണ: "ൺ",
  ന: "ൻ",
  ര: "ർ",
  ല: "ൽ",
  ള: "ൾ",
  ക: "ൿ",
};

const spellingKey = (word: string) =>
  word
    .normalize("NFC")
    .replace(/([ണനരലളക])\u0D4D\u200D/g, (_, letter) => OLD_CHILLU[letter])
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .trim()
    .toLowerCase();

/** Removes words that look the same, keeping the first of each. */
export const uniqueWords = (words: string[]): string[] => {
  const seen = new Set<string>();
  return words.filter((word) => {
    const key = spellingKey(word);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};
