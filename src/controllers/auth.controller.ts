import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { pool } from '../config/db';

// REGISTER
export async function register(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { name, email, password } = req.body as {
      name?: string;
      email?: string;
      password?: string;
    };

    if (!name || !email || !password) {
      res.status(400).json({
        message: 'Nama, email, dan password wajib diisi.',
      });
      return;
    }

    if (password.length < 6) {
      res.status(400).json({
        message: 'Password minimal 6 karakter.',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [existingUsers]: any = await pool.query(
      'SELECT id FROM users WHERE email = ?',
      [normalizedEmail]
    );

    if (existingUsers.length > 0) {
      res.status(409).json({
        message: 'Email sudah terdaftar.',
      });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // Pertahankan aturan role registrasi yang sekarang
    const role = normalizedEmail.includes('admin')
      ? 'admin'
      : 'customer';

    await pool.query(
      `INSERT INTO users
       (name, email, password_hash, role)
       VALUES (?, ?, ?, ?)`,
      [name.trim(), normalizedEmail, passwordHash, role]
    );

    const [newUsers]: any = await pool.query(
      'SELECT id, name, email, role FROM users WHERE email = ?',
      [normalizedEmail]
    );

    res.status(201).json({
      message: 'Registrasi berhasil.',
      user: newUsers[0],
    });
  } catch (error) {
    console.error('Register Error:', error);

    res.status(500).json({
      message: 'Terjadi kesalahan saat registrasi.',
    });
  }
}

// LOGIN EMAIL & PASSWORD
export async function login(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { email, password } = req.body as {
      email?: string;
      password?: string;
    };

    if (!email || !password) {
      res.status(400).json({
        message: 'Email dan password wajib diisi.',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();

    const [rows]: any = await pool.query(
      `SELECT id, name, email, password_hash, role
       FROM users
       WHERE email = ?`,
      [normalizedEmail]
    );

    const user = rows[0];

    if (
      !user ||
      !user.password_hash ||
      !(await bcrypt.compare(password, user.password_hash))
    ) {
      res.status(401).json({
        message: 'Email atau password salah.',
      });
      return;
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      process.env.JWT_SECRET as string,
      {
        expiresIn: (process.env.JWT_EXPIRES_IN || '1d') as jwt.SignOptions['expiresIn'],
      }
    );

    res.json({
      message: 'Login berhasil.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Login Error:', error);

    res.status(500).json({
      message: 'Terjadi kesalahan saat login.',
    });
  }
}

// GOOGLE LOGIN
export async function googleLogin(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const { idToken } = req.body as {
      idToken?: string;
    };

    if (!idToken) {
      res.status(400).json({
        message: 'Google ID Token wajib dikirim.',
      });
      return;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
      res.status(500).json({
        message: 'Google Client ID belum dikonfigurasi.',
      });
      return;
    }

    const googleClient = new OAuth2Client(clientId);

    // Verifikasi token langsung kepada Google
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: clientId,
    });

    const payload = ticket.getPayload();

    if (
      !payload ||
      !payload.email ||
      payload.email_verified !== true
    ) {
      res.status(401).json({
        message: 'Akun Google tidak valid atau email belum terverifikasi.',
      });
      return;
    }

    const email = payload.email.toLowerCase();
    const name = payload.name || email.split('@')[0];

    // Cari akun berdasarkan email
    const [existingUsers]: any = await pool.query(
      `SELECT id, name, email, role
       FROM users
       WHERE email = ?`,
      [email]
    );

    let user = existingUsers[0];

    // Buat akun baru jika belum terdaftar
    if (!user) {
      await pool.query(
        `INSERT INTO users
         (name, email, password_hash, role)
         VALUES (?, ?, NULL, 'customer')`,
        [name, email]
      );

      const [newUsers]: any = await pool.query(
        `SELECT id, name, email, role
         FROM users
         WHERE email = ?`,
        [email]
      );

      user = newUsers[0];
    }

    // Terbitkan JWT Ardhyva
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      throw new Error('JWT_SECRET belum dikonfigurasi.');
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
      },
      jwtSecret,
      {
        expiresIn: (process.env.JWT_EXPIRES_IN || '1d') as jwt.SignOptions['expiresIn'],
      }
    );

    res.status(200).json({
      message: 'Google login berhasil.',
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Google Login Error:', error);

    res.status(401).json({
      message: 'Verifikasi akun Google gagal.',
    });
  }
}
