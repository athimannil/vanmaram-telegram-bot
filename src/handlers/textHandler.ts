import { Context } from "telegraf";
import { Message } from "telegraf/typings/core/types/typegram";
import { MAX_LENGTH } from "../utils/text";
import { replyWithMeaning } from "./lookup";

export const handleText = async (
  ctx: Context & { message: Message.TextMessage }
) => {
  if (ctx.message.via_bot?.id === ctx.botInfo?.id) {
    return;
  }
  await answerWord(ctx, ctx.message.text);
};

/** /meaning love: the way to look a word up in a group. */
export const meaningCommand = async (ctx: Context & { payload: string }) => {
  if (!ctx.payload.trim()) {
    await ctx.reply("Send a word after the command, like this: /meaning love");
    return;
  }
  await answerWord(ctx, ctx.payload);
};

/** Photos, stickers, voice messages and unknown commands. */
export const askForWord = async (ctx: Context) => {
  // In a group these are usually not meant for the bot
  if (ctx.chat?.type !== "private") return;
  await ctx.reply(
    "🔍 ഒരു വാക്ക് ടൈപ്പ് ചെയ്ത് അയയ്ക്കൂ.\n\nPlease type a word in English or Malayalam. See /help for more."
  );
};

const answerWord = async (ctx: Context, text: string) => {
  if (!text || text.trim().length === 0) {
    await ctx.reply("Please send a valid word to search!");
    return;
  }

  if (text.trim().length > MAX_LENGTH) {
    await ctx.reply("Please send a shorter word (max 100 characters).");
    return;
  }

  await replyWithMeaning(ctx, text.trim());
};
