import { Context } from "telegraf";

export const aboutCommand = (ctx: Context) => {
  const aboutMessage = `🌳 *വൻമരം · Vanmaram*
A free English\\-Malayalam dictionary\\.

🔍 Send any English or Malayalam word to get its meaning\\.
💬 In any other chat, type \`@vanmarambot love\`\\.
🔒 The bot does not save the words you search\\.

Made by Athimannil`;

  return ctx.reply(aboutMessage, {
    parse_mode: "MarkdownV2",
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🌐 Website", url: "https://www.vanmaram.com/" },
          {
            text: "🧩 Browser extension",
            url: "https://chromewebstore.google.com/detail/malayalam-dictionary/kbliaiapfnladddeljohhbgghelbdlbl",
          },
        ],
        [
          {
            text: "🔒 Privacy policy",
            url: "https://www.vanmaram.com/privacy-policy",
          },
          { text: "📖 Help", callback_data: "help" },
        ],
      ],
    },
  });
};
