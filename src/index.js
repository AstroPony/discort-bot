require('dotenv').config();
const { Client, GatewayIntentBits, Collection } = require('discord.js');
const express = require('express');
const logger = require('./utils/logger');
const validateEnv = require('./config/env');
const { loadCommands } = require('./handlers/commandHandler');
const { loadEvents } = require('./handlers/eventHandler');
const { notifyOffline } = require('./utils/statusNotifier');

// Validate environment variables
validateEnv();

// Initialize Express app
const app = express();
const port = process.env.PORT || 3000;

// Initialize Discord client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

// Health check: 503 while the bot isn't connected to Discord, so an uptime monitor can catch it
app.get('/health', (req, res) => {
  const ready = client.isReady();
  res.status(ready ? 200 : 503).json({ status: ready ? 'ok' : 'disconnected' });
});

// Post the offline message, then exit. A non-zero code makes Railway restart the bot.
async function shutdown(reason, code) {
  await notifyOffline(reason);
  await client.destroy().catch(() => {});
  process.exit(code);
}

// Global error handling
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  // The process is in an unknown state after this, so restart rather than limp on
  shutdown(`uncaught exception: ${error.message}`, 1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
});

// Graceful shutdown (Railway sends SIGTERM on redeploy)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    logger.info(`${signal} received, shutting down`);
    shutdown(signal, 0);
  });
}

// Discord connection lost for good (discord.js has given up reconnecting)
client.on('shardDisconnect', (event, shardId) => {
  logger.error(`Shard ${shardId} disconnected for good (code ${event.code})`);
  shutdown(`Discord disconnected (code ${event.code})`, 1);
});
client.on('invalidated', () => {
  logger.error('Discord session invalidated');
  shutdown('Discord session invalidated', 1);
});

// Initialize collections
client.commands = new Collection();

// Load commands and events
(async () => {
  try {
    await loadCommands(client);
    await loadEvents(client);
    
    // Start Express server
    app.listen(port, () => {
      logger.info(`Express server running on port ${port}`);
    });

    // Login to Discord
    await client.login(process.env.DISCORD_TOKEN);
  } catch (error) {
    logger.error('Error during initialization:', error);
    await shutdown(`startup failed: ${error.message}`, 1);
  }
})(); 