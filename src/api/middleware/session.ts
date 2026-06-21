import { createHmac, timingSafeEqual } from 'crypto';
import { env } from '../../config/env.js';

type SessionPayload = {
  telegramId: number;
  exp: number; // unix timestamp
};

export function createSessionToken(telegramId: number, ttlSeconds = 60 * 60 * 24 * 30): string {
  const payload: SessionPayload = {
    telegramId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = createHmac('sha256', env.SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

export function parseSessionToken(token: string): SessionPayload | null {
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;

  const expectedSig = createHmac('sha256', env.SESSION_SECRET).update(encoded).digest('base64url');

  try {
    if (!timingSafeEqual(Buffer.from(sig), Buffer.from(expectedSig))) return null;
  } catch {
    return null;
  }

  let payload: SessionPayload;
  try {
    payload = JSON.parse(Buffer.from(encoded, 'base64url').toString());
  } catch {
    return null;
  }

  if (Date.now() / 1000 > payload.exp) return null;

  return payload;
}
