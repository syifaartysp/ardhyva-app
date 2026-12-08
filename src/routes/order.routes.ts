import { Router } from 'express';
import { createOrder, getMyOrders } from '../controllers/order.controller';
import { authenticate } from '../middleware/auth';

const router = Router();

// Tambahkan "as any" untuk mengatasi error tipe data TypeScript
router.post('/', authenticate as any, createOrder as any);
router.get('/my', authenticate as any, getMyOrders as any);

export default router;