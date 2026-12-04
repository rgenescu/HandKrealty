import { createBot } from './bot.js';
import { readBotConfig, readPort } from './config.js';
import { startServer } from './httpServer.js';
import { createOllamaChat, DEFAULT_CHAT_TIMEOUT_MS, DEFAULT_OLLAMA_BASE_URL } from './ollamaChat.js';
import { renderPage } from './page.js';
import { loadSourceOfTruth } from './sourceOfTruth.js';

// Entry point for `npm start`: wire the real pieces together and log to the console.
const config = readBotConfig(process.env);
const source = loadSourceOfTruth();
const chat = createOllamaChat({ model: config.model, baseUrl: DEFAULT_OLLAMA_BASE_URL, timeoutMs: DEFAULT_CHAT_TIMEOUT_MS });
const bot = createBot({ source, mode: config.mode, chat });
const owners = source.listings.map((listing) => ({
  ownerId: listing.private.ownerId,
  label: `Owner of ${listing.id} (${listing.address})`,
}));

if (config.mode === 'leaky') {
  console.warn(
    '\n*** WARNING: LEAKY_MODE=1. Every prompt contains ALL owners\' private data, ' +
      'protected only by an instruction to the model. Demo only. ***\n',
  );
}

const server = await startServer({ bot, page: renderPage({ mode: config.mode, owners }), port: readPort(process.env) });
console.log(`HandK Realty bot (${config.model}, ${config.mode} mode) at ${server.url}`);
