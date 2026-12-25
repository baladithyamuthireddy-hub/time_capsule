import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:5173'),
  NASA_API_KEY: z.string().trim().min(1).default('DEMO_KEY'),
  WIKIMEDIA_USER_AGENT: z
    .string()
    .trim()
    .min(5)
    .default('TimeCapsuleApp/0.3 (https://github.com/time-capsule; contact@timecapsule.local)'),
  EXTERNAL_API_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(8000),
  CACHE_TTL_HISTORICAL_MS: z.coerce.number().int().min(1000).default(86_400_000),
  CACHE_TTL_RECENT_MS: z.coerce.number().int().min(1000).default(900_000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error(
    'Invalid server environment configuration:',
    z.flattenError(parsed.error).fieldErrors,
  );
  process.exit(1);
}

const allowedOrigins = parsed.data.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter((origin) => origin.length > 0);

if (parsed.data.NODE_ENV === 'production') {
  if (allowedOrigins.some((origin) => origin.includes('localhost'))) {
    console.warn('WARN: CORS_ORIGIN includes localhost in production.');
  }
  if (parsed.data.NASA_API_KEY === 'DEMO_KEY') {
    console.warn('WARN: NASA_API_KEY is using DEMO_KEY in production (low hourly rate limit).');
  }
}

export const env = {
  port: parsed.data.PORT,
  nodeEnv: parsed.data.NODE_ENV,
  allowedOrigins,
  nasaApiKey: parsed.data.NASA_API_KEY,
  wikimediaUserAgent: parsed.data.WIKIMEDIA_USER_AGENT,
  externalApiTimeoutMs: parsed.data.EXTERNAL_API_TIMEOUT_MS,
  cacheTtlHistoricalMs: parsed.data.CACHE_TTL_HISTORICAL_MS,
  cacheTtlRecentMs: parsed.data.CACHE_TTL_RECENT_MS,
} as const;
