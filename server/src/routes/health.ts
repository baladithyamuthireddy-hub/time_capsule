import { Router } from 'express';
import { env } from '../config/env.js';

export interface HealthResponse {
  status: 'ok';
  service: string;
  version: string;
  stage: number;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
}

const startedAt = Date.now();
export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const payload: HealthResponse = {
    status: 'ok',
    service: 'time-capsule-api',
    version: '1.3.0',
    stage: 9,
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor((Date.now() - startedAt) / 1000),
  };

  res.status(200).json(payload);
});
