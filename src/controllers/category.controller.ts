import { Request, Response } from 'express';
import { pool } from '../config/db';

export async function getCategories(_req: Request, res: Response): Promise<void> {
  try {
    // MySQL mengembalikan array [rows, fields], destructuring [rows] langsung diambil
    const [rows]: any = await pool.query('SELECT * FROM categories ORDER BY kind, name');
    res.json({ data: rows });
  } catch (error) {
    console.error('Error getCategories:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  try {
    const { name, kind, description } = req.body as { name?: string; kind?: string; description?: string };
    
    if (!name || !kind || !['food', 'drinks'].includes(kind)) {
      res.status(400).json({ message: 'Nama dan kind (food/drinks) wajib diisi.' });
      return;
    }

    // Menggunakan placeholder ? khas MySQL
    const [result]: any = await pool.query(
      'INSERT INTO categories (name, kind, description) VALUES (?, ?, ?)',
      [name, kind, description || null]
    );

    // Ambil data kategori yang baru saja dibuat menggunakan insertId
    const insertId = result.insertId;
    const [newCategoryRows]: any = await pool.query('SELECT * FROM categories WHERE id = ?', [insertId]);

    res.status(201).json({ message: 'Kategori dibuat.', data: newCategoryRows[0] });
  } catch (error: any) {
    console.error('Error createCategory:', error);
    
    // Penanganan error jika nama kategori duplikat (UNIQUE constraint)
    if (error.code === 'ER_DUP_ENTRY') {
      res.status(400).json({ message: 'Kategori dengan nama dan jenis tersebut sudah ada.' });
      return;
    }
    
    res.status(500).json({ message: 'Internal server error' });
  }
}