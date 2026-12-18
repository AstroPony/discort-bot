# Discord Music Bot

A robust Discord music bot built with Node.js, featuring YouTube playback, error handling, and modular command structure.

## Features

- YouTube music playback with a per-server queue
- Global error handling
- Environment variable validation
- Modular command and event system
- Rate limiting and retry mechanism
- Permission management
- Health check endpoint for Railway

## Prerequisites

- Node.js 22.12 or higher (required by `@discordjs/voice` 0.19)
- npm
- Discord Bot Token
- [FFmpeg](https://ffmpeg.org/) (with libopus) on your `PATH`
- [yt-dlp](https://github.com/yt-dlp/yt-dlp) on your `PATH` — keep it updated (`yt-dlp -U`), YouTube changes often

Set `FFMPEG_PATH` / `YTDLP_PATH` in `.env` if they're not on your `PATH`.

Discord requires the DAVE end-to-end encryption protocol for voice since March 2026; `@discordjs/voice` 0.19 handles this via `@snazzah/davey`.

## Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd discort-bot
```

2. Install dependencies:
```bash
npm install
```

3. Copy the example environment file and fill in your values:
```bash
cp .env.example .env
```

4. Update the `.env` file with your Discord bot token and other configuration.

## Development

Register the slash commands (needed once, and whenever a command's options change):
```bash
npm run deploy-commands
```

Run the bot in development mode with hot reloading:
```bash
npm run dev
```

## Deployment

The bot deploys to Railway using the included `Dockerfile` (Node 22 + ffmpeg + yt-dlp). To deploy:

1. Push your changes to your repository
2. Railway builds the Dockerfile and runs `npm start`
3. Set `DISCORD_TOKEN` and `CLIENT_ID` in the Railway dashboard

Each rebuild pulls the latest yt-dlp. If YouTube playback breaks, redeploy first.

## Commands

- `/play <url>` - Play a YouTube video or playlist, or add it to the queue if something is already playing. A playlist link queues the whole list (up to `MAX_PLAYLIST_SIZE`, default 100), starting from the video in the link if there is one
- `/skip` - Skip to the next song
- `/pause` / `/resume` - Pause and resume the current song
- `/nowplaying` - Show the current song
- `/queue` - Show what's playing and what's up next
- `/stop` - Stop, clear the queue and leave the voice channel

Each server has its own queue. Control commands only work for people in the bot's voice channel. The bot leaves after one minute with an empty queue.

After pulling new commands, run `npm run deploy-commands` again so they show up in Discord (global commands can take a few minutes to appear).

## Status messages

Set `STATUS_WEBHOOK_URL` to a Discord webhook (Channel settings → Integrations → Webhooks) and the bot posts:

- **"Mariotjie moet my shit fix!"** when it goes down: a redeploy or shutdown, a crash, a failed startup, or losing its Discord connection for good
- **"✅ Ek is weer aan."** when it's back

Both messages can be changed with `STATUS_OFFLINE_MESSAGE` and `STATUS_ONLINE_MESSAGE`. A hard kill (out of memory, the host dying) gives the bot no chance to say anything. To catch that too, point an uptime monitor at `/health`, which returns 503 whenever the bot isn't connected to Discord.

## Error Handling

The bot includes comprehensive error handling for:
- Uncaught exceptions
- Unhandled rejections
- YouTube API errors
- Voice connection issues

## License

MIT 