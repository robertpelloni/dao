import jwt from 'jsonwebtoken';

// In production, these MUST be set via environment variables — enforced below.
// The dev fallbacks are deliberately known values so a dev daemon's tokens are
// reproducible across restarts; they are FORGEABLE and must never reach prod.
const DEV_JWT_SECRET = 'dev-secret-do-not-use-in-production';
const DEV_JWT_REFRESH_SECRET = 'dev-refresh-secret-do-not-use-in-production';

const JWT_SECRET = process.env.JWT_SECRET || DEV_JWT_SECRET;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || DEV_JWT_REFRESH_SECRET;

// PRODUCTION GUARD (Phase 11 hardening): silently signing production tokens
// with a publicly-known dev secret means ANYONE can forge an Authorization
// header — the whole auth layer becomes theater. The comment "MUST be set"
// used to be the only enforcement. Throw at module load so the server refuses
// to boot with forgeable tokens (tests/dev are unaffected).
if (process.env.NODE_ENV === 'production') {
  const missing: string[] = [];
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET === DEV_JWT_SECRET) missing.push('JWT_SECRET');
  if (!process.env.JWT_REFRESH_SECRET || process.env.JWT_REFRESH_SECRET === DEV_JWT_REFRESH_SECRET) missing.push('JWT_REFRESH_SECRET');
  if (missing.length > 0) {
    throw new Error(
      `[FATAL] Production startup refused: ${missing.join(', ')} must be set to a strong unique value. ` +
      'The built-in dev fallbacks are public and would make every token forgeable.'
    );
  }
}

export interface TokenPayload {
  userId: string;
  role?: string;
}

/**
 * Signs an access JWT for a given user ID.
 */
export function signToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '15m' }); // Short-lived access token
}

/**
 * Signs a refresh JWT for a given user ID.
 */
export function signRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' }); // Long-lived refresh token
}

/**
 * Verifies an access JWT and returns the payload.
 */
export function verifyToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (err: any) {
    throw new Error(err.name === 'TokenExpiredError' ? 'Token expired' : 'Invalid token');
  }
}

/**
 * Verifies a refresh JWT and returns the payload.
 */
export function verifyRefreshToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, JWT_REFRESH_SECRET) as TokenPayload;
  } catch (err: any) {
    throw new Error(err.name === 'TokenExpiredError' ? 'Refresh token expired' : 'Invalid refresh token');
  }
}
