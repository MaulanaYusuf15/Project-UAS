// ============================================================================
// app.js
// File logika utama aplikasi MyStore yang mengatur:
// 1. Manipulasi DOM (Document Object Model)
// 2. EventListener (klik, submit, input, change)
// 3. Interaksi jQuery (efek animasi, live search/filter, menu mobile)
// 4. Validasi Form & Logika Bisnis (Inventaris, Stok, dan Kasir Penjualan)
// ============================================================================

// ============================================================================
// BAGIAN 1: FUNGSI UTILITAS UI (jQuery Toast, Modal, dan Validasi Error)
// ============================================================================

// Menampilkan notifikasi pesan singkat (toast) di pojok kanan bawah layar
// Parameter: pesan (teks yang ditampilkan), tipe ('success', 'error', 'warning', 'info')
function showToast(pesan, tipe = 'info') {
    // Cari elemen wadah toast menggunakan jQuery ($); jika belum ada, buat baru di body
    let $wadah = $('#toastContainer');
    if ($wadah.length === 0) {
        $wadah = $('<div id="toastContainer" class="toast-container"></div>').appendTo('body');
    }

    // Buat elemen div toast baru dalam keadaan tersembunyi (display:none)
    const $toast = $('<div class="toast ' + tipe + '" style="display:none;"></div>').text(pesan);
    $wadah.append($toast);

    // Efek jQuery: tampilkan perlahan (fadeIn 200ms), lalu hilangkan otomatis setelah 3 detik
    $toast.fadeIn(200);
    setTimeout(function () {
        $toast.fadeOut(300, function () {
            $(this).remove(); // Hapus elemen dari DOM setelah animasi selesai
        });
    }, 3000);
}

// Membuka pop-up modal berdasarkan ID dengan animasi jQuery fadeIn
function openModal(modalId) {
    $('#' + modalId).addClass('open').hide().fadeIn(180);
}

// Menutup pop-up modal berdasarkan ID dengan animasi jQuery fadeOut
function closeModal(modalId) {
    $('#' + modalId).fadeOut(150, function () {
        $(this).removeClass('open');
    });
}

// Menampilkan atau menghapus pesan error validasi pada input form tertentu
// Jika parameter 'pesan' ada isinya, input diberi border merah (class 'is-invalid')
function setFieldError(inputId, errorId, pesan) {
    const inputEl = document.getElementById(inputId);
    const errorEl = document.getElementById(errorId);
    if (!inputEl || !errorEl) return; // Hentikan jika elemen tidak ditemukan

    if (pesan) {
        inputEl.classList.add('is-invalid');
        errorEl.textContent = pesan;
        errorEl.classList.add('show');
    } else {
        inputEl.classList.remove('is-invalid');
        errorEl.textContent = '';
        errorEl.classList.remove('show');
    }
}

// ============================================================================
// BAGIAN 2: HALAMAN DASHBOARD (index.html)
// ============================================================================

// Fungsi inisialisasi yang dijalankan otomatis saat halaman index.html dibuka
function initDashboardPage() {
    renderDashboardKPI();       // Tampilkan 4 kartu ringkasan statistik
    renderMonitoringStok();     // Tampilkan tabel pemantauan ketersediaan barang
    renderStatistikKategori();  // Tampilkan grafik bar distribusi stok per kategori
    renderPenjualanTerbaru();   // Tampilkan 5 transaksi penjualan terbaru

    // jQuery Event (.on): jalankan renderMonitoringStok setiap kali user mengetik
    // di kolom pencarian atau mengganti dropdown status stok
    $('#filterMonitorSearch, #filterMonitorStatus').on('input change', function () {
        renderMonitoringStok();
    });

    // DOM EventListener: memproses form Quick Restock saat tombol "Simpan Restock" diklik
    const formRestock = document.getElementById('formQuickRestock');
    if (formRestock) {
        formRestock.addEventListener('submit', function (e) {
            e.preventDefault(); // Mencegah reload halaman bawaan form HTML

            // Ambil nilai ID produk, jumlah restock, dan keterangan dari input form
            const id = document.getElementById('restockProdukId').value;
            const jumlah = parseInt(document.getElementById('restockJumlah').value, 10);
            const ket = document.getElementById('restockKeterangan').value.trim();

            // Validasi: jumlah restock wajib angka lebih dari 0
            if (isNaN(jumlah) || jumlah <= 0) {
                setFieldError('restockJumlah', 'errRestockJumlah', 'Jumlah restock harus lebih dari 0.');
                return;
            }
            setFieldError('restockJumlah', 'errRestockJumlah', '');

            // Ambil daftar produk dari LocalStorage dan cari produk berdasarkan ID
            const produkList = getProdukList();
            const item = produkList.find(p => p.id === id);
            if (!item) return;

            // Tambahkan stok produk, simpan ke LocalStorage, dan catat ke log mutasi
            item.stok += jumlah;
            saveProdukList(produkList);
            tambahLogStok(item.id, item.nama, 'Stok Masuk', jumlah, item.stok, ket || 'Quick restock dari Dashboard');

            closeModal('modalQuickRestock');
            showToast('Stok ' + item.nama + ' bertambah +' + jumlah + ' unit.', 'success');

            // Render ulang tampilan dashboard agar angka KPI dan tabel langsung terupdate
            renderDashboardKPI();
            renderMonitoringStok();
            renderStatistikKategori();
        });
    }
}

