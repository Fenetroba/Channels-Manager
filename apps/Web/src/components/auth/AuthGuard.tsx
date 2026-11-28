'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { setAuth, clearAuth } from '@/store/slices/authSlice';
import { env } from '@/lib/env';

/**
 * AuthGuard — wraps protected routes.
 *
 * On first render (page refresh), the Redux access token is null because it
 * lives in memory only. We silently call /auth/refresh using the httpOnly
 * refresh cookie to restore the session before deciding to redirect.
 *
 * States:
 *  - loading  → show nothing (prevents flash of login page)
 *  - authed   → render children
 *  - no token → redirect to /login
 */
export function AuthGuard({ children }: { children: React.ReactNode }) {
  const router      = useRouter();
  const dispatch    = useAppDispatch();
  const accessToken = useAppSelector((s) => s.auth.accessToken);
  const [checking, setChecking]  = useState(!accessToken);

  useEffect(() => {
    // If we already have an access token (e.g. navigating between pages),
    // skip the network call.
    if (accessToken) {
      setChecking(false);
      return;
    }

    let cancelled = false;

    async function tryRefresh() {
      try {
        const res = await fetch(`${env.apiUrl}/auth/refresh`, {
          method:      'POST',
          credentials: 'include', // sends the httpOnly refresh cookie
        });

        if (!res.ok) throw new Error('refresh failed');

        const json = await res.json() as { data?: { accessToken?: string } };
        const token = json.data?.accessToken;
        if (!token) throw new Error('no token in response');

        // Fetch the current user with the new token
        const meRes = await fetch(`${env.apiUrl}/auth/me`, {
          headers: { Authorization: `Bearer ${token}` },
          credentials: 'include',
        });
        const meJson = await meRes.json() as {
          data?: { id: string; name: string; email: string; timezone: string; role: string };
        };

        if (!cancelled && meJson.data) {
          dispatch(setAuth({ accessToken: token, user: meJson.data }));
        } else if (!cancelled) {
          dispatch(clearAuth());
          router.replace('/login');
        }
      } catch {
        if (!cancelled) {
          dispatch(clearAuth());
          router.replace('/login');
        }
      } finally {
        if (!cancelled) setChecking(false);
      }
    }

    void tryRefresh();
    return () => { cancelled = true; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // ^ intentionally empty — we only want this to run once on mount

  if (checking) {
    return (
      <div
        style={{
          display:         'flex',
          alignItems:      'center',
          justifyContent:  'center',
          height:          '100vh',
          backgroundColor: 'var(--background)',
        }}
      >
        <span style={{ color: 'var(--muted-foreground)', fontSize: 13 }}>
          Loading…
        </span>
      </div>
    );
  }

  if (!accessToken) return null;
  return <>{children}</>;
}
