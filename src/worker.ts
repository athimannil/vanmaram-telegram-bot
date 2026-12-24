import { timingSafeEqual } from "node:crypto";
import type { Telegraf } from "telegraf";
import { createBot } from "./createBot";
import { logError } from "./utils/log";

interface Env {
  BOT_TOKEN: string;
  WEBHOOK_SECRET: string;
}

// Remembered between requests so that Telegram is not asked for it every time.
let botInfo: Telegraf["botInfo"];

const isFromTelegram = (request: Request, secret: string) => {
  const sent = Buffer.from(
    request.headers.get("X-Telegram-Bot-Api-Secret-Token") ?? ""
  );
  const expected = Buffer.from(secret ?? "");
  return (
    expected.length > 0 &&
    sent.length === expected.length &&
    timingSafeEqual(sent, expected)
  );
};

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== "POST") {
      return new Response("Vanmaram Telegram bot");
    }
    if (!isFromTelegram(request, env.WEBHOOK_SECRET)) {
      return new Response("Unauthorized", { status: 401 });
    }

    // A Worker must not share open connections between requests, so each
    // request gets its own bot.
    const bot = createBot(env.BOT_TOKEN);
    bot.botInfo = botInfo;

    try {
      const update = (await request.json()) as Parameters<
        typeof bot.handleUpdate
      >[0];
      await bot.handleUpdate(update);
      botInfo = bot.botInfo;
    } catch (error) {
      // Answer 200 anyway: on an error Telegram would send the same message
      // again and again.
      logError("Could not handle update", error);
    }
    return new Response("OK");
  },
};
