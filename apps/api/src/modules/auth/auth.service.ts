import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type {
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
  ChangePasswordInput,
} from '@channel-manager/shared';
import { env } from '../../config/env';
import { AppError } from '../../middleware/errorHandler';
import { User } from '../../models/User.model';

const ACCESS_EXPIRY = '15m';
const REFRESH_EXPIRY = '30d';

function signAccess(userId: string, email: string) {
  return jwt.sign({ userId, email }, env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_EXPIRY });
}

function signRefresh(userId: string) {
  return jwt.sign({ userId }, env.JWT_REFRESH_SECRET, { expiresIn: REFRESH_EXPIRY });
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  timezone: string;
  role: string;
}

function toPublicUser(user: InstanceType<typeof User>): PublicUser {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    timezone: user.timezone,
    role: 'user',
  };
}

export async function register(
  input: RegisterInput,
): Promise<{ accessToken: string; refreshToken: string; user: PublicUser }> {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) throw new AppError(409, 'Email already in use');

  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await User.create({
    name: input.name,
    email: input.email.toLowerCase(),
    passwordHash,
    timezone: input.timezone ?? 'UTC',
  });

  const accessToken = signAccess(user._id.toString(), user.email);
  const refreshToken = signRefresh(user._id.toString());
  return { accessToken, refreshToken, user: toPublicUser(user) };
}

export async function login(
  input: LoginInput,
): Promise<{ accessToken: string; refreshToken: string; user: PublicUser }> {
  const user = await User.findOne({ email: input.email.toLowerCase() });
  if (!user) throw new AppError(401, 'Invalid email or password');

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) throw new AppError(401, 'Invalid email or password');

  const accessToken = signAccess(user._id.toString(), user.email);
  const refreshToken = signRefresh(user._id.toString());
  return { accessToken, refreshToken, user: toPublicUser(user) };
}

export async function refreshAccessToken(
  token: string | undefined,
): Promise<{ accessToken: string }> {
  if (!token) throw new AppError(401, 'No refresh token provided');

  let payload: { userId: string };
  try {
    payload = jwt.verify(token, env.JWT_REFRESH_SECRET) as { userId: string };
  } catch {
    throw new AppError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(payload.userId).select('email');
  if (!user) throw new AppError(401, 'User not found');

  const accessToken = signAccess(user._id.toString(), user.email);
  return { accessToken };
}

export async function logout(_token: string | undefined): Promise<void> {
  // Refresh token is cleared via cookie in the controller.
  // Token blocklisting (Redis) is a Phase 2 enhancement.
}

export async function getMe(userId: string): Promise<PublicUser> {
  const user = await User.findById(userId).select('-passwordHash');
  if (!user) throw new AppError(404, 'User not found');
  return toPublicUser(user);
}

export async function updateProfile(
  userId: string,
  input: UpdateProfileInput,
): Promise<PublicUser> {
  const user = await User.findByIdAndUpdate(
    userId,
    { ...(input.name && { name: input.name }), ...(input.timezone && { timezone: input.timezone }) },
    { new: true, runValidators: true },
  ).select('-passwordHash');
  if (!user) throw new AppError(404, 'User not found');
  return toPublicUser(user);
}

export async function changePassword(
  userId: string,
  input: ChangePasswordInput,
): Promise<void> {
  const user = await User.findById(userId).select('passwordHash');
  if (!user) throw new AppError(404, 'User not found');

  const valid = await bcrypt.compare(input.currentPassword, user.passwordHash);
  if (!valid) throw new AppError(400, 'Current password is incorrect');

  user.passwordHash = await bcrypt.hash(input.newPassword, 12);
  await user.save();
}
