import {
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import type { RootState } from './store';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000/api',
  credentials: 'include',
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth.accessToken;
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    // Bypass ngrok's browser warning interstitial in production tunnels
    headers.set('ngrok-skip-browser-warning', 'true');
    return headers;
  },
});

/**
 * On a 401 response, calls /auth/refresh once to get a new access token,
 * stores it in the auth slice, then retries the original request.
 * On a second 401 (refresh also failed), clears auth state.
 */
export const baseQueryWithReauth: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  let result = await rawBaseQuery(args, api, extraOptions);

  if (result.error?.status === 401) {
    const refreshResult = await rawBaseQuery(
      { url: '/auth/refresh', method: 'POST' },
      api,
      extraOptions,
    );

    if (refreshResult.data) {
      const { accessToken } = (
        refreshResult.data as { data: { accessToken: string } }
      ).data;
      const { setAccessToken } = await import('./slices/authSlice');
      api.dispatch(setAccessToken(accessToken));
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      const { clearAuth } = await import('./slices/authSlice');
      api.dispatch(clearAuth());
    }
  }

  return result;
};
