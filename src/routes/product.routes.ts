import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import { 
  getProducts, 
  createProduct, 
  updateProduct, 
  deleteProduct 
} from '../controllers/product.controller';
// Import middleware auth jika sudah ada (misal: verifikasi token admin)
// import { verifyToken, isAdmin } from '../middleware/auth';

const router = Router();

// Konfigurasi penyimpanan file lokal menggunakan Multer
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/'); // Pastikan folder 'uploads' sudah dibuat di root project backend-mu
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// Rute Produk
router.get('/', getProducts);

// Gunakan upload.single('image') agar form-data (termasuk file gambar) terbaca dengan aman
router.post('/', upload.single('image'), createProduct); 
router.put('/:id', upload.single('image'), updateProduct);
router.delete('/:id', deleteProduct);

export default router;