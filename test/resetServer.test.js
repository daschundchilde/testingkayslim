import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { ChannelType } from 'discord.js';
import { partitionChannels, resetServerStructure } from '../src/resetServer.js';

describe('partitionChannels', () => {
  it('separates categories from non-category channels', () => {
    const input = [
      { id: '1', name: 'Text Channels', type: ChannelType.GuildCategory },
      { id: '2', name: 'general', type: ChannelType.GuildText },
      { id: '3', name: 'Lounge', type: ChannelType.GuildVoice },
      { id: '4', name: 'Voice Channels', type: ChannelType.GuildCategory },
    ];

    const { nonCategories, categories } = partitionChannels(input);
    assert.deepEqual(
      nonCategories.map((c) => c.name),
      ['general', 'Lounge']
    );
    assert.deepEqual(
      categories.map((c) => c.name),
      ['Text Channels', 'Voice Channels']
    );
  });
});

describe('resetServerStructure', () => {
  it('deletes child channels before categories, skips protected channels, and recreates #general', async () => {
    const deletionOrder = [];
    const sentMessages = [];
    let createdPayload = null;

    const mockChannels = new Map([
      [
        'cat-1',
        {
          name: 'Text Channels',
          type: ChannelType.GuildCategory,
          deletable: true,
          async delete() {
            deletionOrder.push('cat:Text Channels');
          },
        },
      ],
      [
        'ch-1',
        {
          name: 'chat',
          type: ChannelType.GuildText,
          deletable: true,
          async delete() {
            deletionOrder.push('ch:chat');
          },
        },
      ],
      [
        'ch-rules',
        {
          name: 'rules',
          type: ChannelType.GuildText,
          deletable: true,
          async delete() {
            throw new Error('Cannot delete a channel required for community servers');
          },
        },
      ],
      [
        'ch-locked',
        {
          name: 'mod-only',
          type: ChannelType.GuildText,
          deletable: false,
          async delete() {
            throw new Error('Should not be called when deletable is false');
          },
        },
      ],
      [
        'vc-1',
        {
          name: 'Lobby',
          type: ChannelType.GuildVoice,
          deletable: true,
          async delete() {
            deletionOrder.push('vc:Lobby');
          },
        },
      ],
    ]);

    const mockGuild = {
      channels: {
        async fetch() {
          return mockChannels;
        },
        async create(payload) {
          createdPayload = payload;
          return {
            name: payload.name,
            async send(content) {
              sentMessages.push(content);
            },
          };
        },
      },
    };

    const result = await resetServerStructure(mockGuild);

    assert.deepEqual(deletionOrder, ['ch:chat', 'vc:Lobby', 'cat:Text Channels']);
    assert.deepEqual(result.deleted, ['chat', 'Lobby', 'Text Channels']);
    assert.equal(result.skipped.length, 2);
    assert.equal(result.skipped[0].name, 'rules');
    assert.equal(result.skipped[1].name, 'mod-only');

    assert.equal(createdPayload.name, 'general');
    assert.equal(createdPayload.type, ChannelType.GuildText);

    assert.equal(sentMessages.length, 1);
    assert.match(sentMessages[0], /Server reset complete/);
    assert.match(sentMessages[0], /Deleted: \*\*3\*\*/);
    assert.match(sentMessages[0], /Skipped: \*\*2\*\*/);
  });
});
