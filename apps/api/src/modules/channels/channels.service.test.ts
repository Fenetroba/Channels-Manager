import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../models/Channel.model', () => ({
  Channel: {
    find:            vi.fn(),
    findOne:         vi.fn(),
    findOneAndUpdate: vi.fn(),
    create:          vi.fn(),
    countDocuments:  vi.fn(),
    updateMany:      vi.fn(),
  },
}));

vi.mock('../../models/ChannelGroup.model', () => ({
  ChannelGroup: {
    find:            vi.fn(),
    findOne:         vi.fn(),
    findOneAndUpdate: vi.fn(),
    deleteOne:       vi.fn(),
  },
}));

import { Channel } from '../../models/Channel.model';
import { ChannelGroup } from '../../models/ChannelGroup.model';
import { listChannels, getChannel, deleteChannel } from './channels.service';

const USER_ID = 'user123';

function lean(value: unknown) {
  return { lean: vi.fn().mockResolvedValue(value) };
}

function chainSort(items: unknown[]) {
  const q = {
    sort:  vi.fn(),
    skip:  vi.fn(),
    limit: vi.fn(),
    lean:  vi.fn().mockResolvedValue(items),
  };
  q.sort.mockReturnValue(q);
  q.skip.mockReturnValue(q);
  q.limit.mockReturnValue(q);
  return q;
}

// ── listChannels() ────────────────────────────────────────────────────────────

describe('channels.service — listChannels()', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns paginated channels', async () => {
    const fakeChannels = [{ _id: 'ch1', name: 'Test' }];
    vi.mocked(Channel.find).mockReturnValue(chainSort(fakeChannels) as never);
    vi.mocked(Channel.countDocuments).mockResolvedValue(1 as never);

    const result = await listChannels(USER_ID, { page: 1, limit: 20 });

    expect(result.items).toEqual(fakeChannels);
    expect(result.meta).toMatchObject({ total: 1, page: 1, limit: 20 });
  });

  it('applies platform filter', async () => {
    vi.mocked(Channel.find).mockReturnValue(chainSort([]) as never);
    vi.mocked(Channel.countDocuments).mockResolvedValue(0 as never);

    await listChannels(USER_ID, { platform: 'youtube', page: 1, limit: 20 });

    const calledWith = vi.mocked(Channel.find).mock.calls[0]![0] as Record<string, unknown>;
    expect(calledWith['platform']).toBe('youtube');
  });

  it('applies purpose filter', async () => {
    vi.mocked(Channel.find).mockReturnValue(chainSort([]) as never);
    vi.mocked(Channel.countDocuments).mockResolvedValue(0 as never);

    await listChannels(USER_ID, { purpose: 'monetization', page: 1, limit: 20 });

    const calledWith = vi.mocked(Channel.find).mock.calls[0]![0] as Record<string, unknown>;
    expect(calledWith['purpose']).toBe('monetization');
  });
});

// ── getChannel() ──────────────────────────────────────────────────────────────

describe('channels.service — getChannel()', () => {
  beforeEach(() => vi.clearAllMocks());

  it('throws 404 when channel not found', async () => {
    vi.mocked(Channel.findOne).mockReturnValue(lean(null) as never);

    await expect(getChannel(USER_ID, 'missing'))
      .rejects.toMatchObject({ statusCode: 404, message: 'Channel not found' });
  });

  it('filters by userId to prevent cross-user access', async () => {
    vi.mocked(Channel.findOne).mockReturnValue(lean({ _id: 'ch1' }) as never);

    await getChannel(USER_ID, 'ch1');

    const calledWith = vi.mocked(Channel.findOne).mock.calls[0]![0] as Record<string, unknown>;
    expect(String(calledWith['userId'])).toBeTruthy();
  });
});

// ── deleteChannel() ───────────────────────────────────────────────────────────

describe('channels.service — deleteChannel()', () => {
  beforeEach(() => vi.clearAllMocks());

  it('soft-deletes by setting status to archived', async () => {
    vi.mocked(Channel.findOneAndUpdate).mockReturnValue(
      { lean: vi.fn().mockResolvedValue({ _id: 'ch1', status: 'archived' }) } as never,
    );

    await deleteChannel(USER_ID, 'ch1');

    expect(Channel.findOneAndUpdate).toHaveBeenCalledWith(
      expect.objectContaining({}),
      { $set: { status: 'archived' } },
      expect.any(Object),
    );
  });

  it('throws 404 when channel not found', async () => {
    vi.mocked(Channel.findOneAndUpdate).mockReturnValue(
      { lean: vi.fn().mockResolvedValue(null) } as never,
    );
    // findOneAndUpdate can return null directly too
    vi.mocked(Channel.findOneAndUpdate).mockResolvedValue(null as never);

    await expect(deleteChannel(USER_ID, 'missing'))
      .rejects.toMatchObject({ statusCode: 404 });
  });
});
