export function checkResetAuthorization({
  guildId,
  guildOwnerId,
  authorId,
  allowedGuildId,
  ownerUserId,
}) {
  if (!guildId) {
    return { ok: false, reason: 'This command can only be used inside a server.' };
  }
  if (allowedGuildId && guildId !== allowedGuildId) {
    return { ok: false, reason: 'This command is locked to the configured server only.' };
  }
  if (authorId !== ownerUserId || authorId !== guildOwnerId) {
    return { ok: false, reason: 'Only the configured server owner can run this command.' };
  }
  return { ok: true };
}

export class ResetLock {
  constructor() {
    this.inProgress = new Set();
  }

  tryAcquire(guildId) {
    if (this.inProgress.has(guildId)) return false;
    this.inProgress.add(guildId);
    return true;
  }

  release(guildId) {
    this.inProgress.delete(guildId);
  }

  isLocked(guildId) {
    return this.inProgress.has(guildId);
  }
}
