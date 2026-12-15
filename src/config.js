import 'dotenv/config';

const SNOWFLAKE_RE = /^\d{17,20}$/;

export function loadConfig(env = process.env) {
  const token = env.DISCORD_TOKEN?.trim();
  const rawAllowedGuildId = env.ALLOWED_GUILD_ID?.trim() || '';
  const allowedGuildId = rawAllowedGuildId === '' ? null : rawAllowedGuildId;
  const ownerUserId = env.OWNER_USER_ID?.trim();
  const prefix = env.COMMAND_PREFIX?.trim() || '!';

  if (!token || token === 'your_bot_token_here') {
    throw new Error(
      'Missing DISCORD_TOKEN in .env. Copy .env.example to .env and paste your Bot Token.'
    );
  }
  if (allowedGuildId !== null && !SNOWFLAKE_RE.test(allowedGuildId)) {
    throw new Error(
      'ALLOWED_GUILD_ID in .env must be a valid numeric Discord Server ID (17-20 digits), or left blank for auto-detect.'
    );
  }
  if (!ownerUserId || !SNOWFLAKE_RE.test(ownerUserId)) {
    throw new Error(
      'OWNER_USER_ID in .env must be a valid numeric Discord User ID (17-20 digits).'
    );
  }

  return { token, allowedGuildId, ownerUserId, prefix };
}
