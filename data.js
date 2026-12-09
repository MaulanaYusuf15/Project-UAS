// ============================================================================
// data.js
// File ini berfungsi sebagai lapisan penyimpanan data (Database Lokal)
// menggunakan LocalStorage browser agar data tetap tersimpan meskipun
// halaman di-refresh atau berpindah antar halaman HTML.
// ============================================================================

// 1. OBJECT KONSTANTA:
// Menyimpan nama kunci (key) unik di LocalStorage agar tidak tertukar.
const STORAGE_KEYS = {
    PRODUK: 'nexakomp_produk_v3',       // Kunci untuk menyimpan daftar produk
    PENJUALAN: 'nexakomp_penjualan_v3', // Kunci untuk menyimpan riwayat transaksi
    LOG_STOK: 'nexakomp_log_stok_v3'    // Kunci untuk menyimpan log mutasi stok
};

// 2. ARRAY OF OBJECTS (Data Awal / Seed Produk):
// Berisi 6 object perlengkapan komputer beserta gambar di folder utama.
// Setiap object memiliki properti: id, sku, nama, kategori, hargaBeli, hargaJual, stok, stokMin, supplier, gambar.
const DEFAULT_PRODUK = [
    {
        id: 'PRD-001',
        sku: 'RAM-DDR4-8G',
        nama: 'RAM DDR4 8GB 3200MHz',
        kategori: 'RAM',
        hargaBeli: 720000,
        hargaJual: 890000,
        stok: 10,
        stokMin: 5,
        supplier: 'Distribusi Komputa Jaya',
        gambar: 'ram-ddr4.jpg'
    },
    {
        id: 'PRD-002',
        sku: 'SSD-NVME-512',
        nama: 'SSD 512GB',
        kategori: 'Storage',
        hargaBeli: 850000,
        hargaJual: 1055000,
        stok: 8,
        stokMin: 4,
        supplier: 'PT Sumber Teknologi',
        gambar: 'ssd-512gb.jpg'
    },
    {
        id: 'PRD-003',
        sku: 'VGA-RTX-5060',
        nama: 'VGA RTX 5060',
        kategori: 'VGA',
        hargaBeli: 9200000,
        hargaJual: 10500000,
        stok: 4,
        stokMin: 5,
        supplier: 'PT Visual Digital',
        gambar: 'vga-rtx5060.jpg'
    },
    {
        id: 'PRD-004',
        sku: 'KBD-MEC-01',
        nama: 'Keyboard Mechanical',
        kategori: 'Aksesoris',
        hargaBeli: 340000,
        hargaJual: 450000,
        stok: 5,
        stokMin: 5,
        supplier: 'PT Nusantara Periferal',
        gambar: 'keyboard.jpg'
    },
    {
        id: 'PRD-005',
        sku: 'MOU-GAM-01',
        nama: 'Mouse Gaming',
        kategori: 'Aksesoris',
        hargaBeli: 105000,
        hargaJual: 150000,
        stok: 12,
        stokMin: 5,
        supplier: 'PT Sumber Teknologi',
        gambar: 'mouse.jpg'
    },
    {
        id: 'PRD-006',
        sku: 'CPU-RYZ-5',
        nama: 'Processor Ryzen 5',
        kategori: 'Processor',
        hargaBeli: 1520000,
        hargaJual: 1800000,
        stok: 4,
        stokMin: 5,
        supplier: 'Distribusi Komputa Jaya',
        gambar: 'processor.jpg'
    }
];

