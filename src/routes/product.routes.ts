import { Router } from 'express';
import {
  getProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} from '../controllers/product.controller';
import { uploadProductImage } from '../middleware/upload';

const router = Router();

router.get('/', getProducts);
router.post('/', uploadProductImage, createProduct);
router.put('/:id', uploadProductImage, updateProduct);
router.delete('/:id', deleteProduct);

export default router;