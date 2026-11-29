import { Router, type Request, type Response, type NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { requireAuth } from '../../middleware/auth';
import { AppError } from '../../middleware/errorHandler';
import { PlatformAccount } from '../../models/PlatformAccount.model';
import { Channel } from '../../models/Channel.model';
import { encrypt } from '../../lib/crypto';
import { env } from '../../config/env';

const router = Router();

/** The signed state token lives for 10 minutes — just enough to complete the
 *  OAuth round-trip. It is signed with the JWT_ACCESS_SECRET so we don't need
 *  a separate key or Redis. */
const FLOW_SECRET  = env.JWT_ACCESS_SECRET;
const FLOW_EXPIRY  = '10m';
const CALLBACK_URI = `${env.API_URL}/api/oauth/google/callback`;

// ─────────────────────────────────────────────────────────────────────────────
// Step 1 — authenticated AJAX call → returns the Google consent URL
//
// POST /api/oauth/google/session   { channelId }
// Returns: { data: { authUrl: string } }
// ─────────────────────────────────────────────────────────────────────────────
router.post(
  '/google/session',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const channelId = req.body?.channelId as string | undefined;
      if (!channelId) throw new AppError(400, 'channelId is required');
      if (!env.GOOGLE_CLIENT_ID) throw new AppError(503, 'Google OAuth is not configured');

      // Verify the channel actually belongs to this user before starting the flow
      const channel = await Channel.findOne({
        _id:    channelId,
        userId: new mongoose.Types.ObjectId(req.user!.userId),
      });
      if (!channel) throw new AppError(404, 'Channel not found');

      // Sign a short-lived state token binding userId + channelId
      const stateToken = jwt.sign(
        { userId: req.user!.userId, channelId },
        FLOW_SECRET,
        { expiresIn: FLOW_EXPIRY },
      );

      const params = new URLSearchParams({
        client_id:     env.GOOGLE_CLIENT_ID,
        redirect_uri:  CALLBACK_URI,
        response_type: 'code',
        scope:         'https://www.googleapis.com/auth/youtube.readonly',
        access_type:   'offline',
        prompt:        'consent',
        state:         stateToken,
      });

      const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
      res.json({ success: true, data: { authUrl } });
    } catch (err) {
      next(err);
    }
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// Step 2 — Google redirects the browser here with code + state
//
// GET /api/oauth/google/callback?code=...&state=...
// ─────────────────────────────────────────────────────────────────────────────
router.get(
  '/google/callback',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const code  = req.query['code']  as string | undefined;
      const state = req.query['state'] as string | undefined;

      if (!code || !state) throw new AppError(400, 'Missing OAuth code or state');
      if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
        throw new AppError(503, 'Google OAuth is not configured');
      }

      // Verify and decode the state token
      let payload: { userId: string; channelId: string };
      try {
        payload = jwt.verify(state, FLOW_SECRET) as { userId: string; channelId: string };
      } catch {
        throw new AppError(400, 'Invalid or expired OAuth state — please try connecting again');
      }

      const { userId, channelId } = payload;

      // Exchange authorisation code for tokens
      console.log('[OAuth] Exchanging code, redirect_uri:', CALLBACK_URI);
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code,
          client_id:     env.GOOGLE_CLIENT_ID,
          client_secret: env.GOOGLE_CLIENT_SECRET,
          redirect_uri:  CALLBACK_URI,
          grant_type:    'authorization_code',
        }),
      });

      if (!tokenRes.ok) {
        const errBody = await tokenRes.text();
        console.error('[OAuth] Google token exchange failed — status:', tokenRes.status, '— body:', errBody);
        throw new AppError(502, `Google token exchange failed: ${errBody}`);
      }

      const tokens = await tokenRes.json() as {
        access_token:   string;
        refresh_token?: string;
        expires_in:     number;
      };

      console.log('[OAuth] Token exchange OK — has refresh_token:', !!tokens.refresh_token, '— expires in', tokens.expires_in, 's');

      // Fetch the user's YouTube channel ID from the API
      // 15s timeout + AbortController so a hanging socket can't stall the callback
      const ytController = new AbortController();
      const ytTimeout    = setTimeout(() => ytController.abort(), 15_000);

      let ytFetchRes: Awaited<ReturnType<typeof fetch>>;
      try {
        ytFetchRes = await fetch(
          'https://www.googleapis.com/youtube/v3/channels?part=id&mine=true',
          {
            headers: { Authorization: `Bearer ${tokens.access_token}` },
            signal:  ytController.signal,
          },
        );
      } catch (fetchErr) {
        console.error('[OAuth] YouTube API request itself failed (network/timeout):', fetchErr);
        throw new AppError(502, 'Could not reach the YouTube API — check server network access');
      } finally {
        clearTimeout(ytTimeout);
      }

      if (!ytFetchRes.ok) {
        const ytErrBody = await ytFetchRes.text();
        console.error('[OAuth] YouTube channels API failed — status:', ytFetchRes.status, '— body:', ytErrBody);
        throw new AppError(502, `YouTube API error: ${ytErrBody}`);
      }

      const ytData         = await ytFetchRes.json() as { items?: { id: string }[] };
      const platformUserId = ytData.items?.[0]?.id ?? channelId;
      console.log('[OAuth] YouTube platformUserId resolved to:', platformUserId);

      // Encrypt tokens at rest — never store raw OAuth tokens
      const encryptedTokens = encrypt(JSON.stringify({
        accessToken:  tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt:    new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
      }));

      await PlatformAccount.findOneAndUpdate(
        { channelId, userId: new mongoose.Types.ObjectId(userId) },
        {
          $set: {
            platform:      'youtube',
            platformUserId,
            encryptedTokens,
            syncStatus:    'idle',
            lastSyncError: undefined,
          },
        },
        { upsert: true, new: true },
      );

      // Redirect back to the channel detail page with a success flag
      res.redirect(`${env.CLIENT_URL}/channels/${channelId}?connected=1`);
    } catch (err) {
      next(err);
    }
  },
);

// ─────────────────────────────────────────────────────────────────────────────
// Disconnect — DELETE /api/oauth/:channelId
// ─────────────────────────────────────────────────────────────────────────────
router.delete(
  '/:channelId',
  requireAuth,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await PlatformAccount.deleteOne({
        channelId: req.params['channelId'],
        userId:    new mongoose.Types.ObjectId(req.user!.userId),
      });
      if (result.deletedCount === 0) throw new AppError(404, 'No connected account found');
      res.json({ success: true, data: null });
    } catch (err) {
      next(err);
    }
  },
);

export default router;
