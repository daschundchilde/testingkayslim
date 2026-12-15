import {
  ChannelType,
  Client,
  Events,
  GatewayIntentBits,
  PermissionFlagsBits,
} from 'discord.js';
import { loadConfig } from './config.js';
import { checkResetAuthorization, ResetLock } from './guards.js';
import { resetServerStructure } from './resetServer.js';

let config;
try {
  config = loadConfig();
} catch (err) {
  console.error(`Configuration error: ${err.message}`);
  console.error('See README.md for step-by-step setup instructions.');
  process.exit(1);
}

const resetLock = new ResetLock();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

async function safeReply(message, content) {
  try {
    await message.reply(content);
  } catch (err) {
    console.warn(`message.reply failed (${err?.message}); falling back to channel.send`);
    try {
      await message.channel.send(content);
    } catch (sendErr) {
      console.error(`Failed to send message in #${message.channel?.name}: ${sendErr?.message}`);
    }
  }
}

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Logged in as ${readyClient.user.tag}`);
  console.log(`Connected to ${readyClient.guilds.cache.size} server(s)`);
  for (const guild of readyClient.guilds.cache.values()) {
    const me = guild.members.me;
    const ownerMatch = guild.ownerId === config.ownerUserId ? 'matches OWNER_USER_ID' : 'DOES NOT match OWNER_USER_ID';
    console.log(`  - Server: "${guild.name}" (ID: ${guild.id}, Owner: ${guild.ownerId} — ${ownerMatch})`);
    if (me) {
      const textChannels = guild.channels.cache.filter(
        (c) => c.type === ChannelType.GuildText
      );
      const readable = textChannels
        .filter((c) => c.permissionsFor(me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages]))
        .map((c) => `#${c.name}`);
      console.log(
        `    Can view & send in (${readable.length}/${textChannels.size} text channels): ${readable.join(', ') || 'NONE — check bot role permissions!'}`
      );
    }
  }
  if (config.allowedGuildId) {
    console.log(`Server lock: Locked to Guild ID ${config.allowedGuildId}`);
  } else {
    console.log('Server lock: Auto-detect (any server owned by OWNER_USER_ID)');
  }
  console.log(`Prefix: ${config.prefix}`);
});

client.on(Events.Error, (err) => {
  console.error('Discord client error:', err);
});

client.on(Events.GuildCreate, (guild) => {
  console.log(`Joined server: ${guild.name} (ID: ${guild.id})`);
});

client.on(Events.MessageCreate, async (message) => {
  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith(config.prefix)) return;

  const trimmed = message.content.slice(config.prefix.length).trim();
  const [rawCmd] = trimmed.split(/\s+/);
  const cmd = rawCmd?.toLowerCase();

  console.log(
    `[cmd] ${message.author.tag} ran "${config.prefix}${cmd}" in #${message.channel?.name} (${message.guild.name})`
  );

  try {
    if (cmd === 'ping') {
      await safeReply(message, 'Pong! Bot is online and reading messages.');
      return;
    }

    if (cmd === 'help') {
      await safeReply(
        message,
        [
          '**Available Commands**',
          `- \`${config.prefix}ping\` — Check that the bot is online and can read messages.`,
          `- \`${config.prefix}help\` — Show this list of commands.`,
          `- \`${config.prefix}nuke\` — **(Owner-only, immediate)** Delete all deletable channels/categories in this server and recreate a fresh \`#general\` channel.`,
        ].join('\n')
      );
      return;
    }

    if (cmd !== 'nuke') {
      return;
    }

    const auth = checkResetAuthorization({
      guildId: message.guild.id,
      guildOwnerId: message.guild.ownerId,
      authorId: message.author.id,
      allowedGuildId: config.allowedGuildId,
      ownerUserId: config.ownerUserId,
    });

    if (!auth.ok) {
      console.warn(`[auth] Blocked !nuke from ${message.author.tag}: ${auth.reason}`);
      // Only notify inside servers owned by the configured owner (or explicitly allowlisted)
      const isTargetServer = config.allowedGuildId
        ? message.guild.id === config.allowedGuildId
        : message.guild.ownerId === config.ownerUserId;
      if (isTargetServer) {
        await safeReply(message, auth.reason);
      }
      return;
    }

    const botMember = message.guild.members.me ?? (await message.guild.members.fetchMe());
    if (!botMember.permissions.has(PermissionFlagsBits.ManageChannels)) {
      await safeReply(message, 'I need the **Manage Channels** permission to reset channels.');
      return;
    }

    if (!resetLock.tryAcquire(message.guild.id)) {
      await safeReply(message, 'A server reset is already in progress.');
      return;
    }

    try {
      console.log(`Starting server reset for guild ${message.guild.id} (${message.guild.name})...`);
      const result = await resetServerStructure(message.guild);
      console.log(
        `Reset complete: deleted=${result.deleted.length}, skipped=${result.skipped.length}`
      );
    } catch (err) {
      console.error('Server reset failed:', err);
    } finally {
      resetLock.release(message.guild.id);
    }
  } catch (err) {
    console.error(`Error handling command "${cmd}":`, err);
  }
});

client.login(config.token).catch((err) => {
  console.error('Failed to log in to Discord:', err.message);
  process.exit(1);
});
