import { Telegraf } from "telegraf";
import { handleText } from "./handlers/textHandler";
import { handleInlineQuery } from "./handlers/inlineHandler";
import { startCommand, helpCommand, aboutCommand } from "./commands";

// The bot itself, without starting it. bot.ts starts it by polling (local
// development), worker.ts feeds it webhook updates (Cloudflare).
export const createBot = (token: string) => {
  const bot = new Telegraf(token);

  bot.catch(async (err, ctx) => {
    console.error("❌ Bot error:", err);
    await ctx.reply("Sorry, something went wrong. Please try again.");
  });

  // Register all commands
  bot.start(startCommand);
  bot.help(helpCommand);
  bot.command("about", aboutCommand);

  // Handle callback queries for inline buttons
  bot.action("help", helpCommand);
  bot.action("start", startCommand);
  bot.action("about", aboutCommand);

  // Handle inline queries
  bot.on("inline_query", handleInlineQuery);

  // Handle text messages
  bot.on("text", handleText);

  return bot;
};
