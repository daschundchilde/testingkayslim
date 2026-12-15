import { ChannelType } from 'discord.js';

export function partitionChannels(channels) {
  const nonCategories = [];
  const categories = [];

  for (const channel of channels) {
    if (!channel) continue;
    if (channel.type === ChannelType.GuildCategory) {
      categories.push(channel);
    } else {
      nonCategories.push(channel);
    }
  }

  return { nonCategories, categories };
}

export async function resetServerStructure(
  guild,
  { reason = 'Owner-initiated server structure reset' } = {}
) {
  const fetched = await guild.channels.fetch();
  const { nonCategories, categories } = partitionChannels(fetched.values());

  const deleted = [];
  const skipped = [];

  // Delete child channels before categories to avoid orphaned UI updates
  for (const channel of [...nonCategories, ...categories]) {
    if (channel.deletable === false) {
      skipped.push({ name: channel.name, reason: 'Not deletable by bot permissions' });
      continue;
    }
    try {
      await channel.delete(reason);
      deleted.push(channel.name);
    } catch (err) {
      skipped.push({
        name: channel.name,
        reason: err?.message || 'Failed to delete channel',
      });
    }
  }

  const generalChannel = await guild.channels.create({
    name: 'general',
    type: ChannelType.GuildText,
    reason,
  });

  const summaryLines = [
    '**Server reset complete.**',
    `- Deleted: **${deleted.length}** channel(s)/category(ies)`,
    `- Skipped: **${skipped.length}**`,
  ];

  if (skipped.length > 0) {
    const details = skipped
      .slice(0, 10)
      .map((item) => `  - \`${item.name}\`: ${item.reason}`)
      .join('\n');
    summaryLines.push(`- Skipped details:\n${details}`);
  }

  await generalChannel.send(summaryLines.join('\n'));

  return { deleted, skipped, generalChannel };
}
