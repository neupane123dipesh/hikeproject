import jwt from 'jsonwebtoken';

export function signToken(userId) {
  return jwt.sign({ sub: String(userId) }, process.env.JWT_SECRET || 'development-only-secret-change-me', {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}