// ARRAY OF OBJECTS: Data contoh transaksi penjualan awal agar laporan tidak kosong
const DEFAULT_PENJUALAN = [
    {
        id: 'INV-20261201-001',
        tanggal: '2026-12-01T10:15:00',
        pelanggan: 'Maulana Yusuf',
        metodeBayar: 'QRIS',
        diskonPersen: 0,
        subtotal: 600000,
        diskonNominal: 0,
        total: 600000,
        bayar: 600000,
        kembalian: 0,
        items: [
            { id: 'PRD-004', nama: 'Keyboard Mechanical', harga: 450000, qty: 1, subtotal: 450000 },
            { id: 'PRD-005', nama: 'Mouse Gaming', harga: 150000, qty: 1, subtotal: 150000 }
        ]
    },
    {
        id: 'INV-20261203-002',
        tanggal: '2026-12-03T14:40:00',
        pelanggan: 'Siti Aminah',
        metodeBayar: 'Transfer Bank',
        diskonPersen: 5,
        subtotal: 1945000,
        diskonNominal: 97250,
        total: 1847750,
        bayar: 1847750,
        kembalian: 0,
        items: [
            { id: 'PRD-001', nama: 'RAM DDR4 8GB 3200MHz', harga: 890000, qty: 1, subtotal: 890000 },
            { id: 'PRD-002', nama: 'SSD 512GB', harga: 1055000, qty: 1, subtotal: 1055000 }
        ]
    }
];

// ARRAY OF OBJECTS: Data contoh riwayat keluar/masuk stok awal
const DEFAULT_LOG_STOK = [
    {
        id: 'LOG-001',
        tanggal: '2026-12-01T09:00:00',
        produkId: 'PRD-005',
        namaProduk: 'Mouse Gaming',
        jenis: 'Stok Masuk',
        jumlah: 6,
        stokAkhir: 12,
        keterangan: 'Restock mingguan dari PT Sumber Teknologi'
    },
    {
        id: 'LOG-002',
        tanggal: '2026-12-03T14:40:00',
        produkId: 'PRD-002',
        namaProduk: 'SSD 512GB',
        jenis: 'Penjualan',
        jumlah: -1,
        stokAkhir: 8,
        keterangan: 'Terjual pada transaksi INV-20261203-002'
    }
];

// ============================================================================
// 3. FUNCTION LOCALSTORAGE: Mengisi, Membaca, dan Menyimpan Data
// ============================================================================

// Mengecek apakah LocalStorage sudah memiliki data.
// Jika belum ada (null), maka data default akan diisikan ke LocalStorage
// menggunakan JSON.stringify() untuk mengubah Array/Object menjadi teks JSON.
function initStorage() {
    if (!localStorage.getItem(STORAGE_KEYS.PRODUK)) {
        localStorage.setItem(STORAGE_KEYS.PRODUK, JSON.stringify(DEFAULT_PRODUK));
    }
    if (!localStorage.getItem(STORAGE_KEYS.PENJUALAN)) {
        localStorage.setItem(STORAGE_KEYS.PENJUALAN, JSON.stringify(DEFAULT_PENJUALAN));
    }
    if (!localStorage.getItem(STORAGE_KEYS.LOG_STOK)) {
        localStorage.setItem(STORAGE_KEYS.LOG_STOK, JSON.stringify(DEFAULT_LOG_STOK));
    }
}

// Mengambil daftar produk dari LocalStorage dan mengubahnya kembali menjadi Array
// menggunakan JSON.parse(). Jika kosong, kembalikan array kosong [].
function getProdukList() {
    initStorage();
    const list = JSON.parse(localStorage.getItem(STORAGE_KEYS.PRODUK)) || [];
    // Pastikan path gambar tidak memakai prefix folder images/
    return list.map(function (p) {
        if (p.gambar && p.gambar.indexOf('images/') === 0) {
            p.gambar = p.gambar.replace('images/', '');
        }
        return p;
    });
}

// Menyimpan array produk terbaru ke LocalStorage
function saveProdukList(list) {
    localStorage.setItem(STORAGE_KEYS.PRODUK, JSON.stringify(list));
}

// Mengambil daftar seluruh transaksi penjualan dari LocalStorage
function getPenjualanList() {
    initStorage();
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.PENJUALAN)) || [];
}

// Menyimpan array transaksi penjualan terbaru ke LocalStorage
function savePenjualanList(list) {
    localStorage.setItem(STORAGE_KEYS.PENJUALAN, JSON.stringify(list));
}

// Mengambil daftar riwayat mutasi stok dari LocalStorage
function getLogStokList() {
    initStorage();
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.LOG_STOK)) || [];
}

