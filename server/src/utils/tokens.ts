import jwt from 'jsonwebtoken';
import config from '../config/environment';
import type { PublicUser } from '../types/models';

export interface TokenPayload extends jwt.JwtPayload {
  sub: string;
  role: PublicUser['role'];
}

/** JWT with the user id (sub) and role. Signed with JWT_SECRET; expires after JWT_EXPIRES_IN. */
export function signToken(user: Pick<PublicUser, 'id' | 'role'>): string {
  return jwt.sign({ sub: String(user.id), role: user.role }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn as jwt.SignOptions['expiresIn'],
    algorithm: 'HS256',
  });
}

/** Throws jsonwebtoken's errors (TokenExpiredError, JsonWebTokenError) for bad tokens. */
export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, config.jwt.secret, { algorithms: ['HS256'] }) as TokenPayload;
}
