# Ardhiva Food & Drinks — REST API (TypeScript)

Backend REST API menggunakan **Node.js + Express + TypeScript + PostgreSQL**.

## Fitur
- Register dan login dengan password hash bcrypt serta JWT.
- CRUD kategori (lihat kategori untuk publik; tambah kategori untuk admin).
- CRUD produk (tambah, lihat, ubah, nonaktifkan) dengan filter jenis, rasa, kategori, pencarian, dan sorting harga/rating.
- Upload gambar produk melalui Multer ke folder lokal `uploads/`.
- Membuat pesanan dengan transaksi PostgreSQL dan pengurangan stok.
- Melihat pesanan milik user yang sedang login.

## Instalasi
1. Pastikan Node.js dan PostgreSQL sudah terpasang.
2. Buat database bernama `ardhiva_food_drinks` di PostgreSQL.
3. Jalankan `database/schema.sql` pada database tersebut. Jalankan `database/seed.sql` jika ingin memasukkan data contoh.
4. Salin `.env.example` menjadi `.env`, lalu sesuaikan `DATABASE_URL` dan `JWT_SECRET`.
5. Jalankan:

```bash
npm install
npm run dev
```

Build dan jalankan versi hasil compile:

```bash
npm run build
npm start
```

Server berjalan pada `http://localhost:4000`.

## Endpoint
| Method | Endpoint | Keterangan |
|---|---|---|
| GET | `/api/health` | Cek server dan database |
| POST | `/api/auth/register` | Registrasi user |
| POST | `/api/auth/login` | Login dan mendapatkan JWT |
| GET | `/api/categories` | Daftar kategori |
| POST | `/api/categories` | Tambah kategori (admin) |
| GET | `/api/products` | Daftar produk + filter |
| POST | `/api/products` | Tambah produk (admin, multipart/form-data) |
| PUT | `/api/products/:id` | Ubah produk (admin) |
| DELETE | `/api/products/:id` | Nonaktifkan produk (admin) |
| POST | `/api/orders` | Buat pesanan (login) |
| GET | `/api/orders/my` | Pesanan user login |

Untuk endpoint admin, login menggunakan user dengan kolom `role='admin'` dan kirim header `Authorization: Bearer <token>`.

## Catatan
- Upload gambar saat ini disimpan secara lokal di `uploads/`. Jika dokumen tugas mewajibkan Cloudinary, bagian upload perlu diganti ke Cloudinary SDK.
- Kode sumber backend seluruhnya menggunakan file `.ts`; TypeScript dikompilasi ke folder `dist/`.
- Belum dijalankan terhadap database milikmu, jadi sesuaikan kredensial PostgreSQL dan uji endpoint melalui Postman.
