import dotenv from "dotenv";
import { createBot } from "./createBot";

dotenv.config();

const bot = createBot(process.env.BOT_TOKEN || "");

// Graceful shutdown
process.once("SIGINT", () => {
  console.log("🛑 Stopping bot...");
  bot.stop("SIGINT");
});

process.once("SIGTERM", () => {
  console.log("🛑 Stopping bot...");
  bot.stop("SIGTERM");
});

bot
  .launch()
  .then(() => {
    console.log("✅ Vanmaram bot is running...");
    console.log("📱 Bot username: @vanmarambot");
    console.log("🔗 API URL:", process.env.API_URL);
    console.log("🔍 Inline search: ENABLED");
  })
  .catch((error) => {
    console.error("❌ Error launching the bot:", error);
    process.exit(1);
  });
