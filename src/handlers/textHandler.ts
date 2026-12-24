import { Context } from "telegraf";
import { Message } from "telegraf/typings/core/types/typegram";
import { replyWithMeaning } from "./lookup";

export const handleText = async (
  ctx: Context & { message: Message.TextMessage }
) => {
  if (ctx.message.via_bot?.id === ctx.botInfo?.id) {
    return;
  }
  const { text } = ctx?.message as Message.TextMessage;

  if (!text || text.trim().length === 0) {
    await ctx.reply("Please send a valid word to search!");
    return;
  }

  if (text.trim().length > 100) {
    await ctx.reply("Please send a shorter word (max 100 characters).");
    return;
  }

  await replyWithMeaning(ctx, text.trim());
};
