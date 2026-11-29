import { describe, it, expect, vi, beforeEach } from 'vitest';
import { AppError } from '../../middleware/errorHandler';

// ── Mock dependencies before importing the service ───────────────────────────
vi.mock('../../models/User.model', () => ({
  User: {
    findOne: vi.fn(),
    create:  vi.fn(),
    findById: vi.fn(),
  },
}));

vi.mock('bcryptjs', () => ({
  default: {
    hash:    vi.fn().mockResolvedValue('hashed_password'),
    compare: vi.fn().mockResolvedValue(true),
  },
  hash:    vi.fn().mockResolvedValue('hashed_password'),
  compare: vi.fn().mockResolvedValue(true),
}));

vi.mock('jsonwebtoken', () => ({
  default: {
    sign:   vi.fn().mockReturnValue('mock_token'),
    verify: vi.fn(),
  },
  sign:   vi.fn().mockReturnValue('mock_token'),
  verify: vi.fn(),
}));

vi.mock('../../config/env', () => ({
  env: {
    JWT_ACCESS_SECRET:  'test_access_secret_32chars_minimum_aa',
    JWT_REFRESH_SECRET: 'test_refresh_secret_32chars_minimum_aa',
  },
}));

import * as bcrypt from 'bcryptjs';
import { User } from '../../models/User.model';
import { login, register, refreshAccessToken, getMe } from './auth.service';

// ── Helpers ───────────────────────────────────────────────────────────────────

function makeUser(overrides = {}) {
  return {
    _id:          { toString: () => 'user123' },
    name:         'Test User',
    email:        'test@example.com',
    passwordHash: 'hashed_password',
    timezone:     'UTC',
    save:         vi.fn(),
    ...overrides,
  };
}

// ── login() ───────────────────────────────────────────────────────────────────

describe('auth.service — login()', () => {
  beforeEach(() => vi.clearAllMocks());

  it('returns tokens and user on valid credentials', async () => {
    vi.mocked(User.findOne).mockResolvedValue(makeUser() as never);
    vi.mocked(bcrypt.compare).mockResolvedValue(true as never);

    const result = await login({ email: 'test@example.com', password: 'password123' });

    expect(result).toMatchObject({
      accessToken:  'mock_token',
      refreshToken: 'mock_token',
      user: { id: 'user123', email: 'test@example.com', name: 'Test User' },
    });
  });

  it('throws 401 when user not found', async () => {
    vi.mocked(User.findOne).mockResolvedValue(null as never);

    await expect(login({ email: 'nobody@example.com', password: 'x' }))
      .rejects.toMatchObject({ statusCode: 401, message: 'Invalid email or password' });
  });

  it('throws 401 when password is wrong', async () => {
    vi.mocked(User.findOne).mockResolvedValue(makeUser() as never);
    vi.mocked(bcrypt.compare).mockResolvedValue(false as never);

    await expect(login({ email: 'test@example.com', password: 'wrong' }))
      .rejects.toMatchObject({ statusCode: 401 });
  });

  it('lowercases the email before looking up', async () => {
    vi.mocked(User.findOne).mockResolvedValue(null as never);

    await expect(login({ email: 'TEST@EXAMPLE.COM', password: 'x' })).rejects.toThrow();
    expect(User.findOne).toHaveBeenCalledWith({ email: 'test@example.com' });
  });
});

// ── refreshAccessToken() ─────────────────────────────────────────────────────

describe('auth.service — refreshAccessToken()', () => {
  beforeEach(() => vi.clearAllMocks());

  it('throws 401 when no token provided', async () => {
    await expect(refreshAccessToken(undefined))
      .rejects.toMatchObject({ statusCode: 401, message: 'No refresh token provided' });
  });
});

// ── getMe() ───────────────────────────────────────────────────────────────────

describe('auth.service — getMe()', () => {
  beforeEach(() => vi.clearAllMocks());

  it('throws 404 when user not found', async () => {
    const selectMock = { select: vi.fn().mockResolvedValue(null) };
    vi.mocked(User.findById).mockReturnValue(selectMock as never);

    await expect(getMe('nonexistent'))
      .rejects.toMatchObject({ statusCode: 404, message: 'User not found' });
  });

  it('returns public user data without passwordHash', async () => {
    const user = makeUser();
    const selectMock = { select: vi.fn().mockResolvedValue(user) };
    vi.mocked(User.findById).mockReturnValue(selectMock as never);

    const result = await getMe('user123');

    expect(result).toEqual({
      id:       'user123',
      name:     'Test User',
      email:    'test@example.com',
      timezone: 'UTC',
      role:     'user',
    });
    // passwordHash must not be in the response
    expect(result).not.toHaveProperty('passwordHash');
  });
});
