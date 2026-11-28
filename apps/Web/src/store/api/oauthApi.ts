import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../baseQuery';

export const oauthApi = createApi({
  reducerPath: 'oauthApi',
  baseQuery:   baseQueryWithReauth,
  endpoints:   (builder) => ({
    /** Step 1: get the Google consent URL (authenticated AJAX, token auto-attached) */
    startGoogleOAuth: builder.mutation<{ success: boolean; data: { authUrl: string } }, string>({
      query: (channelId) => ({
        url:    '/oauth/google/session',
        method: 'POST',
        body:   { channelId },
      }),
    }),
    /** Disconnect a channel's platform account */
    disconnectOAuth: builder.mutation<{ success: boolean; data: null }, string>({
      query: (channelId) => ({
        url:    `/oauth/${channelId}`,
        method: 'DELETE',
      }),
    }),
  }),
});

export const { useStartGoogleOAuthMutation, useDisconnectOAuthMutation } = oauthApi;
