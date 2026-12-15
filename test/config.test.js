import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { loadConfig } from '../src/config.js';

describe('loadConfig', () => {
  const validEnv = {
    DISCORD_TOKEN: 'test-token-value',
    ALLOWED_GUILD_ID: '123456789012345678',
    OWNER_USER_ID: '987654321098765432',
    COMMAND_PREFIX: '!',
  };

  it('loads and trims valid configuration', () => {
    const config = loadConfig({
      DISCORD_TOKEN: '  abc123  ',
      ALLOWED_GUILD_ID: ' 123456789012345678 ',
      OWNER_USER_ID: ' 987654321098765432 ',
    });
    assert.deepEqual(config, {
      token: 'abc123',
      allowedGuildId: '123456789012345678',
      ownerUserId: '987654321098765432',
      prefix: '!',
    });
  });

  it('rejects missing or placeholder DISCORD_TOKEN', () => {
    assert.throws(() => loadConfig({ ...validEnv, DISCORD_TOKEN: '' }), /DISCORD_TOKEN/);
    assert.throws(
      () => loadConfig({ ...validEnv, DISCORD_TOKEN: 'your_bot_token_here' }),
      /DISCORD_TOKEN/
    );
  });

  it('allows ALLOWED_GUILD_ID to be omitted or blank for auto-detect mode', () => {
    const omitted = loadConfig({
      DISCORD_TOKEN: 'abc123',
      OWNER_USER_ID: '987654321098765432',
    });
    assert.equal(omitted.allowedGuildId, null);

    const blank = loadConfig({
      DISCORD_TOKEN: 'abc123',
      ALLOWED_GUILD_ID: '   ',
      OWNER_USER_ID: '987654321098765432',
    });
    assert.equal(blank.allowedGuildId, null);
  });

  it('rejects invalid non-empty ALLOWED_GUILD_ID', () => {
    assert.throws(
      () => loadConfig({ ...validEnv, ALLOWED_GUILD_ID: 'not-a-snowflake' }),
      /ALLOWED_GUILD_ID/
    );
  });

  it('rejects invalid OWNER_USER_ID', () => {
    assert.throws(
      () => loadConfig({ ...validEnv, OWNER_USER_ID: '12345' }),
      /OWNER_USER_ID/
    );
  });
});