// Menghitung dan menampilkan 4 kartu statistik (KPI) pada halaman Dashboard
function renderDashboardKPI() {
    const produkList = getProdukList();
    const penjualanList = getPenjualanList();

    let totalStok = 0;
    let countMenipis = 0;
    let countHabis = 0;

    // LOOPING (for): menghitung total seluruh stok unit dan jumlah barang kritis
    for (let i = 0; i < produkList.length; i++) {
        const p = produkList[i];
        totalStok += p.stok;

        // Panggil fungsi getStatusStok() dari data.js untuk cek status tiap barang
        const status = getStatusStok(p.stok, p.stokMin);
        if (status.kode === 'menipis') countMenipis++;
        if (status.kode === 'habis') countHabis++;
    }

    // LOOPING (forEach): menjumlahkan seluruh total nominal transaksi penjualan
    let totalPendapatan = 0;
    penjualanList.forEach(function (trx) {
        totalPendapatan += trx.total;
    });

    // Tampilkan hasil perhitungan ke elemen HTML (DOM)
    document.getElementById('kpiTotalProduk').textContent = produkList.length + ' Jenis';
    document.getElementById('kpiTotalStok').textContent = totalStok + ' Unit';
    document.getElementById('kpiTotalPenjualan').textContent = formatRupiah(totalPendapatan);
    document.getElementById('kpiJumlahTransaksi').textContent = penjualanList.length + ' transaksi tercatat';
    document.getElementById('kpiStokKritis').textContent = (countMenipis + countHabis) + ' Produk';
    document.getElementById('kpiStokKritisSub').textContent = countHabis + ' habis, ' + countMenipis + ' menipis';

    // Selection (if/else): tampilkan banner peringatan kuning jika ada produk habis/menipis
    const alertBanner = document.getElementById('lowStockAlert');
    const alertText = document.getElementById('lowStockAlertText');
    if (countMenipis + countHabis > 0) {
        alertText.textContent = 'Perhatian: Ada ' + countHabis + ' produk habis dan ' + countMenipis + ' produk stok menipis yang perlu segera di-restock.';
        alertBanner.classList.remove('hidden');
    } else {
        alertBanner.classList.add('hidden');
    }
}

