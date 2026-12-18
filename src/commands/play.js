const { SlashCommandBuilder } = require('discord.js');
const { getInfo, getPlaylistId, getPlaylist } = require('../config/ytdl');
const { GuildQueue, formatDuration } = require('../music/GuildQueue');
const logger = require('../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('play')
    .setDescription('Play a YouTube song or playlist, or add it to the queue')
    .addStringOption(option =>
      option.setName('url')
        .setDescription('A YouTube video or playlist URL')
        .setRequired(true)),

  async execute(interaction) {
    await interaction.deferReply();

    const voiceChannel = interaction.inGuild() ? interaction.member.voice?.channel : null;
    if (!voiceChannel) {
      return interaction.editReply('You need to be in a voice channel to use this command!');
    }

    const existing = GuildQueue.get(interaction.guild.id);
    if (existing && existing.voiceChannelId !== voiceChannel.id) {
      return interaction.editReply("I'm already playing in another voice channel. Join that one to add songs.");
    }

    const url = interaction.options.getString('url');
    logger.info(`Attempting to play URL: ${url}`);

    // A playlist link queues the whole list; anything else is a single video
    let tracks;
    let playlist = null;
    try {
      if (getPlaylistId(url)) {
        playlist = await getPlaylist(url);
        tracks = playlist.tracks;
        if (tracks.length === 0) return interaction.editReply("That playlist is empty, or all its videos are private.");
      } else {
        tracks = [await getInfo(url)];
      }
    } catch (error) {
      logger.error(`Could not fetch info for ${url}: ${error.message}`);
      return interaction.editReply(`Couldn't load that link: ${error.message}`);
    }

    let queue;
    try {
      queue = await GuildQueue.getOrCreate(interaction);
    } catch (error) {
      logger.error(`Could not join voice: ${error.message}`);
      return interaction.editReply("I couldn't join your voice channel. Check that I have Connect and Speak permissions.");
    }

    const requestedBy = interaction.user.toString();
    const wasPlaying = Boolean(queue.current);
    let firstPosition;
    tracks.forEach((info, i) => {
      // The reply covers the song that starts right away; later songs are announced in the channel
      const announce = wasPlaying || i > 0;
      const position = queue.enqueue({ ...info, requestedBy, announce });
      if (i === 0) firstPosition = position;
    });

    const first = tracks[0];
    const length = formatDuration(first.duration);
    if (!playlist) {
      return interaction.editReply(firstPosition === 0
        ? `▶️ Now playing: **${first.title}** (${length})`
        : `➕ Added to the queue at #${firstPosition}: **${first.title}** (${length})`);
    }

    const count = `${tracks.length} song${tracks.length === 1 ? '' : 's'}`;
    const cut = playlist.truncated ? ` (capped at ${tracks.length})` : '';
    await interaction.editReply(firstPosition === 0
      ? `📃 Queued ${count} from **${playlist.title}**${cut}.\n▶️ Now playing: **${first.title}** (${length})`
      : `📃 Added ${count} from **${playlist.title}**${cut} to the queue, starting at #${firstPosition}.`);
  },
};
