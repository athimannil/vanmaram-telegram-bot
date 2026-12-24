import { Context } from "telegraf";
import { getMeaning, getSuggestions } from "../services/dictionary";
import { escapeMarkdownV2 } from "../utils/markdown";
import { MAX_MEANINGS } from "../utils/meanings";
import { mainWords } from "../utils/text";
import { logError } from "../utils/log";

const SITE = "https://www.vanmaram.com/";
const MAX_SUGGESTIONS = 4;

export const UNAVAILABLE_MESSAGE =
  "⚠️ നിഘണ്ടു ഇപ്പോൾ ലഭ്യമല്ല. ദയവായി അൽപസമയം കഴിഞ്ഞ് വീണ്ടും ശ്രമിക്കുക.\n\nThe dictionary is not available right now. Please try again later.";

/** Marks a button that looks up the word after it. */
export const WORD_BUTTON = "w:";
// Telegram refuses buttons with more data than this.
const MAX_BUTTON_BYTES = 64;

export const meaningMessage = (word: string, meaning: string[]) =>
  `📚 *${escapeMarkdownV2(word)}*\n\n${meaning
    .slice(0, MAX_MEANINGS)
    .map((item, index) => `${index + 1}\\. ${escapeMarkdownV2(item)}`)
    .join("\n")}`;

export const siteButton = (url: string = SITE, total: number = 0) => ({
  text:
    total > MAX_MEANINGS
      ? `🌐 എല്ലാ അർത്ഥങ്ങളും കാണുക (${total})`
      : "🌐 വൻമരം സന്ദർശിക്കുക",
  url,
});

const wordButtons = (suggestions: string[]) => {
  const buttons = suggestions
    .map((word) => ({ text: word, callback_data: `${WORD_BUTTON}${word}` }))
    .filter(
      (button) => Buffer.byteLength(button.callback_data) <= MAX_BUTTON_BYTES
    )
    .slice(0, MAX_SUGGESTIONS);

  // Two buttons a row
  return buttons.flatMap((_, index) =>
    index % 2 === 0 ? [buttons.slice(index, index + 2)] : []
  );
};

/** Looks a word up and answers in the chat. */
export const replyWithMeaning = async (ctx: Context, word: string) => {
  let result;
  try {
    result = await getMeaning(word);
  } catch (error) {
    logError("Dictionary not available", error);
    return ctx.reply(UNAVAILABLE_MESSAGE);
  }

  if (result) {
    return ctx.reply(meaningMessage(result.word || word, result.meaning), {
      parse_mode: "MarkdownV2",
      reply_markup: {
        inline_keyboard: [[siteButton(result.source, result.meaning.length)]],
      },
    });
  }

  let rows = wordButtons(await getSuggestions(word));
  let hint = "\n\n💡 ഇതാണോ ഉദ്ദേശിച്ചത്? Did you mean:";
  if (rows.length === 0 && /\s/.test(word)) {
    rows = wordButtons(mainWords(word, MAX_SUGGESTIONS));
    hint = "\n\n💡 ഓരോ വാക്കായി തിരയൂ\\. Try one word:";
  }

  return ctx.reply(
    `❌ ക്ഷമിക്കണം നിങ്ങള്‍ 🔍 അന്വേഷിക്കുന്ന *${escapeMarkdownV2(
      word
    )}* പദത്തിന്റെ അര്‍ഥം കണ്ടെത്താനായില്ല\\.${rows.length > 0 ? hint : ""}`,
    {
      parse_mode: "MarkdownV2",
      reply_markup: { inline_keyboard: [...rows, [siteButton()]] },
    }
  );
};
