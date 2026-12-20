// A word is Malayalam if it contains any Malayalam letter; anything else,
// including words with hyphens, apostrophes or dots ("well-being", "don't"),
// is looked up as English.
const MALAYALAM_SCRIPT = /[\u0D00-\u0D7F]/;

export const isMalayalam = (text: string): boolean =>
  MALAYALAM_SCRIPT.test(text);

export const wordLanguage = (text: string): "english" | "malayalam" =>
  isMalayalam(text) ? "malayalam" : "english";