// Menambahkan 1 catatan mutasi stok baru di urutan paling atas (unshift)
function tambahLogStok(produkId, namaProduk, jenis, jumlah, stokAkhir, keterangan) {
    const logs = getLogStokList();
    logs.unshift({
        id: 'LOG-' + Date.now().toString().slice(-6), // ID unik dari timestamp
        tanggal: new Date().toISOString(),            // Waktu saat ini format ISO
        produkId: produkId,
        namaProduk: namaProduk,
        jenis: jenis,
        jumlah: jumlah,
        stokAkhir: stokAkhir,
        keterangan: keterangan
    });

    // Batasi maksimal 30 catatan terbaru agar LocalStorage tetap ringan
    if (logs.length > 30) {
        logs.pop(); // Hapus data paling lama (paling akhir)
    }
    localStorage.setItem(STORAGE_KEYS.LOG_STOK, JSON.stringify(logs));
}

// Mengembalikan seluruh data produk, penjualan, dan log stok ke data demo awal
function resetDataDemo() {
    localStorage.setItem(STORAGE_KEYS.PRODUK, JSON.stringify(DEFAULT_PRODUK));
    localStorage.setItem(STORAGE_KEYS.PENJUALAN, JSON.stringify(DEFAULT_PENJUALAN));
    localStorage.setItem(STORAGE_KEYS.LOG_STOK, JSON.stringify(DEFAULT_LOG_STOK));
}

// ============================================================================
// 4. FUNCTION HELPER, SELECTION (if/else), DAN LOOPING (for)
// ============================================================================

// Mengubah angka biasa menjadi format mata uang Rupiah (contoh: 150000 -> "Rp 150.000")
function formatRupiah(angka) {
    const nilai = Number(angka) || 0;
    return 'Rp ' + nilai.toLocaleString('id-ID');
}

// Mengubah string tanggal ISO menjadi format tanggal Indonesia (contoh: "08 Des 2026, 19.30")
function formatTanggal(isoString) {
    const date = new Date(isoString);
    return date.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// SELECTION (if / else if / else):
// Menentukan status ketersediaan barang (Habis, Stok Menipis, atau Tersedia)
// berdasarkan perbandingan jumlah stok saat ini dengan batas stok minimum (stokMin).
function getStatusStok(stok, stokMin) {
    if (stok <= 0) {
        // Kondisi 1: Stok kosong (0)
        return {
            kode: 'habis',
            label: 'Habis',
            badgeClass: 'badge-danger',
            barColor: '#ef4444',
            persen: 0
        };
    } else if (stok <= stokMin) {
        // Kondisi 2: Stok masih ada tapi kurang atau sama dengan batas minimum
        return {
            kode: 'menipis',
            label: 'Stok Menipis',
            badgeClass: 'badge-warning',
            barColor: '#f59e0b',
            persen: Math.min(100, Math.round((stok / (stokMin * 3)) * 100))
        };
    } else {
        // Kondisi 3: Stok aman (di atas batas minimum)
        return {
            kode: 'tersedia',
            label: 'Tersedia',
            badgeClass: 'badge-success',
            barColor: '#00aa5b',
            persen: Math.min(100, Math.round((stok / (stokMin * 3)) * 100))
        };
    }
}

// LOOPING (for):
// Mencari nomor ID produk terbesar yang sudah ada, lalu membuat ID baru (+1).
// Contoh: jika terakhir PRD-006, maka menghasilkan PRD-007.
function generateProdukId() {
    const list = getProdukList();
    let maxNum = 0;

    // Perulangan for untuk memeriksa setiap item di array list
    for (let i = 0; i < list.length; i++) {
        const nomor = parseInt(list[i].id.split('-')[1], 10);
        if (!isNaN(nomor) && nomor > maxNum) {
            maxNum = nomor;
        }
    }
    return 'PRD-' + String(maxNum + 1).padStart(3, '0');
}

// Membuat nomor invoice transaksi secara otomatis (format: INV-YYYYMMDD-XXX)
function generateInvoiceId() {
    const now = new Date();
    const tgl = now.getFullYear().toString() +
        String(now.getMonth() + 1).padStart(2, '0') +
        String(now.getDate()).padStart(2, '0');
    const acak = Math.floor(100 + Math.random() * 900); // Angka acak 3 digit (100-999)
    return `INV-${tgl}-${acak}`;
}
