import axios from "axios";
import { isMalayalam, wordLanguage } from "../utils/language";
import { uniqueWords } from "../utils/meanings";
import { logError } from "../utils/log";

export interface DictionaryResponse {
  word: string;
  meaning: string[];
  source: string;
}

const TIMEOUT_MS = 8000;

/**
 * Looks a word up. Returns null if the dictionary does not have it, and throws
 * if the dictionary cannot be reached, so the two are never mixed up.
 */
export const getMeaning = async (
  word: string
): Promise<DictionaryResponse | null> => {
  const url = `${process.env.API_URL}/meaning/${wordLanguage(
    word
  )}/${encodeURIComponent(word)}`;

  const { status, data } = await axios.get<DictionaryResponse>(url, {
    timeout: TIMEOUT_MS,
    validateStatus: (code) => code === 200 || code === 404,
  });
  if (status === 404) return null;
  if (!Array.isArray(data?.meaning)) {
    throw new Error("The dictionary sent an unexpected answer.");
  }

  const meaning = uniqueWords(data.meaning);
  return meaning.length > 0 ? { ...data, meaning } : null;
};

/**
 * Words close to one that was not found. The dictionary only knows words that
 * START with a text, so the last one or two letters are dropped if needed
 * ("housse" finds nothing, "hous" finds "house").
 */
export const getSuggestions = async (word: string): Promise<string[]> => {
  const letters = Array.from(word);
  const shortest = isMalayalam(word) ? 2 : 3;

  try {
    for (let drop = 0; drop <= 2; drop++) {
      const start = letters.slice(0, letters.length - drop).join("");
      if (letters.length - drop < shortest) break;

      const { data } = await axios.get<{ suggestions: string[] }>(
        `${process.env.API_URL}/suggestions`,
        { params: { q: start }, timeout: TIMEOUT_MS }
      );
      const suggestions = uniqueWords(data?.suggestions ?? []);
      if (suggestions.length > 0) return suggestions;
    }
  } catch (error) {
    // Suggestions are an extra: without them the user still gets an answer.
    logError("Could not get suggestions", error);
  }
  return [];
};
