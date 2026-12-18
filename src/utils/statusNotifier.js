const logger = require('./logger');

// Posts bot status to a Discord channel through a webhook. A webhook is plain HTTPS,
// so it still works when the bot's own Discord connection is gone.
const WEBHOOK_URL = process.env.STATUS_WEBHOOK_URL;
const OFFLINE_MESSAGE = process.env.STATUS_OFFLINE_MESSAGE || 'Mariotjie moet my shit fix!';
const ONLINE_MESSAGE = process.env.STATUS_ONLINE_MESSAGE || '✅ Ek is weer aan.';

let offlineSent = false;

async function post(content) {
  if (!WEBHOOK_URL) return;
  try {
    const res = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(5_000),
    });
    if (!res.ok) logger.warn(`Status webhook returned ${res.status}`);
  } catch (error) {
    logger.warn(`Could not post to status webhook: ${error.message}`);
  }
}

// Sent once per process, however many shutdown paths fire.
async function notifyOffline(reason) {
  if (offlineSent) return;
  offlineSent = true;
  logger.warn(`Going offline: ${reason}`);
  await post(OFFLINE_MESSAGE);
}

async function notifyOnline() {
  await post(ONLINE_MESSAGE);
}

module.exports = { notifyOffline, notifyOnline };
