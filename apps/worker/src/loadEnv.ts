/**
 * Loads the root .env file explicitly.
 * Must be the very first import in index.ts.
 */
import { config } from 'dotenv';
import { resolve } from 'path';

// __dirname is apps/worker/src — root .env is three levels up
config({ path: resolve(__dirname, '../../../.env') });
