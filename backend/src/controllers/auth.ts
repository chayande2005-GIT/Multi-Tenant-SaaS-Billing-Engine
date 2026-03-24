import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { AuthRequest } from '../types';
import prisma from '../database';
import { JWTService } from '../services/jwt';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export class AuthController {
  static async login(req: Request, res: Response) {
    try {
      const { email, password } = loginSchema.parse(req.body);

      const user = await prisma.user.findUnique({ where: { email } });
      if (!user) {
        return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
      }

      const isValidPassword = await bcrypt.compare(password, user.password_hash);
      if (!isValidPassword) {
        return res.status(401).json({ code: 'INVALID_CREDENTIALS', message: 'Invalid email or password' });
      }

      const accessToken = JWTService.generateAccessToken(user.id);
      const refreshToken = JWTService.generateRefreshToken(user.id);

      res.cookie('refreshToken', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      });

      res.json({
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ code: 'INVALID_INPUT', fields: error.flatten().fieldErrors });
      }
      res.status(500).json({ code: 'ERROR', message: 'Login failed' });
    }
  }

  static async refresh(req: Request, res: Response) {
    try {
      const refreshToken = req.cookies.refreshToken;
      if (!refreshToken) {
        return res.status(401).json({ code: 'NO_REFRESH_TOKEN', message: 'Refresh token required' });
      }

      const decoded = JWTService.verifyRefreshToken(refreshToken);
      if (!decoded) {
        return res.status(401).json({ code: 'INVALID_REFRESH_TOKEN', message: 'Invalid refresh token' });
      }

      const user = await prisma.user.findUnique({ where: { id: decoded.userId } });
      if (!user) {
        return res.status(401).json({ code: 'USER_NOT_FOUND', message: 'User not found' });
      }

      const newAccessToken = JWTService.generateAccessToken(user.id);
      const newRefreshToken = JWTService.generateRefreshToken(user.id);

      res.cookie('refreshToken', newRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      res.json({ accessToken: newAccessToken });
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Refresh failed' });
    }
  }

  static async logout(req: AuthRequest, res: Response) {
    try {
      res.clearCookie('refreshToken', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
      });
      res.json({ message: 'Logged out successfully' });
    } catch (error) {
      res.status(500).json({ code: 'ERROR', message: 'Logout failed' });
    }
  }
}