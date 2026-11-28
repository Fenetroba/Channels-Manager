/**
 * Loads the root .env file explicitly.
 * Must be the very first import in server.ts.
 * Uses dotenv with a path resolved relative to this file so it works
 * regardless of the working directory pnpm uses when running the script.
 */
import { config } from 'dotenv';
import { resolve } from 'path';

// __dirname is apps/api/src — root .env is three levels up
config({ path: resolve(__dirname, '../../../.env') });
