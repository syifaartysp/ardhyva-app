import { Router } from 'express';
import { createCategory, getCategories } from '../controllers/category.controller';
import { authenticate, adminOnly } from '../middleware/auth';

const router = Router();

router.get('/', getCategories);

// Tambahkan "as any" untuk melewati konflik tipe data TypeScript pada Express Router
router.post('/', authenticate as any, adminOnly as any, createCategory as any);

export default router;