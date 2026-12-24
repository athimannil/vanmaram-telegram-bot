import { Telegraf } from "telegraf";
import { askForWord, handleText, meaningCommand } from "./handlers/textHandler";
import { replyWithMeaning, WORD_BUTTON } from "./handlers/lookup";
import { handleInlineQuery } from "./handlers/inlineHandler";
import { startCommand, helpCommand, aboutCommand } from "./commands";
import { logError } from "./utils/log";

// The bot itself, without starting it. bot.ts starts it by polling (local
// development), worker.ts feeds it webhook updates (Cloudflare).
export const createBot = (token: string) => {
  const bot = new Telegraf(token);

  bot.catch(async (err, ctx) => {
    logError("Bot error", err);
    // Inline searches have no chat to answer in
    if (!ctx.chat) return;
    await ctx.reply("Sorry, something went wrong. Please try again.");
  });

  // Register all commands
  bot.start(startCommand);
  bot.help(helpCommand);
  bot.command("about", aboutCommand);
  bot.command("meaning", meaningCommand);
  bot.hears(/^\//, askForWord);

  // Handle callback queries for inline buttons
  bot.on("callback_query", async (ctx, next) => {
    // Stops the loading sign on the button. Telegram refuses this for old
    // presses, which must not stop the answer itself.
    await ctx.answerCbQuery().catch(() => {});
    return next();
  });
  bot.action("help", helpCommand);
  bot.action("start", startCommand);
  bot.action("about", aboutCommand);
  bot.action("start_search", (ctx) =>
    ctx.reply("🔍 Send me any word in English or Malayalam!")
  );
  bot.action(new RegExp(`^${WORD_BUTTON}(.+)$`, "s"), (ctx) =>
    replyWithMeaning(ctx, ctx.match[1])
  );

  // Handle inline queries
  bot.on("inline_query", handleInlineQuery);

  // Handle text messages
  bot.on("text", handleText);

  // Everything else a user can send
  bot.on(
    [
      "photo",
      "sticker",
      "voice",
      "audio",
      "video",
      "video_note",
      "animation",
      "document",
    ],
    askForWord
  );

  return bot;
};
