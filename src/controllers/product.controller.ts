import { Request, Response } from 'express';
import { pool } from '../config/db';

function extractUploadedImageUrl(file?: Express.Multer.File): string | null {
  if (!file) return null;
  const f = file as Express.Multer.File & {
    path?: string;
    secure_url?: string;
    url?: string;
  };
  return f.path || f.secure_url || f.url || null;
}

export async function getProducts(req: Request, res: Response): Promise<void> {
  try {
    const { kind, flavor, category_id, search, sort } = req.query;
    const values: unknown[] = [];
    const where: string[] = ['is_active = TRUE'];

    if (kind) {
      where.push('kind = ?');
      values.push(kind);
    }
    if (flavor) {
      where.push('flavor = ?');
      values.push(flavor);
    }
    if (category_id) {
      where.push('category_id = ?');
      values.push(Number(category_id));
    }
    if (search) {
      where.push('(name LIKE ? OR description LIKE ?)');
      values.push(`%${String(search)}%`);
      values.push(`%${String(search)}%`);
    }

    let order = 'created_at DESC';
    if (sort === 'low') order = 'price ASC';
    if (sort === 'high') order = 'price DESC';
    if (sort === 'rating') order = 'rating DESC';

    const [rows] = await pool.query(
      `SELECT * FROM products WHERE ${where.join(' AND ')} ORDER BY ${order}`,
      values
    );
    res.json({ data: rows });
  } catch (error) {
    console.error('Error getProducts:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function createProduct(req: Request, res: Response): Promise<void> {
  try {
    const {
      name,
      kind,
      category_id,
      flavor,
      price,
      stock,
      description,
      weight,
      portion,
      ingredients,
    } = req.body;

    if (!name || !kind || !price || !['food', 'drinks'].includes(String(kind))) {
      res.status(400).json({ message: 'Nama, jenis, dan harga produk wajib diisi.' });
      return;
    }

    const imageUrl = extractUploadedImageUrl(req.file);

    const [result]: any = await pool.query(
      `INSERT INTO products(name, kind, category_id, flavor, price, stock, description, weight, portion, ingredients, image_url)
       VALUES(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name,
        kind,
        category_id || null,
        flavor || null,
        price,
        stock ?? 0,
        description || null,
        weight || null,
        portion || null,
        ingredients || null,
        imageUrl,
      ]
    );

    res.status(201).json({
      message: 'Produk berhasil ditambahkan.',
      data: {
        id: result.insertId,
        name,
        kind,
        price,
        weight,
        portion,
        ingredients,
        image_url: imageUrl,
      },
    });
  } catch (error) {
    console.error('Error createProduct:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function updateProduct(req: Request, res: Response): Promise<void> {
  try {
    const id = Number(req.params.id);
    const {
      name,
      kind,
      category_id,
      flavor,
      price,
      stock,
      description,
      weight,
      portion,
      ingredients,
      is_active,
    } = req.body;

    const imageUrl = extractUploadedImageUrl(req.file);

    if (imageUrl) {
      await pool.query(
        `UPDATE products SET
         name = COALESCE(?, name),
         kind = COALESCE(?, kind),
         category_id = COALESCE(?, category_id),
         flavor = COALESCE(?, flavor),
         price = COALESCE(?, price),
         stock = COALESCE(?, stock),
         description = COALESCE(?, description),
         weight = COALESCE(?, weight),
         portion = COALESCE(?, portion),
         ingredients = COALESCE(?, ingredients),
         is_active = COALESCE(?, is_active),
         image_url = ?,
         updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          name,
          kind,
          category_id || null,
          flavor || null,
          price,
          stock,
          description,
          weight,
          portion,
          ingredients,
          is_active,
          imageUrl,
          id,
        ]
      );
    } else {
      await pool.query(
        `UPDATE products SET
         name = COALESCE(?, name),
         kind = COALESCE(?, kind),
         category_id = COALESCE(?, category_id),
         flavor = COALESCE(?, flavor),
         price = COALESCE(?, price),
         stock = COALESCE(?, stock),
         description = COALESCE(?, description),
         weight = COALESCE(?, weight),
         portion = COALESCE(?, portion),
         ingredients = COALESCE(?, ingredients),
         is_active = COALESCE(?, is_active),
         updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          name,
          kind,
          category_id || null,
          flavor || null,
          price,
          stock,
          description,
          weight,
          portion,
          ingredients,
          is_active,
          id,
        ]
      );
    }

    const [check]: any = await pool.query('SELECT * FROM products WHERE id = ?', [id]);
    if (check.length === 0) {
      res.status(404).json({ message: 'Produk tidak ditemukan.' });
      return;
    }

    res.json({ message: 'Produk berhasil diperbarui.', data: check[0] });
  } catch (error) {
    console.error('Error updateProduct:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export async function deleteProduct(req: Request, res: Response): Promise<void> {
  try {
    const [result]: any = await pool.query(
      'UPDATE products SET is_active = FALSE, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [Number(req.params.id)]
    );

    if (result.affectedRows === 0) {
      res.status(404).json({ message: 'Produk tidak ditemukan.' });
      return;
    }
    res.json({ message: 'Produk dinonaktifkan.' });
  } catch (error) {
    console.error('Error deleteProduct:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}