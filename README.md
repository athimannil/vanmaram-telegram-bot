# Vanmaram Telegram Bot 📘🤖

A Telegram bot built with [Telegraf.js](https://telegraf.js.org) to provide fast Malayalam-English and English-Malayalam dictionary lookup using the [Vanmaram](https://vanmaram.com) API.

## 🔗 Live Bot

👉 [@vanmarambot](https://t.me/vanmarambot)

## 🚀 Features

- 🔎 Search English and Malayalam words instantly
- 🌐 Language auto-detection
- 📘 Returns multiple meanings and relevant translations
- 🔗 Link to full details on Vanmaram website
- 💬 Fast, clean responses
- ⚡ Real-time error handling

## 📦 Tech Stack

- [Node.js](https://nodejs.org/)
- [TypeScript](https://www.typescriptlang.org/)
- [Telegraf.js](https://telegraf.js.org)
- [Axios](https://axios-http.com/)
- [Vanmaram API](https://vanmaram.com)

## 🛠 Installation

```bash
# Clone the repository
git clone https://github.com/athimannil/vanmaram-telegram-bot.git
cd vanmaram-telegram-bot

# Install dependencies
npm install

# Copy environment template
cp .env.example .env

# Edit .env with the token of a separate TEST bot from @BotFather
```

Do not use the live bot's token on your computer: `npm start` switches off the
live bot's connection to Cloudflare. If that happens, run `npm run set-webhook`
again (see Deployment).

## 🚀 Usage

```bash
# Development (with hot reload)
npm start

# Build for production
npm run build

# Run production build
npm run serve

# Run all tests
npm test
```

## ☁️ Deployment (Cloudflare Workers)

The live bot runs as a Cloudflare Worker. Telegram calls it for each message.

```bash
# 1. Fill in the live bot's token and a random secret
cp .env.production.example .env.production

# 2. Sign in to Cloudflare (first time only)
npx wrangler login

# 3. Upload the bot. This prints its address (https://....workers.dev)
npm run deploy

# 4. Tell Telegram the address (first time, or if the address or secret changes)
npm run set-webhook -- https://vanmaram-telegram-bot.<name>.workers.dev
```

After later code changes, only step 3 is needed.

## 📁 Project Structure

```
src/
├── createBot.ts        # The bot itself: commands and handlers
├── bot.ts              # Starts it on your computer (polling)
├── worker.ts           # Starts it on Cloudflare (webhook)
├── commands/           # Bot commands (/start, /help)
├── handlers/           # Message handlers
├── services/           # External API services
└── utils/              # Utility functions
```

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## 📄 License

ISC License