// Merender tabel pemantauan ketersediaan barang berdasarkan pencarian & filter status
function renderMonitoringStok() {
    const tbody = document.getElementById('tbodyMonitorStok');
    if (!tbody) return;

    // Ambil kata kunci pencarian dan nilai filter status menggunakan jQuery .val()
    const keyword = ($('#filterMonitorSearch').val() || '').toLowerCase();
    const statusFilter = $('#filterMonitorStatus').val() || 'semua';
    const produkList = getProdukList();

    // Array.filter(): menyaring produk yang namanya/kategorinya cocok dengan pencarian
    const filtered = produkList.filter(function (p) {
        const cocokTeks = p.nama.toLowerCase().includes(keyword) ||
                          p.kategori.toLowerCase().includes(keyword);
        const status = getStatusStok(p.stok, p.stokMin);
        const cocokStatus = (statusFilter === 'semua') || (status.kode === statusFilter);
        return cocokTeks && cocokStatus;
    });

    // Jika hasil filter kosong, tampilkan pesan info
    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:1.5rem;color:#6b7280;">Tidak ada produk yang sesuai filter.</td></tr>';
        return;
    }

    // Susun baris HTML (<tr>) untuk setiap produk yang lolos filter
    let html = '';
    filtered.forEach(function (p) {
        const status = getStatusStok(p.stok, p.stokMin);
        const imgSrc = p.gambar || 'mouse.jpg';

        html += `
            <tr>
                <td>
                    <div class="product-cell">
                        <img src="${imgSrc}" alt="${p.nama}" class="product-thumb">
                        <strong>${p.nama}</strong>
                    </div>
                </td>
                <td><span class="badge badge-info">${p.kategori}</span></td>
                <td>
                    <strong>${p.stok} unit</strong>
                    <div class="stock-bar-wrap">
                        <div class="stock-bar-fill" style="width:${status.persen}%;background-color:${status.barColor};"></div>
                    </div>
                </td>
                <td><span class="badge ${status.badgeClass}">${status.label}</span></td>
                <td><strong>${formatRupiah(p.hargaJual)}</strong></td>
                <td>
                    <button type="button" class="btn btn-sm btn-primary" onclick="bukaQuickRestock('${p.id}')">+ Restock</button>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// Fungsi global untuk membuka modal Quick Restock sesuai ID produk yang diklik
window.bukaQuickRestock = function (produkId) {
    const item = getProdukList().find(p => p.id === produkId);
    if (!item) return;

    document.getElementById('restockProdukId').value = item.id;
    document.getElementById('restockNamaProduk').textContent = item.nama + ' (Stok saat ini: ' + item.stok + ' unit)';
    document.getElementById('restockJumlah').value = 5;
    document.getElementById('restockKeterangan').value = '';
    setFieldError('restockJumlah', 'errRestockJumlah', '');
    openModal('modalQuickRestock');
};

// Menghitung jumlah unit stok per kategori dan menampilkannya dalam bentuk progress bar
function renderStatistikKategori() {
    const container = document.getElementById('categoryStatsContainer');
    if (!container) return;

    const produkList = getProdukList();
    const mapKategori = {}; // Object untuk mengelompokkan total stok per nama kategori
    let totalUnit = 0;

    produkList.forEach(function (p) {
        mapKategori[p.kategori] = (mapKategori[p.kategori] || 0) + p.stok;
        totalUnit += p.stok;
    });

    // Ubah object menjadi array pasangan [kategori, jumlah] dan urutkan dari terbesar
    const entries = Object.entries(mapKategori).sort((a, b) => b[1] - a[1]);
    let html = '';

    entries.forEach(function ([kategori, jumlah]) {
        const persen = totalUnit > 0 ? Math.round((jumlah / totalUnit) * 100) : 0;
        html += `
            <div class="category-stat-item">
                <div class="category-stat-head">
                    <span>${kategori}</span>
                    <span>${jumlah} unit (${persen}%)</span>
                </div>
                <div class="progress-track">
                    <div class="progress-fill" style="width:${persen}%;"></div>
                </div>
            </div>
        `;
    });
    container.innerHTML = html;
}

// Menampilkan maksimal 5 transaksi penjualan terbaru di bagian bawah Dashboard
function renderPenjualanTerbaru() {
    const tbody = document.getElementById('tbodyRecentSales');
    if (!tbody) return;

    const penjualanList = getPenjualanList().slice(0, 5); // Ambil 5 data teratas
    if (penjualanList.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" class="text-center" style="color:#6b7280;">Belum ada transaksi.</td></tr>';
        return;
    }

    let html = '';
    penjualanList.forEach(function (trx) {
        html += `
            <tr>
                <td><strong>${trx.id}</strong></td>
                <td>${trx.pelanggan}</td>
                <td><span class="badge badge-info">${trx.metodeBayar}</span></td>
                <td class="text-right"><strong>${formatRupiah(trx.total)}</strong></td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// ============================================================================
// BAGIAN 3: HALAMAN PRODUK & KELOLA STOK (produk.html)
// ============================================================================

// Fungsi inisialisasi halaman Produk & Stok
function initProdukPage() {
    renderTabelProduk();

    // jQuery: filter daftar produk saat user mengetik atau mengganti kategori
    $('#searchProduk, #filterKategoriProduk').on('input change', function () {
        renderTabelProduk();
    });

    // EventListener: saat form produk disubmit (Simpan / Perbarui)
    const formProduk = document.getElementById('formProduk');
    if (formProduk) {
        formProduk.addEventListener('submit', handleSimpanProduk);
    }

    // EventListener: otomatis mengisi Kategori dan Harga saat Nama Produk dipilih
    const selectNama = document.getElementById('inputNama');
    if (selectNama) {
        selectNama.addEventListener('change', function () {
            const nama = this.value;
            // Cari di daftar produk tersimpan dulu agar harga terbaru yang tampil
            const produkAktif = getProdukList().find(item => item.nama === nama);
            const preset = DEFAULT_PRODUK.find(item => item.nama === nama);
            const sumber = produkAktif || preset;

            if (sumber) {
                document.getElementById('inputKategori').value = sumber.kategori;
                document.getElementById('inputHargaJual').value = sumber.hargaJual;
                setFieldError('inputKategori', 'errKategori', '');
                setFieldError('inputHargaJual', 'errHargaJual', '');
            }
        });
    }

    // EventListener: tombol Batal Edit untuk mengembalikan form ke kondisi awal
    const btnBatalEdit = document.getElementById('btnBatalEdit');
    if (btnBatalEdit) {
        btnBatalEdit.addEventListener('click', resetFormProduk);
    }

    // EventListener: tombol Reset Data Awal untuk mengembalikan 6 produk default
    const btnResetDemo = document.getElementById('btnResetDemo');
    if (btnResetDemo) {
        btnResetDemo.addEventListener('click', function () {
            if (confirm('Kembalikan seluruh data produk dan transaksi ke data awal?')) {
                resetDataDemo();
                resetFormProduk();
                renderTabelProduk();
                showToast('Data awal berhasil dipulihkan.', 'info');
            }
        });
    }
}

// VALIDASI FORM: Memeriksa apakah semua input form produk sudah valid
function validasiFormProduk() {
    let valid = true;

    const nama = document.getElementById('inputNama').value.trim();
    const kategori = document.getElementById('inputKategori').value;
    const hargaJual = parseFloat(document.getElementById('inputHargaJual').value);
    const stok = parseInt(document.getElementById('inputStok').value, 10);

    // Cek pilihan nama produk
    if (!nama) {
        setFieldError('inputNama', 'errNama', 'Pilih nama produk terlebih dahulu.');
        valid = false;
    } else {
        setFieldError('inputNama', 'errNama', '');
    }

    // Cek pilihan kategori
    if (!kategori) {
        setFieldError('inputKategori', 'errKategori', 'Pilih kategori produk.');
        valid = false;
    } else {
        setFieldError('inputKategori', 'errKategori', '');
    }

    // Cek harga harus angka > 0
    if (isNaN(hargaJual) || hargaJual <= 0) {
        setFieldError('inputHargaJual', 'errHargaJual', 'Harga harus lebih dari 0.');
        valid = false;
    } else {
        setFieldError('inputHargaJual', 'errHargaJual', '');
    }

    // Cek stok tidak boleh minus
    if (isNaN(stok) || stok < 0) {
        setFieldError('inputStok', 'errStok', 'Stok tidak boleh negatif.');
        valid = false;
    } else {
        setFieldError('inputStok', 'errStok', '');
    }

    return valid;
}

// Menyimpan data produk baru atau memperbarui harga & stok produk yang dipilih
function handleSimpanProduk(e) {
    e.preventDefault();

    // Hentikan proses jika validasi form gagal
    if (!validasiFormProduk()) {
        showToast('Periksa kembali isian form yang masih salah.', 'error');
        return;
    }

    const editId = document.getElementById('editProdukId').value;
    const produkList = getProdukList();
    const namaDipilih = document.getElementById('inputNama').value;
    const hargaJual = parseInt(document.getElementById('inputHargaJual').value, 10);
    const stokBaru = parseInt(document.getElementById('inputStok').value, 10);

    // Cari gambar yang sesuai dari daftar DEFAULT_PRODUK
    const presetProduk = DEFAULT_PRODUK.find(item => item.nama === namaDipilih);
    const gambarOtomatis = presetProduk ? presetProduk.gambar : 'mouse.jpg';

    // Cek apakah produk sedang dalam mode Edit atau sudah ada di daftar
    const targetIdx = editId
        ? produkList.findIndex(p => p.id === editId)
        : produkList.findIndex(p => p.nama === namaDipilih);

    if (targetIdx !== -1) {
        // Jika produk sudah ada, perbarui data dan TAMBAHKAN stok baru ke stok lama
        produkList[targetIdx].nama = namaDipilih;
        produkList[targetIdx].kategori = document.getElementById('inputKategori').value;
        produkList[targetIdx].hargaJual = hargaJual;
        produkList[targetIdx].stok += stokBaru;
        produkList[targetIdx].gambar = gambarOtomatis;
        showToast('Stok "' + namaDipilih + '" bertambah +' + stokBaru + ' (total: ' + produkList[targetIdx].stok + ' unit).', 'success');
    } else {
        // Jika belum ada di daftar (misal habis dihapus), buat Object produk baru
        const newId = generateProdukId();
        const dataBaru = {
            id: newId,
            sku: newId,
            nama: namaDipilih,
            kategori: document.getElementById('inputKategori').value,
            hargaBeli: Math.round(hargaJual * 0.8),
            hargaJual: hargaJual,
            stok: stokBaru,
            stokMin: 5,
            supplier: 'MyStore Supplier',
            gambar: gambarOtomatis
        };
        produkList.unshift(dataBaru);
        showToast('Produk "' + dataBaru.nama + '" berhasil disimpan.', 'success');
    }

    saveProdukList(produkList); // Simpan perubahan ke LocalStorage
    resetFormProduk();          // Kosongkan form kembali
    renderTabelProduk();        // Perbarui tabel produk
}

// Mengosongkan input form dan menghapus pesan error validasi
function resetFormProduk() {
    const form = document.getElementById('formProduk');
    if (form) form.reset();
    document.getElementById('editProdukId').value = '';
    document.getElementById('formProdukTitle').textContent = 'Tambah Produk Baru';
    document.getElementById('btnSubmitProduk').textContent = 'Simpan Produk';
    document.getElementById('btnBatalEdit').style.display = 'none';

    const inpIds = ['inputNama', 'inputKategori', 'inputHargaJual', 'inputStok'];
    const errIds = ['errNama', 'errKategori', 'errHargaJual', 'errStok'];
    for (let i = 0; i < errIds.length; i++) {
        setFieldError(inpIds[i], errIds[i], '');
    }
}

// Merender seluruh daftar produk ke dalam tabel di halaman Produk & Stok
function renderTabelProduk() {
    const tbody = document.getElementById('tbodyProduk');
    if (!tbody) return;

    const keyword = ($('#searchProduk').val() || '').toLowerCase();
    const katFilter = $('#filterKategoriProduk').val() || 'semua';
    const produkList = getProdukList();

    const filtered = produkList.filter(function (p) {
        const matchKey = p.nama.toLowerCase().includes(keyword);
        const matchKat = (katFilter === 'semua') || (p.kategori === katFilter);
        return matchKey && matchKat;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="text-center" style="padding:1.5rem;color:#6b7280;">Tidak ada data produk ditemukan.</td></tr>';
        return;
    }

    let html = '';
    filtered.forEach(function (p) {
        const status = getStatusStok(p.stok, p.stokMin);
        const imgSrc = p.gambar || 'mouse.jpg';

        html += `
            <tr>
                <td>
                    <div class="product-cell">
                        <img src="${imgSrc}" alt="${p.nama}" class="product-thumb">
                        <strong>${p.nama}</strong>
                    </div>
                </td>
                <td><span class="badge badge-info">${p.kategori}</span></td>
                <td><strong>${formatRupiah(p.hargaJual)}</strong></td>
                <td><strong>${p.stok} unit</strong></td>
                <td><span class="badge ${status.badgeClass}">${status.label}</span></td>
                <td>
                    <div class="action-group">
                        <button type="button" class="btn btn-sm btn-outline" onclick="editProduk('${p.id}')">Edit</button>
                        <button type="button" class="btn btn-sm btn-danger" onclick="hapusProduk('${p.id}')">Hapus</button>
                    </div>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// Mengisi form dengan data produk yang dipilih saat tombol "Edit" diklik
window.editProduk = function (id) {
    const p = getProdukList().find(item => item.id === id);
    if (!p) return;

    document.getElementById('editProdukId').value = p.id;
    document.getElementById('inputNama').value = p.nama;
    document.getElementById('inputKategori').value = p.kategori;
    document.getElementById('inputHargaJual').value = p.hargaJual;
    // Set default 0 agar jika hanya ubah harga, stok lama tidak ikut berubah; jika diisi 10 maka stok +10
    document.getElementById('inputStok').value = 0;

    document.getElementById('formProdukTitle').textContent = 'Edit Produk: ' + p.nama;
    document.getElementById('btnSubmitProduk').textContent = 'Perbarui Produk';
    document.getElementById('btnBatalEdit').style.display = 'inline-flex';

    // Gulir halaman ke atas agar form langsung terlihat
    window.scrollTo({ top: 0, behavior: 'smooth' });
};

// Menghapus produk dari daftar dan LocalStorage setelah konfirmasi user
window.hapusProduk = function (id) {
    const list = getProdukList();
    const target = list.find(p => p.id === id);
    if (!target) return;

    if (confirm('Yakin ingin menghapus produk "' + target.nama + '"?')) {
        const updated = list.filter(p => p.id !== id);
        saveProdukList(updated);
        renderTabelProduk();
        showToast('Produk "' + target.nama + '" dihapus.', 'warning');
    }
};

// ============================================================================
// BAGIAN 4: HALAMAN KASIR PENJUALAN / POS (penjualan.html)
// ============================================================================

// Array sementara di memori untuk menampung barang yang sedang dibeli di kasir
let keranjang = [];

// Fungsi inisialisasi halaman Kasir Penjualan
function initPenjualanPage() {
    renderKatalogPOS();
    renderKeranjang();

    // jQuery: filter katalog produk saat mengetik atau memilih kategori
    $('#searchPOS, #filterKategoriPOS').on('input change', function () {
        renderKatalogPOS();
    });

    // jQuery: perbarui tampilan metode pembayaran (QRIS / Tunai / Transfer) saat diganti
    $('#inputMetodeBayar').on('change', function () {
        hitungRingkasanPOS();
    });

    // EventListener: proses checkout saat form pembayaran disubmit
    const formCheckout = document.getElementById('formCheckout');
    if (formCheckout) {
        formCheckout.addEventListener('submit', handleCheckout);
    }
}

// Merender kartu-kartu produk di katalog sebelah kiri kasir
function renderKatalogPOS() {
    const grid = document.getElementById('posCatalogGrid');
    if (!grid) return;

    const keyword = ($('#searchPOS').val() || '').toLowerCase();
    const kategori = $('#filterKategoriPOS').val() || 'semua';
    const produkList = getProdukList();

    const filtered = produkList.filter(function (p) {
        const matchKey = p.nama.toLowerCase().includes(keyword);
        const matchKat = (kategori === 'semua') || (p.kategori === kategori);
        return matchKey && matchKat;
    });

    if (filtered.length === 0) {
        grid.innerHTML = '<p style="color:#6b7280;grid-column:1/-1;text-align:center;padding:1.5rem;">Produk tidak ditemukan.</p>';
        return;
    }

    let html = '';
    filtered.forEach(function (p) {
        const habis = p.stok <= 0; // Cek apakah stok produk habis
        const imgSrc = p.gambar || 'mouse.jpg';

        html += `
            <article class="pos-item-card ${habis ? 'out-of-stock' : ''}">
                <div>
                    <img src="${imgSrc}" alt="${p.nama}" class="pos-item-img">
                    <div class="pos-item-cat">${p.kategori}</div>
                    <div class="pos-item-name">${p.nama}</div>
                </div>
                <div>
                    <div class="pos-item-price">${formatRupiah(p.hargaJual)}</div>
                    <div style="font-size:0.78rem;color:#6b7280;margin-bottom:0.5rem;">Stok: <strong>${p.stok}</strong> unit</div>
                    <button type="button" class="btn btn-sm btn-primary" style="width:100%;" ${habis ? 'disabled' : ''} onclick="tambahKeKeranjang('${p.id}')">
                        ${habis ? 'Stok Habis' : '+ Keranjang'}
                    </button>
                </div>
            </article>
        `;
    });
    grid.innerHTML = html;
}

// Menambahkan 1 unit produk ke dalam array keranjang belanja
window.tambahKeKeranjang = function (produkId) {
    const produk = getProdukList().find(p => p.id === produkId);
    if (!produk || produk.stok <= 0) {
        showToast('Stok produk sedang habis.', 'error');
        return;
    }

    // Cek apakah produk sudah ada di keranjang; jika sudah, tambah qty (+1)
    const existing = keranjang.find(item => item.id === produkId);
    if (existing) {
        // Validasi agar jumlah beli tidak melebihi stok gudang
        if (existing.qty + 1 > produk.stok) {
            showToast('Maksimal stok tersedia untuk ' + produk.nama + ' adalah ' + produk.stok + ' unit.', 'warning');
            return;
        }
        existing.qty += 1;
        existing.harga = produk.hargaJual;
    } else {
        // Jika belum ada, masukkan object item baru ke array keranjang
        keranjang.push({
            id: produk.id,
            nama: produk.nama,
            harga: produk.hargaJual,
            qty: 1,
            maxStok: produk.stok
        });
    }

    renderKeranjang();
    showToast(produk.nama + ' ditambahkan ke keranjang.', 'info');
};

// Mengubah jumlah (qty) item di keranjang (+1 atau -1); jika 0 maka item dihapus
window.ubahQtyKeranjang = function (produkId, delta) {
    const item = keranjang.find(i => i.id === produkId);
    if (!item) return;

    const nextQty = item.qty + delta;
    if (nextQty <= 0) {
        keranjang = keranjang.filter(i => i.id !== produkId);
    } else if (nextQty > item.maxStok) {
        showToast('Stok tersedia hanya ' + item.maxStok + ' unit.', 'warning');
        return;
    } else {
        item.qty = nextQty;
    }
    renderKeranjang();
};

// Merender daftar item di keranjang sebelah kanan kasir
function renderKeranjang() {
    const container = document.getElementById('cartItemsContainer');
    if (!container) return;

    const produkList = getProdukList();
    keranjang.forEach(function (item) {
        const produk = produkList.find(p => p.id === item.id);
        if (produk) {
            item.harga = produk.hargaJual;
        }
    });

    if (keranjang.length === 0) {
        container.innerHTML = '<p style="text-align:center;color:#6b7280;padding:1.25rem 0;">Keranjang masih kosong. Pilih produk di sebelah kiri.</p>';
    } else {
        let html = '';
        keranjang.forEach(function (item) {
            html += `
                <div class="cart-item">
                    <div class="cart-item-info">
                        <strong>${item.nama}</strong>
                        <span>${formatRupiah(item.harga)} &times; ${item.qty} = <strong>${formatRupiah(item.harga * item.qty)}</strong></span>
                    </div>
                    <div class="qty-control">
                        <button type="button" class="qty-btn" onclick="ubahQtyKeranjang('${item.id}', -1)">-</button>
                        <span style="min-width:22px;text-align:center;font-weight:700;">${item.qty}</span>
                        <button type="button" class="qty-btn" onclick="ubahQtyKeranjang('${item.id}', 1)">+</button>
                    </div>
                </div>
            `;
        });
        container.innerHTML = html;
    }

    hitungRingkasanPOS();
}

// Menghitung total belanja otomatis serta menampilkan QRIS jika dipilih
function hitungRingkasanPOS() {
    let total = 0;

    // LOOPING (for): menjumlahkan harga * qty dari setiap item di keranjang
    for (let i = 0; i < keranjang.length; i++) {
        total += keranjang[i].harga * keranjang[i].qty;
    }

    const metode = document.getElementById('inputMetodeBayar').value;

    // Efek jQuery slideDown/slideUp: tampilkan gambar QRIS hanya saat metode QRIS dipilih
    if (metode === 'QRIS') {
        $('#qrisNominal').text(formatRupiah(total));
        $('#qrisPaymentBox').stop(true, true).slideDown(200);
    } else {
        $('#qrisPaymentBox').stop(true, true).slideUp(150);
    }

    // Nominal yang dibayarkan otomatis sesuai total belanja
    document.getElementById('posTotal').textContent = formatRupiah(total);

    return { total, bayar: total, kembalian: 0, metode };
}

// Memproses checkout: validasi -> kurangi stok -> simpan transaksi -> cetak struk
function handleCheckout(e) {
    e.preventDefault();

    // Validasi 1: Keranjang tidak boleh kosong
    if (keranjang.length === 0) {
        showToast('Keranjang belanja masih kosong!', 'error');
        return;
    }

    // Validasi 2: Nama pelanggan minimal 2 karakter
    const pelanggan = document.getElementById('inputPelanggan').value.trim();
    if (pelanggan.length < 2) {
        setFieldError('inputPelanggan', 'errPelanggan', 'Nama pelanggan wajib diisi (min 2 karakter).');
        return;
    }
    setFieldError('inputPelanggan', 'errPelanggan', '');

    renderKeranjang();

    // Hitung total akhir secara otomatis (tanpa input bayar manual)
    const ringkasan = hitungRingkasanPOS();

    // Kurangi stok setiap produk yang dibeli dan simpan ke LocalStorage
    const produkList = getProdukList();
    const invoiceId = generateInvoiceId();

    for (let i = 0; i < keranjang.length; i++) {
        const cartItem = keranjang[i];
        const produk = produkList.find(p => p.id === cartItem.id);
        if (!produk || produk.stok < cartItem.qty) {
            showToast('Stok ' + cartItem.nama + ' tidak mencukupi.', 'error');
            return;
        }
        produk.stok -= cartItem.qty;
        tambahLogStok(produk.id, produk.nama, 'Penjualan', -cartItem.qty, produk.stok, 'Terjual pada transaksi ' + invoiceId);
    }
    saveProdukList(produkList);

    // Buat Object transaksi baru untuk disimpan ke riwayat penjualan (bayar otomatis sesuai total)
    const transaksiBaru = {
        id: invoiceId,
        tanggal: new Date().toISOString(),
        pelanggan: pelanggan,
        metodeBayar: ringkasan.metode,
        subtotal: ringkasan.total,
        diskonPersen: 0,
        diskonNominal: 0,
        total: ringkasan.total,
        bayar: ringkasan.total,
        kembalian: 0,
        items: keranjang.map(i => ({
            id: i.id,
            nama: i.nama,
            harga: i.harga,
            qty: i.qty,
            subtotal: i.harga * i.qty
        }))
    };

    const penjualanList = getPenjualanList();
    penjualanList.unshift(transaksiBaru); // Tambahkan transaksi terbaru di posisi paling atas
    savePenjualanList(penjualanList);

    // Kosongkan keranjang, reset form, refresh katalog, dan tampilkan modal struk
    keranjang = [];
    document.getElementById('formCheckout').reset();
    $('#qrisPaymentBox').hide();
    renderKatalogPOS();
    renderKeranjang();
    tampilkanModalStruk(transaksiBaru);
    showToast('Transaksi ' + invoiceId + ' berhasil disimpan!', 'success');
}

// Merender HTML struk belanja dan menampilkannya dalam modal pop-up
function tampilkanModalStruk(trx) {
    const body = document.getElementById('strukContent');
    if (!body) return;

    let rows = '';
    trx.items.forEach(function (item) {
        rows += `
            <tr>
                <td>${item.nama}<br><small>${item.qty} x ${formatRupiah(item.harga)}</small></td>
                <td class="text-right">${formatRupiah(item.subtotal)}</td>
            </tr>
        `;
    });

    body.innerHTML = `
        <div class="receipt-box">
            <div class="receipt-header">
                <strong>MYSTORE COMPUTER</strong><br>
                <span>Jl. Raya Serang-Jakarta, Banten</span><br>
                <small>No: ${trx.id} | ${formatTanggal(trx.tanggal)}</small>
            </div>
            <div>
                <div>Pelanggan: <strong>${trx.pelanggan}</strong></div>
                <div>Pembayaran: <strong>${trx.metodeBayar}</strong></div>
            </div>
            <table class="receipt-items">
                <tbody>${rows}</tbody>
            </table>
            <div style="border-top:1px dashed #94a3b8;padding-top:0.5rem;">
                <div style="display:flex;justify-content:space-between;font-weight:700;font-size:0.95rem;"><span>TOTAL</span><span>${formatRupiah(trx.total)}</span></div>
                <div style="display:flex;justify-content:space-between;"><span>Bayar</span><span>${formatRupiah(trx.bayar)}</span></div>
                <div style="display:flex;justify-content:space-between;"><span>Kembalian</span><span>${formatRupiah(trx.kembalian)}</span></div>
            </div>
            <div class="receipt-footer">
                Terima kasih telah berbelanja di MyStore!<br>
                Garansi resmi berlaku sesuai ketentuan distributor.
            </div>
        </div>
    `;
    openModal('modalStruk');
}

// ============================================================================
// BAGIAN 5: HALAMAN LAPORAN & RIWAYAT PENJUALAN (laporan.html)
// ============================================================================

// Fungsi inisialisasi halaman Laporan Penjualan
function initLaporanPage() {
    renderLaporanPenjualan();

    // jQuery: filter daftar transaksi berdasarkan pencarian invoice/pelanggan atau metode bayar
    $('#searchLaporan, #filterMetodeLaporan').on('input change', function () {
        renderLaporanPenjualan();
    });

    // EventListener: tombol Export CSV untuk mengunduh laporan ke file Excel/CSV
    const btnExport = document.getElementById('btnExportCSV');
    if (btnExport) {
        btnExport.addEventListener('click', exportPenjualanCSV);
    }
}

// Menghitung ringkasan laporan dan merender tabel riwayat transaksi
function renderLaporanPenjualan() {
    const tbody = document.getElementById('tbodyLaporan');
    if (!tbody) return;

    const keyword = ($('#searchLaporan').val() || '').toLowerCase();
    const metode = $('#filterMetodeLaporan').val() || 'semua';
    const list = getPenjualanList();

    const filtered = list.filter(function (trx) {
        const matchKey = trx.id.toLowerCase().includes(keyword) || trx.pelanggan.toLowerCase().includes(keyword);
        const matchMetode = (metode === 'semua') || (trx.metodeBayar === metode);
        return matchKey && matchMetode;
    });

    // Hitung total omzet, total item terjual, dan rata-rata nilai transaksi
    let totalOmzet = 0;
    let totalItemTerjual = 0;
    filtered.forEach(function (trx) {
        totalOmzet += trx.total;
        trx.items.forEach(i => totalItemTerjual += i.qty);
    });
    const rataRata = filtered.length > 0 ? Math.round(totalOmzet / filtered.length) : 0;

    document.getElementById('lapTotalTransaksi').textContent = filtered.length;
    document.getElementById('lapTotalOmzet').textContent = formatRupiah(totalOmzet);
    document.getElementById('lapTotalItem').textContent = totalItemTerjual + ' Unit';
    document.getElementById('lapRataRata').textContent = formatRupiah(rataRata);

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="text-center" style="padding:1.5rem;color:#6b7280;">Tidak ada transaksi yang cocok.</td></tr>';
        return;
    }

    let html = '';
    filtered.forEach(function (trx) {
        const jumlahItem = trx.items.reduce((acc, item) => acc + item.qty, 0);
        html += `
            <tr>
                <td><strong>${trx.id}</strong></td>
                <td>${formatTanggal(trx.tanggal)}</td>
                <td>${trx.pelanggan}</td>
                <td>${jumlahItem} item</td>
                <td><span class="badge badge-info">${trx.metodeBayar}</span></td>
                <td><strong>${formatRupiah(trx.total)}</strong></td>
                <td>
                    <div class="action-group">
                        <button type="button" class="btn btn-sm btn-primary" onclick="lihatStrukById('${trx.id}')">Struk</button>
                        <button type="button" class="btn btn-sm btn-danger" onclick="hapusTransaksi('${trx.id}')">Hapus</button>
                    </div>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// Membuka ulang struk transaksi berdasarkan ID invoice
window.lihatStrukById = function (id) {
    const trx = getPenjualanList().find(t => t.id === id);
    if (trx) tampilkanModalStruk(trx);
};

// Menghapus satu riwayat transaksi dari LocalStorage
window.hapusTransaksi = function (id) {
    if (!confirm('Hapus riwayat transaksi ' + id + '?')) return;
    const updated = getPenjualanList().filter(t => t.id !== id);
    savePenjualanList(updated);
    renderLaporanPenjualan();
    showToast('Transaksi ' + id + ' dihapus.', 'warning');
};

// Mengubah data transaksi menjadi teks CSV lalu mengunduhnya sebagai file .csv
function exportPenjualanCSV() {
    const list = getPenjualanList();
    if (list.length === 0) {
        showToast('Tidak ada data transaksi untuk diekspor.', 'warning');
        return;
    }

    let csv = 'No Invoice,Tanggal,Pelanggan,Metode Pembayaran,Total\n';
    list.forEach(function (trx) {
        csv += `"${trx.id}","${formatTanggal(trx.tanggal)}","${trx.pelanggan}","${trx.metodeBayar}",${trx.total}\n`;
    });

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'laporan-penjualan-mystore.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast('Laporan CSV berhasil diunduh.', 'success');
}

// ============================================================================
// BAGIAN 6: INISIALISASI APLIKASI SAAT HALAMAN SELESAI DIMUAT (DOMContentLoaded)
// ============================================================================
document.addEventListener('DOMContentLoaded', function () {
    initStorage(); // Pastikan LocalStorage sudah terisi data awal

    // jQuery: tombol hamburger untuk buka/tutup menu navigasi di layar HP
    $('#navToggle').on('click', function () {
        $('#navMenu').slideToggle(200, function () {
            $(this).toggleClass('open');
        });
    });

    // jQuery: menutup modal saat tombol close (x / Batal / Tutup) diklik
    $(document).on('click', '[data-close-modal]', function () {
        const modalId = $(this).data('close-modal');
        closeModal(modalId);
    });

    // SELECTION (switch): mendeteksi atribut data-page pada <body>
    // lalu menjalankan fungsi inisialisasi sesuai halaman yang sedang dibuka
    const page = document.body.getAttribute('data-page');
    switch (page) {
        case 'dashboard':
            initDashboardPage();
            break;
        case 'produk':
            initProdukPage();
            break;
        case 'penjualan':
            initPenjualanPage();
            break;
        case 'laporan':
            initLaporanPage();
            break;
    }
});
