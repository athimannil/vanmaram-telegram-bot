// Runs the built Worker in Cloudflare's own runtime, with stand-ins for
// Telegram and the dictionary, so no real message is sent.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { convertV4MiniflareOptions, Miniflare, Response } from "miniflare";

const calls = [];

const mf = new Miniflare(convertV4MiniflareOptions({
  modules: true,
  scriptPath: "dist-worker/worker.js",
  compatibilityDate: "2026-12-01",
  compatibilityFlags: ["nodejs_compat"],
  bindings: {
    BOT_TOKEN: "1:test",
    WEBHOOK_SECRET: "secret",
    API_URL: "https://dictionary.test/api",
  },
  async outboundService(request) {
    const url = new URL(request.url);
    if (url.hostname === "api.telegram.org") {
      const method = url.pathname.split("/").pop();
      const text = await request.text();
      calls.push({ method, body: text ? JSON.parse(text) : {} });
      const result =
        method === "getMe"
          ? { id: 1, is_bot: true, first_name: "V", username: "vanmarambot" }
          : true;
      return Response.json({ ok: true, result });
    }
    calls.push({ method: "dictionary", path: decodeURIComponent(url.pathname) });
    return url.pathname.endsWith("/love")
      ? Response.json({
          word: "love",
          meaning: ["സ്നേഹം"],
          source: "https://www.vanmaram.com/malayalam/meaning/love",
        })
      : Response.json({ error: "Not found" }, { status: 404 });
  },
}));

after(() => mf.dispose());
beforeEach(() => {
  calls.length = 0;
});

const send = (update, secret = "secret") =>
  mf.dispatchFetch("https://bot.test/", {
    method: "POST",
    headers: { "X-Telegram-Bot-Api-Secret-Token": secret },
    body: JSON.stringify({ update_id: 1, ...update }),
  });

const from = { id: 5, is_bot: false, first_name: "Test" };
const message = (text) => ({
  message: {
    message_id: 1,
    date: 0,
    from,
    chat: { id: 5, type: "private" },
    text,
    entities: text.startsWith("/")
      ? [{ type: "bot_command", offset: 0, length: text.length }]
      : undefined,
  },
});
const sent = (method) => calls.filter((call) => call.method === method);

test("requests without Telegram's secret are refused", async () => {
  assert.equal((await send(message("love"), "wrong")).status, 401);
  assert.equal((await send(message("love"), "")).status, 401);
  assert.equal(calls.length, 0);
});

test("a word gets its meaning", async () => {
  assert.equal((await send(message("love"))).status, 200);
  assert.equal(sent("dictionary")[0].path, "/api/meaning/english/love");
  assert.match(sent("sendMessage")[0].body.text, /സ്നേഹം/);
});

test("a Malayalam word is looked up as Malayalam", async () => {
  await send(message("വീട്"));
  assert.equal(sent("dictionary")[0].path, "/api/meaning/malayalam/വീട്");
});

test("an unknown word gets the not-found reply", async () => {
  assert.equal((await send(message("zzzqq"))).status, 200);
  assert.match(sent("sendMessage")[0].body.text, /ക്ഷമിക്കണം/);
});

for (const command of ["start", "help", "about"]) {
  test(`/${command} is answered before the Worker stops`, async () => {
    await send(message(`/${command}`));
    assert.equal(sent("sendMessage").length, 1);
  });
}

test("the Help button is answered", async () => {
  await send({
    callback_query: { id: "1", from, chat_instance: "1", data: "help", ...message("x") },
  });
  assert.equal(sent("sendMessage").length, 1);
});

test("inline search is answered", async () => {
  await send({ inline_query: { id: "1", from, query: "love", offset: "" } });
  assert.match(
    JSON.stringify(sent("answerInlineQuery")[0].body.results),
    /സ്നേഹം/
  );
});

test("many messages at once are all answered", async () => {
  await Promise.all(Array.from({ length: 20 }, () => send(message("love"))));
  assert.equal(sent("sendMessage").length, 20);
});

test("a broken request does not make Telegram retry", async () => {
  const response = await mf.dispatchFetch("https://bot.test/", {
    method: "POST",
    headers: { "X-Telegram-Bot-Api-Secret-Token": "secret" },
    body: "not json",
  });
  assert.equal(response.status, 200);
});
