// Runs the built Worker in Cloudflare's own runtime, with stand-ins for
// Telegram and the dictionary, so no real message is sent.
import { after, beforeEach, test } from "node:test";
import assert from "node:assert/strict";
import { convertV4MiniflareOptions, Miniflare, Response } from "miniflare";

const calls = [];
// 30 letters, 90 bytes
const LONG_WORD = "മ".repeat(30);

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
    const path = decodeURIComponent(url.pathname);
    if (path.endsWith("/suggestions")) {
      const q = url.searchParams.get("q");
      calls.push({ method: "suggestions", q });
      return Response.json({
        suggestions:
          {
            hous: ["house", "housing", "സ്‌നേഹം", "സ്നേഹം", LONG_WORD],
            lov: ["love", "lover"],
          }[q] ?? [],
      });
    }
    calls.push({ method: "dictionary", path });
    const word = path.split("/").pop();
    if (word === "down") return new Response("Bad gateway", { status: 502 });
    const meaning = {
      love: ["സ്‌നേഹം", "സ്നേഹം", "ഇഷ്ടം"],
      many: Array.from({ length: 28 }, (_, index) => `meaning ${index + 1}`),
      [LONG_WORD]: ["long"],
    }[word];
    return meaning
      ? Response.json({
          word,
          meaning,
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
  assert.match(sent("sendMessage")[0].body.text, /ഇഷ്ടം/);
});

test("a Malayalam word is looked up as Malayalam", async () => {
  await send(message("വീട്"));
  assert.equal(sent("dictionary")[0].path, "/api/meaning/malayalam/വീട്");
});

test("an unknown word gets the not-found reply", async () => {
  assert.equal((await send(message("zzzqq"))).status, 200);
  assert.match(sent("sendMessage")[0].body.text, /ക്ഷമിക്കണം/);
});

test("meanings that look the same are shown once", async () => {
  await send(message("love"));
  const { text } = sent("sendMessage")[0].body;
  assert.match(text, /2\\. ഇഷ്ടം$/);
});

test("only 10 meanings are shown, with a button to all of them", async () => {
  await send(message("many"));
  const { text, reply_markup } = sent("sendMessage")[0].body;
  assert.match(text.replaceAll("\\", ""), /10\. meaning 10$/);
  assert.match(JSON.stringify(reply_markup), /\(28\)/);
});

test("when the website is down, the word is not called missing", async () => {
  assert.equal((await send(message("down"))).status, 200);
  assert.match(sent("sendMessage")[0].body.text, /try again later/);
  await send({ inline_query: { id: "1", from, query: "down", offset: "" } });
  const { results, cache_time } = sent("answerInlineQuery")[0].body;
  assert.equal(JSON.parse(JSON.stringify(results))[0].id, "unavailable");
  assert.equal(cache_time, 0);
});

const press = (data) =>
  send({
    callback_query: { id: "1", from, chat_instance: "1", data, ...message("x") },
  });

test("a misspelled word gets buttons with close words", async () => {
  await send(message("housse"));
  assert.deepEqual(
    sent("suggestions").map((call) => call.q),
    ["housse", "houss", "hous"]
  );
  const { inline_keyboard } = sent("sendMessage")[0].body.reply_markup;
  assert.deepEqual(
    inline_keyboard.flat().map((button) => button.callback_data),
    ["w:house", "w:housing", "w:സ്‌നേഹം", undefined]
  );
});

test("pressing a suggested word shows its meaning", async () => {
  await press("w:love");
  assert.equal(sent("answerCallbackQuery").length, 1);
  assert.match(sent("sendMessage")[0].body.text, /ഇഷ്ടം/);
});

test("the Start Searching button is answered", async () => {
  await press("start_search");
  assert.equal(sent("sendMessage").length, 1);
});

test("a long inline search stays within Telegram's id limit", async () => {
  await send({ inline_query: { id: "1", from, query: LONG_WORD, offset: "" } });
  const [result] = sent("answerInlineQuery")[0].body.results;
  assert.ok(Buffer.byteLength(result.id) <= 64);
  assert.match(result.input_message_content.message_text, /long/);
});

const textFor = async (text) => {
  await send(message(text));
  return sent("sendMessage")[0]?.body;
};

test("punctuation around a word is ignored", async () => {
  assert.match((await textFor("love?")).text, /ഇഷ്ടം/);
});

test("a sentence gets its main words as buttons", async () => {
  const { reply_markup } = await textFor("what is love");
  assert.deepEqual(
    reply_markup.inline_keyboard.flat().map((button) => button.callback_data),
    ["w:what", "w:love", undefined]
  );
});

test("/meaning looks a word up, also in a group", async () => {
  const update = message("/meaning@vanmarambot love");
  update.message.entities[0].length = "/meaning@vanmarambot".length;
  update.message.chat = { id: -5, type: "group", title: "Friends" };
  await send(update);
  assert.match(sent("sendMessage")[0].body.text, /ഇഷ്ടം/);
});

test("an unknown command is not looked up", async () => {
  assert.match((await textFor("/hello")).text, /type a word/);
  assert.equal(sent("dictionary").length, 0);
});

test("a photo is answered in a private chat, not in a group", async () => {
  const { message: base } = message("");
  const photo = { ...base, text: undefined, entities: undefined, photo: [] };
  await send({ message: photo });
  assert.equal(sent("sendMessage").length, 1);
  await send({
    message: { ...photo, chat: { id: -5, type: "group", title: "Friends" } },
  });
  assert.equal(sent("sendMessage").length, 1);
});

test("/about has its four buttons", async () => {
  const { reply_markup } = await textFor("/about");
  assert.equal(reply_markup.inline_keyboard.flat().length, 4);
});

test("inline search offers close words", async () => {
  await send({ inline_query: { id: "1", from, query: "lov", offset: "" } });
  assert.match(sent("answerInlineQuery")[0].body.results[0].title, /love/);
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
    /ഇഷ്ടം/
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
