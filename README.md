# Website Kasir Sederhana — Versi Full-Stack

Versi ini adalah pengembangan dari versi front-end murni (HTML/CSS/JS + localStorage) menjadi
**aplikasi full-stack** dengan backend dan database sungguhan, sesuai cabang teknologi:

- **Front End**: HTML, CSS, JavaScript murni (tanpa framework)
- **Back End**: Node.js + **Express** (REST API)
- **Database**: **SQLite** (lewat `better-sqlite3`) — file database lokal, tidak perlu instalasi server database terpisah

## Kenapa masih dianggap lengkap?

Dokumen rencana proyek aslinya secara sengaja membatasi versi MVP ke front-end + localStorage saja
(lihat bagian "Batasan versi pertama"). Versi ini adalah **pengembangan lanjutan** yang disebut di
bagian "Rencana pengembangan berikutnya": menambahkan database server & backend sungguhan.

## Struktur folder

```text
website-kasir-fullstack/
├── package.json
├── server.js              # entry point Express
├── db/
│   └── database.js        # koneksi & skema SQLite (db/kasir.db dibuat otomatis)
├── routes/
│   ├── products.js        # REST API produk (CRUD)
│   ├── transactions.js    # REST API transaksi (checkout + riwayat)
│   └── settings.js        # REST API pengaturan toko
└── public/                # frontend statis, disajikan oleh Express
    ├── index.html
    ├── css/style.css
    └── js/
        ├── api.js         # klien fetch() ke REST API
        ├── products.js
        ├── cart.js
        ├── transactions.js
        └── app.js
```

## Cara menjalankan (di VS Code)

1. Buka folder ini di VS Code.
2. Buka terminal (`Terminal > New Terminal`), lalu jalankan:
   ```bash
   npm install
   npm start
   ```
3. Buka browser ke **http://localhost:3000**

Database SQLite (`db/kasir.db`) akan **dibuat otomatis** saat pertama kali server dijalankan,
lengkap dengan 5 produk contoh agar langsung bisa dicoba.

> Butuh Node.js versi 18 ke atas. Cek dengan `node -v`. Jika belum ada, unduh di https://nodejs.org

## REST API

| Method | Endpoint                     | Keterangan                              |
|--------|-------------------------------|------------------------------------------|
| GET    | `/api/products`               | Daftar semua produk                      |
| POST   | `/api/products`                | Tambah produk baru                       |
| PUT    | `/api/products/:id`            | Ubah produk                              |
| DELETE | `/api/products/:id`            | Hapus produk                             |
| GET    | `/api/transactions`            | Daftar semua transaksi                   |
| POST   | `/api/transactions/checkout`   | Selesaikan transaksi (server menghitung ulang, kurangi stok, simpan pelanggan/metode) |
| GET    | `/api/settings`                | Ambil pengaturan toko                    |
| PUT    | `/api/settings`                | Ubah pengaturan toko                     |

Semua perhitungan harga, validasi stok, dan pengurangan kembalian dihitung ulang **di server**
(bukan dipercaya dari input klien), supaya data tetap konsisten meski ada banyak kasir/perangkat
yang mengakses server yang sama di jaringan lokal yang sama.

## Perbedaan dari versi front-end murni

| Aspek | Versi front-end (localStorage) | Versi full-stack |
|---|---|---|
| Penyimpanan | Browser pengguna saja | Database SQLite di server |
| Bisa dipakai banyak perangkat? | Tidak | Ya, selama terhubung ke server yang sama |
| Validasi | Hanya di klien | Di klien (cepat) **dan** di server (sumber kebenaran) |
| Perlu dijalankan lewat | Buka file langsung | `npm install && npm start`, lalu buka `http://localhost:3000` |

## Fitur versi POS Refresh

Versi terbaru menambahkan dashboard operasional dengan indikator transaksi, pendapatan, jumlah produk, produk terlaris, dan stok menipis. Katalog transaksi sekarang menampilkan gambar produk, status stok, pencarian, serta filter kategori. Checkout mendukung nama pelanggan dan metode pembayaran **Tunai, QRIS, Transfer, dan Debit**, lalu mencetak nota yang memuat informasi tersebut.

Halaman Produk menyediakan CRUD lengkap dengan URL gambar katalog. Halaman Riwayat menyediakan pencarian transaksi berdasarkan nomor atau pelanggan, tombol buka nota, dan **Export CSV** untuk laporan sederhana. Database lama tetap kompatibel karena server menjalankan migrasi ringan untuk kolom pelanggan dan mengisi gambar demo yang masih kosong.

## Keterbatasan yang masih ada

- Belum ada login atau autentikasi multi-pengguna.
- Belum ada diskon, pajak, dan laporan keuangan periodik.
- Database masih lokal di satu komputer/server (belum di-hosting online).

## Pengembangan berikutnya

- Login pengguna & peran (admin/kasir)
- Hosting database online agar bisa diakses dari mana saja
- Diskon, pajak, dan laporan pendapatan periodik
- Upload gambar produk langsung dari aplikasi
- Backup dan restore database otomatis
