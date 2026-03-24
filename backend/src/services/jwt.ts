import jwt from 'jsonwebtoken';

export class JWTService {
  static generateAccessToken(userId: string): string {
    return jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET!, { expiresIn: '15m' });
  }

  static generateRefreshToken(userId: string): string {
    return jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET!, { expiresIn: '7d' });
  }

  static verifyRefreshToken(token: string): { userId: string } | null {
    try {
      return jwt.verify(token, process.env.JWT_REFRESH_SECRET!) as { userId: string };
    } catch {
      return null;
    }
  }
}