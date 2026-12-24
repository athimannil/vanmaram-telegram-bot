import { isMalayalam, wordLanguage } from "../utils/language";
import { logError } from "../utils/log";
import { uniqueWords } from "../utils/meanings";
import { tidySpaces, trimPunctuation } from "../utils/text";

export interface DictionaryResponse {
  word: string;
  meaning: string[];
  source: string;
}

const MEANING_TIMEOUT_MS = 8000;
const SUGGESTIONS_TIMEOUT_MS = 3000;

const lookUp = async (word: string): Promise<DictionaryResponse | null> => {
  const response = await fetch(
    `${process.env.API_URL}/meaning/${wordLanguage(word)}/${encodeURIComponent(
      word
    )}`,
    { signal: AbortSignal.timeout(MEANING_TIMEOUT_MS) }
  );
  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`The dictionary answered ${response.status}.`);
  }

  const data = (await response.json()) as DictionaryResponse;
  if (!Array.isArray(data?.meaning)) {
    throw new Error("The dictionary sent an unexpected answer.");
  }
  const meaning = uniqueWords(data.meaning);
  return meaning.length > 0 ? { ...data, meaning } : null;
};

/**
 * Looks a word up. Returns null if the dictionary does not have it, and throws
 * if the dictionary cannot be reached, so the two are never mixed up.
 */
export const getMeaning = async (
  text: string
): Promise<DictionaryResponse | null> => {
  const asTyped = tidySpaces(text);
  const word = trimPunctuation(asTyped);
  if (!word) return null;

  // As typed first, because some entries end in a dot, such as "e.g."
  const result = await lookUp(asTyped);
  return result || word === asTyped ? result : lookUp(word);
};

/**
 * Words close to one that was not found. The dictionary only knows words that
 * START with a text, so the last one or two letters of a single word are
 * dropped if needed ("housse" finds nothing, "hous" finds "house").
 */
export const getSuggestions = async (text: string): Promise<string[]> => {
  const word = trimPunctuation(tidySpaces(text));
  const letters = Array.from(word);
  const shortest = isMalayalam(word) ? 2 : 3;
  const maxDrop = word.includes(" ") ? 0 : 2;

  try {
    for (let drop = 0; drop <= maxDrop; drop++) {
      if (letters.length - drop < (drop === 0 ? 2 : shortest)) break;

      const start = letters.slice(0, letters.length - drop).join("");
      const response = await fetch(
        `${process.env.API_URL}/suggestions?q=${encodeURIComponent(start)}`,
        { signal: AbortSignal.timeout(SUGGESTIONS_TIMEOUT_MS) }
      );
      if (!response.ok) {
        throw new Error(`The dictionary answered ${response.status}.`);
      }
      const data = (await response.json()) as { suggestions?: string[] };
      const suggestions = uniqueWords(data.suggestions ?? []);
      if (suggestions.length > 0) return suggestions;
    }
  } catch (error) {
    // Suggestions are an extra: without them the user still gets an answer.
    logError("Could not get suggestions", error);
  }
  return [];
};
