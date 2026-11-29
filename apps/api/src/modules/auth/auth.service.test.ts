import { describe, it, expect, vi } from 'vitest';

// ── All mocks MUST be declared before any imports that load the module graph ──

vi.mock('../../models/User.model', () => ({
  User: {
    findOne:  vi.fn(),
    create:   vi.fn(),
    findById: vi.fn(),
  },
}));

vi.mock('bcryptjs', () => {
  const compareFn = vi.fn();
  const hashFn    = vi.fn().mockResolvedValue('hashed');
  return {
    // Both default and named exports need to be mocked for ESM interop
    default:  { compare: compareFn, hash: hashFn },
    compare:  compareFn,
    hash:     hashFn,
  };
});

vi.mock('jsonwebtoken', () => {
  const signFn   = vi.fn().mockReturnValue('tok');
  const verifyFn = vi.fn();
  return {
    default: { sign: signFn, verify: verifyFn },
    sign:    signFn,
    verify:  verifyFn,
  };
});

vi.mock('../../config/env', () => ({
  env: {
    JWT_ACCESS_SECRET:  'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    JWT_REFRESH_SECRET: 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',
  },
}));

// ── Imports come AFTER vi.mock() calls ────────────────────────────────────────
import bcrypt from 'bcryptjs';
import { User } from '../../models/User.model';
import { login, refreshAccessToken, getMe } from './auth.service';

// ── Test helpers ──────────────────────────────────────────────────────────────
const mockUser = {
  _id:          { toString: () => 'uid1' },
  name:         'Alice',
  email:        'alice@example.com',
  passwordHash: 'hash',
  timezone:     'UTC',
};

// ── login() ───────────────────────────────────────────────────────────────────
describe('login()', () => {
  it('succeeds with correct credentials', async () => {
    vi.mocked(User.findOne).mockResolvedValueOnce(mockUser as never);
    vi.mocked(bcrypt.compare).mockResolvedValueOnce(true as never);

    const r = await login({ email: 'alice@example.com', password: 'pass' });

    expect(r.accessToken).toBe('tok');
    expect(r.user.email).toBe('alice@example.com');
  });

  it('throws 401 when user not found', async () => {
    vi.mocked(User.findOne).mockResolvedValueOnce(null as never);

    await expect(login({ email: 'x@x.com', password: 'p' }))
      .rejects.toMatchObject({ statusCode: 401 });
  });

  it('throws 401 when password is wrong', async () => {
    vi.mocked(User.findOne).mockResolvedValueOnce(mockUser as never);
    vi.mocked(bcrypt.compare).mockResolvedValueOnce(false as never);

    await expect(login({ email: 'alice@example.com', password: 'wrong' }))
      .rejects.toMatchObject({ statusCode: 401 });
  });

  it('lowercases the email lookup', async () => {
    vi.mocked(User.findOne).mockResolvedValueOnce(null as never);

    await expect(login({ email: 'ALICE@EXAMPLE.COM', password: 'p' })).rejects.toThrow();
    expect(User.findOne).toHaveBeenCalledWith({ email: 'alice@example.com' });
  });
});

// ── refreshAccessToken() ─────────────────────────────────────────────────────
describe('refreshAccessToken()', () => {
  it('throws 401 when token is undefined', async () => {
    await expect(refreshAccessToken(undefined))
      .rejects.toMatchObject({ statusCode: 401 });
  });
});

// ── getMe() ───────────────────────────────────────────────────────────────────
describe('getMe()', () => {
  it('throws 404 when user does not exist', async () => {
    vi.mocked(User.findById).mockReturnValueOnce(
      { select: vi.fn().mockResolvedValue(null) } as never,
    );
    await expect(getMe('missing')).rejects.toMatchObject({ statusCode: 404 });
  });

  it('returns user without passwordHash', async () => {
    vi.mocked(User.findById).mockReturnValueOnce(
      { select: vi.fn().mockResolvedValue(mockUser) } as never,
    );
    const r = await getMe('uid1');
    expect(r.email).toBe('alice@example.com');
    expect(r).not.toHaveProperty('passwordHash');
  });
});
