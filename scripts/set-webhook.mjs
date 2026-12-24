// Tells Telegram where to send the bot's messages. Run once after the first
// deploy, and again if the address or WEBHOOK_SECRET changes:
//   npm run set-webhook -- https://vanmaram-telegram-bot.<name>.workers.dev
const { BOT_TOKEN, WEBHOOK_SECRET } = process.env;
const url = process.argv[2];

if (!BOT_TOKEN || !WEBHOOK_SECRET || !url?.startsWith("https://")) {
  console.error(
    "Needs BOT_TOKEN and WEBHOOK_SECRET in .env.production, and the Worker's https address:\n" +
      "  npm run set-webhook -- https://..."
  );
  process.exit(1);
}

const call = async (method, body) => {
  const response = await fetch(
    `https://api.telegram.org/bot${BOT_TOKEN}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body ?? {}),
    }
  );
  const answer = await response.json();
  if (!answer.ok) {
    console.error(`❌ Telegram refused ${method}: ${answer.description}`);
    process.exit(1);
  }
  return answer.result;
};

await call("setWebhook", {
  url,
  secret_token: WEBHOOK_SECRET,
  allowed_updates: ["message", "callback_query", "inline_query"],
});
const info = await call("getWebhookInfo");
console.log("✅ Telegram now sends messages to", info.url);
