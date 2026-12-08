import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

type TokenPayload = { id: number; email: string; role: 'customer' | 'admin' };

export interface AuthRequest extends Request {
  user: TokenPayload
}

export function authenticate(req: AuthRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Token tidak ditemukan.' });
    return;
  }
  try {
    req.user = jwt.verify(header.slice(7), process.env.JWT_SECRET as string) as TokenPayload;
    next();
  } catch {
    res.status(401).json({ message: 'Token tidak valid atau kedaluwarsa.' });
  }
}

export function adminOnly(req: AuthRequest, res: Response, next: NextFunction): void {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ message: 'Akses khusus admin.' });
    return;
  }
  next();
}
