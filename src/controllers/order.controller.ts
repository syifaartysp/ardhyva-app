import { Request, Response } from 'express';
import { pool } from '../config/db';

export async function createOrder(req: Request, res: Response): Promise<void> {
  const authReq = req as any; // Type casting untuk menghindari error TypeScript pada req.user
  const { customer_name, phone, address, payment_method, items } = authReq.body as {
    customer_name?: string; phone?: string; address?: string; payment_method?: string;
    items?: Array<{ product_id: number; quantity: number }>;
  };
  
  if (!customer_name || !phone || !address || !items?.length || !authReq.user) {
    res.status(400).json({ message: 'Data pesanan belum lengkap.' });
    return;
  }

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    let total = 0;
    const selected: Array<{ id: number; name: string; price: number; quantity: number }> = [];

    for (const item of items) {
      const [productRows]: any = await connection.query(
        'SELECT id, name, price, stock FROM products WHERE id = ? AND is_active = TRUE FOR UPDATE', 
        [item.product_id]
      );
      
      if (!productRows || productRows.length === 0) {
        throw new Error(`Produk ID ${item.product_id} tidak ditemukan.`);
      }
      
      const p = productRows[0];
      if (item.quantity < 1 || p.stock < item.quantity) {
        throw new Error(`Stok ${p.name} tidak mencukupi.`);
      }
      
      const price = Number(p.price);
      total += price * item.quantity;
      selected.push({ id: p.id, name: p.name, price, quantity: item.quantity });
      
      await connection.query(
        'UPDATE products SET stock = stock - ? WHERE id = ?', 
        [item.quantity, p.id]
      );
    }

    const [orderResult]: any = await connection.query(
      'INSERT INTO orders(user_id, customer_name, phone, address, payment_method, total) VALUES(?, ?, ?, ?, ?, ?)',
      [authReq.user.id, customer_name, phone, address, payment_method || 'COD', total]
    );

    const orderId = orderResult.insertId;

    for (const item of selected) {
      await connection.query(
        'INSERT INTO order_items(order_id, product_id, product_name, quantity, unit_price, subtotal) VALUES(?, ?, ?, ?, ?, ?)',
        [orderId, item.id, item.name, item.quantity, item.price, item.price * item.quantity]
      );
    }

    await connection.commit();

    const [newOrderRows]: any = await connection.query(
      'SELECT * FROM orders WHERE id = ?', 
      [orderId]
    );

    res.status(201).json({ message: 'Pesanan berhasil dibuat.', data: newOrderRows[0] });
  } catch (error: any) {
    await connection.rollback();
    res.status(400).json({ message: error instanceof Error ? error.message : 'Pesanan gagal dibuat.' });
  } finally {
    connection.release();
  }
}

export async function getMyOrders(req: Request, res: Response): Promise<void> {
  try {
    const authReq = req as any;
    const [rows]: any = await pool.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC', 
      [authReq.user?.id]
    );
    res.json({ data: rows });
  } catch (error) {
    console.error('Error getMyOrders:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
}