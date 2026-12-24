import { Context } from "telegraf";
import { InlineQueryResult } from "telegraf/typings/core/types/typegram";
import { getMeaning } from "../services/dictionary";
import { escapeMarkdownV2 } from "../utils/markdown";
import { MAX_MEANINGS } from "../utils/meanings";
import { meaningMessage, siteButton, UNAVAILABLE_MESSAGE } from "./lookup";
import { logError } from "../utils/log";

export const handleInlineQuery = async (ctx: Context) => {
  const query = ctx.inlineQuery?.query?.trim();

  if (!query || query.length === 0) {
    return ctx.answerInlineQuery([
      {
        type: "article",
        id: "help",
        title: "📚 Vanmaram Dictionary",
        description: "Type a word to search for its meaning",
        url: "https://www.vanmaram.com/",
        input_message_content: {
          message_text:
            "🔍 Send me any word in English or Malayalam to get started!",
        },
      },
    ]);
  }

  let result;
  try {
    result = await getMeaning(query);
  } catch (error) {
    logError("Dictionary not available", error);
    return ctx.answerInlineQuery(
      [
        {
          type: "article",
          id: "unavailable",
          title: "⚠️ Dictionary not available",
          description: "Please try again later",
          input_message_content: { message_text: UNAVAILABLE_MESSAGE },
        },
      ],
      { cache_time: 0 }
    );
  }

  if (!result) {
    return ctx.answerInlineQuery([
      {
        type: "article",
        id: "not_found",
        title: `❌ "${query}" not found`,
        description: "Word not found in dictionary",
        input_message_content: {
          parse_mode: "MarkdownV2",
          message_text: `❌ ക്ഷമിക്കണം നിങ്ങള്‍ 🔍 അന്വേഷിക്കുന്ന *${escapeMarkdownV2(
            query
          )}* പദത്തിന്റെ അര്‍ഥം കണ്ടെത്താനായില്ല\\, മറ്റൊരു പദം പരീക്ഷിക്കുക\\.`,
        },
      },
    ]);
  }

  const { word = query, meaning, source } = result;
  const results: InlineQueryResult[] = [
    {
      type: "article",
      // Not the word itself: Telegram refuses ids longer than 64 bytes, which
      // is only about 18 Malayalam letters.
      id: "meaning",
      title: `📚 ${word} meaning`,
      description: meaning.slice(0, MAX_MEANINGS).join(", "),
      input_message_content: {
        parse_mode: "MarkdownV2",
        message_text: meaningMessage(word, meaning),
      },
      reply_markup: {
        inline_keyboard: [[siteButton(source, meaning.length)]],
      },
    },
  ];

  return ctx.answerInlineQuery(results, {
    cache_time: 300, // Cache for 5 minutes
    is_personal: false,
  });
};
