import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { checkResetAuthorization, ResetLock } from '../src/guards.js';

describe('checkResetAuthorization', () => {
  const base = {
    guildId: '111111111111111111',
    guildOwnerId: '222222222222222222',
    authorId: '222222222222222222',
    allowedGuildId: '111111111111111111',
    ownerUserId: '222222222222222222',
  };

  it('allows the configured owner inside the configured server', () => {
    assert.deepEqual(checkResetAuthorization(base), { ok: true });
  });

  it('allows the configured owner in any server they own when ALLOWED_GUILD_ID is unset', () => {
    const result = checkResetAuthorization({
      ...base,
      guildId: '555555555555555555',
      allowedGuildId: null,
    });
    assert.deepEqual(result, { ok: true });
  });

  it('still rejects servers owned by someone else when ALLOWED_GUILD_ID is unset', () => {
    const result = checkResetAuthorization({
      ...base,
      guildId: '555555555555555555',
      guildOwnerId: '444444444444444444',
      allowedGuildId: null,
    });
    assert.equal(result.ok, false);
    assert.match(result.reason, /server owner/i);
  });

  it('rejects commands from any other server when ALLOWED_GUILD_ID is set', () => {
    const result = checkResetAuthorization({
      ...base,
      guildId: '999999999999999999',
    });
    assert.equal(result.ok, false);
    assert.match(result.reason, /configured server/i);
  });

  it('rejects non-owner users in the allowed server', () => {
    const result = checkResetAuthorization({
      ...base,
      authorId: '333333333333333333',
    });
    assert.equal(result.ok, false);
    assert.match(result.reason, /server owner/i);
  });

  it('rejects if OWNER_USER_ID does not match actual guild owner', () => {
    const result = checkResetAuthorization({
      ...base,
      guildOwnerId: '444444444444444444',
    });
    assert.equal(result.ok, false);
    assert.match(result.reason, /server owner/i);
  });
});

describe('ResetLock', () => {
  it('prevents overlapping resets for the same guild and releases cleanly', () => {
    const lock = new ResetLock();

    assert.equal(lock.isLocked('guild-1'), false);
    assert.equal(lock.tryAcquire('guild-1'), true);
    assert.equal(lock.isLocked('guild-1'), true);
    assert.equal(lock.tryAcquire('guild-1'), false);
    assert.equal(lock.tryAcquire('guild-2'), true);

    lock.release('guild-1');
    assert.equal(lock.isLocked('guild-1'), false);
    assert.equal(lock.tryAcquire('guild-1'), true);
  });
});
