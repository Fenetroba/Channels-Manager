/**
 * Client-side env — only NEXT_PUBLIC_* vars are available in the browser.
 */
export const env = {
  apiUrl: process.env['NEXT_PUBLIC_API_URL'] ?? 'http://localhost:4000/api',
  appUrl: process.env['NEXT_PUBLIC_APP_URL'] ?? 'http://localhost:3000',
} as const;
