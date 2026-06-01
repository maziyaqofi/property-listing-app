# Requirements Document

## Introduction

Property Listing App adalah platform listing properti sederhana berbasis web — mirip OLX versi mini — yang dibangun dengan Next.js 14 (App Router), TypeScript strict mode, dan Tailwind CSS. Seluruh data disimpan di `localStorage` browser tanpa backend atau database server.

Ada dua peran pengguna: **Penjual** yang dapat mengelola listing miliknya (tambah, edit, hapus), dan **Pembeli** yang dapat menelusuri, memfilter, dan melihat detail properti. Tidak ada sistem autentikasi — perbedaan peran ditentukan secara kontekstual berdasarkan halaman yang diakses.

Karena semua interaksi dengan `localStorage` adalah browser-only API, seluruh komponen yang membaca atau menulis data properti **harus** dideklarasikan sebagai Client Components (`'use client'`). Halaman-halaman Next.js yang membutuhkan `params` atau `searchParams` harus mengikuti konvensi terbaru di mana kedua prop tersebut bertipe `Promise` dan harus di-`await`.

---

## Glossary

- **Property_Store**: Modul client-side yang mengelola operasi CRUD properti ke/dari `localStorage`.
- **Listing_Page**: Halaman utama (`/`) yang menampilkan semua properti tersedia.
- **Detail_Page**: Halaman detail properti (`/properties/[id]`).
- **Add_Form**: Halaman form tambah properti (`/properties/new`).
- **Edit_Form**: Halaman form edit properti (`/properties/[id]/edit`).
- **Filter_Panel**: Komponen client-side untuk filter dan pencarian properti.
- **Property**: Entitas data properti dengan struktur yang didefinisikan di bawah.
- **Penjual**: Pengguna yang menambah, mengedit, atau menghapus listing properti.
- **Pembeli**: Pengguna yang menelusuri dan melihat detail properti.
- **Rupiah_Formatter**: Fungsi utilitas yang memformat angka ke format mata uang Rupiah Indonesia.
- **Phone_Validator**: Fungsi utilitas yang memvalidasi format nomor telepon Indonesia.
- **UUID_Generator**: Fungsi utilitas yang menghasilkan ID unik untuk setiap properti baru.

---

## Requirements

### Requirement 1: Struktur Data dan Persistensi Properti

**User Story:** Sebagai Penjual, saya ingin data properti yang saya masukkan tersimpan secara permanen di browser, sehingga data tidak hilang saat halaman di-refresh atau browser ditutup dan dibuka kembali.

#### Acceptance Criteria

1. THE Property_Store SHALL menyimpan data properti dalam format JSON di `localStorage` dengan key `"property_listings"`.
2. THE Property_Store SHALL merepresentasikan setiap properti dengan field berikut: `id` (string UUID), `title` (string, 10–100 karakter), `description` (string, 20–1000 karakter), `price` (number, min 10.000.000, max 100.000.000.000.000), `type` (`'rumah' | 'apartemen' | 'tanah' | 'ruko'`), `location` (string, max 500 karakter), `address` (string, max 500 karakter), `bedrooms` (integer, 0–99), `bathrooms` (integer, 0–99), `landArea` (number, 0–999.999 m²), `buildingArea` (number, 0–999.999 m²), `imageUrl` (string, max 2048 karakter), `contactName` (string, max 255 karakter), `contactPhone` (string, max 20 karakter), `createdAt` (string UTC ISO 8601 format `YYYY-MM-DDTHH:mm:ss.sssZ`), `updatedAt` (string UTC ISO 8601 format `YYYY-MM-DDTHH:mm:ss.sssZ`).
3. WHEN data properti dibaca dari `localStorage`, THE Property_Store SHALL mem-parse JSON dan mengembalikan array bertipe `Property[]` dengan tipe TypeScript yang eksplisit.
4. IF `localStorage` tidak tersedia atau terjadi error saat parsing JSON, THEN THE Property_Store SHALL mengembalikan array kosong `[]` tanpa melempar exception ke pemanggil.
5. WHEN properti baru dibuat, THE UUID_Generator SHALL menghasilkan `id` yang unik secara global sehingga tidak ada dua properti dengan `id` yang sama dalam `localStorage`.
6. WHEN properti baru dibuat, THE Property_Store SHALL menyetel `createdAt` dan `updatedAt` ke timestamp UTC ISO 8601 (`YYYY-MM-DDTHH:mm:ss.sssZ`) saat operasi dilakukan.
7. WHEN properti yang ada diperbarui, THE Property_Store SHALL memperbarui field `updatedAt` ke timestamp UTC ISO 8601 saat operasi dilakukan, tanpa mengubah `createdAt`.
8. IF operasi update dipanggil dengan `id` yang tidak ditemukan di `localStorage`, THEN THE Property_Store SHALL mengembalikan tanpa melakukan perubahan dan tanpa melempar exception.
9. IF operasi tulis ke `localStorage` gagal (misalnya karena quota exceeded), THEN THE Property_Store SHALL mengembalikan error yang dapat ditangkap pemanggil tanpa mengubah state in-memory yang sudah ada.

---

### Requirement 2: Halaman Listing Properti

**User Story:** Sebagai Pembeli, saya ingin melihat semua properti yang tersedia dalam tampilan grid, sehingga saya dapat dengan cepat menelusuri pilihan properti yang ada.

#### Acceptance Criteria

1. WHEN Pembeli mengakses route `/`, THE Listing_Page SHALL menampilkan semua properti yang tersimpan dalam layout grid responsif dengan 1 kolom pada layar kecil (< 640px), 2 kolom pada layar sedang (640px–1023px), dan 3 kolom pada layar besar (≥ 1024px).
2. WHEN properti ditemukan di Property_Store, THE Listing_Page SHALL menampilkan informasi berikut untuk setiap properti dalam kartu: gambar (`imageUrl`), judul (`title`), harga dalam format Rupiah, lokasi (`location`), tipe properti (`type`), luas tanah (`landArea` dalam m²). IF `imageUrl` kosong atau tidak valid, THE kartu SHALL menampilkan placeholder gambar.
3. WHEN tidak ada properti tersimpan, THE Listing_Page SHALL menampilkan teks yang menyatakan belum ada properti tersedia beserta tautan yang dapat diklik menuju Add_Form.
4. WHEN Pembeli mengklik kartu properti, THE Listing_Page SHALL menavigasi ke Detail_Page properti tersebut menggunakan komponen `<Link>` dari `next/link`.
5. THE Listing_Page SHALL menampilkan tombol "Tambah Properti" yang menavigasi ke Add_Form.

---

### Requirement 3: Filter dan Pencarian Properti

**User Story:** Sebagai Pembeli, saya ingin memfilter properti berdasarkan tipe, lokasi, dan range harga, sehingga saya dapat menemukan properti yang sesuai kebutuhan dengan cepat.

#### Acceptance Criteria

1. THE Filter_Panel SHALL menyediakan dropdown filter untuk tipe properti dengan pilihan: semua tipe, `rumah`, `apartemen`, `tanah`, `ruko`.
2. THE Filter_Panel SHALL menyediakan input teks untuk pencarian berdasarkan lokasi yang mencocokkan field `location` secara case-insensitive.
3. THE Filter_Panel SHALL menyediakan dua input numerik untuk range harga: harga minimum dan harga maksimum dalam satuan Rupiah, keduanya harus menerima nilai ≥ 0.
4. WHEN Pembeli mengubah nilai filter, THE Filter_Panel SHALL memperbarui daftar properti yang ditampilkan dalam waktu ≤ 300ms tanpa memuat ulang halaman.
5. WHEN filter tipe dipilih, THE Filter_Panel SHALL menampilkan hanya properti dengan `type` yang cocok.
6. WHEN filter lokasi diisi, THE Filter_Panel SHALL menampilkan hanya properti yang field `location`-nya mengandung teks yang dimasukkan (case-insensitive).
7. WHEN filter harga minimum diisi, THE Filter_Panel SHALL menampilkan hanya properti dengan `price` lebih besar atau sama dengan nilai minimum.
8. WHEN filter harga maksimum diisi, THE Filter_Panel SHALL menampilkan hanya properti dengan `price` lebih kecil atau sama dengan nilai maksimum.
9. WHEN beberapa filter aktif secara bersamaan, THE Filter_Panel SHALL menerapkan semua filter secara kumulatif (AND logic).
10. WHEN semua filter dikosongkan, THE Filter_Panel SHALL menampilkan kembali semua properti yang tersimpan.
11. IF nilai harga minimum lebih besar dari nilai harga maksimum dan keduanya terisi, THEN THE Filter_Panel SHALL menampilkan pesan error yang menyatakan harga minimum tidak boleh melebihi harga maksimum dan tidak menerapkan filter harga tersebut.
12. WHEN filter aktif menghasilkan nol properti yang cocok, THE Filter_Panel SHALL menampilkan pesan yang menyatakan tidak ada properti yang sesuai dengan filter yang dipilih.

---

### Requirement 4: Halaman Detail Properti

**User Story:** Sebagai Pembeli, saya ingin melihat semua informasi lengkap sebuah properti beserta kontak penjual, sehingga saya dapat memutuskan apakah properti tersebut sesuai dan menghubungi penjual.

#### Acceptance Criteria

1. WHEN Pembeli mengakses route `/properties/[id]`, THE Detail_Page SHALL mengambil properti dengan `id` yang sesuai dari Property_Store dan menampilkan halaman detail.
2. WHEN properti ditemukan, THE Detail_Page SHALL menampilkan semua field properti: gambar, judul, deskripsi, harga (format Rupiah), tipe, lokasi, alamat lengkap, jumlah kamar tidur, jumlah kamar mandi, luas tanah (m²), luas bangunan (m²).
3. WHEN properti ditemukan, THE Detail_Page SHALL menampilkan informasi kontak penjual: nama kontak (`contactName`) dan nomor telepon (`contactPhone`).
4. IF properti dengan `id` yang diminta tidak ditemukan di Property_Store, THEN THE Detail_Page SHALL menampilkan pesan "Properti tidak ditemukan" beserta tautan yang dapat diklik kembali ke Listing_Page.
5. THE Detail_Page SHALL menampilkan tombol "Edit Properti" yang menavigasi ke Edit_Form properti tersebut.
6. THE Detail_Page SHALL menampilkan tombol "Hapus Properti" yang memicu dialog konfirmasi sesuai Requirement 7.
7. WHEN tipe properti adalah `tanah`, THE Detail_Page SHALL menampilkan luas bangunan sebagai `"—"`.
8. WHEN tipe properti adalah `tanah` atau `ruko`, THE Detail_Page SHALL menampilkan jumlah kamar tidur dan kamar mandi sebagai `"—"`.
9. IF `imageUrl` properti kosong atau tidak dapat dimuat, THEN THE Detail_Page SHALL menampilkan placeholder gambar sebagai pengganti.

---

### Requirement 5: Form Tambah Properti

**User Story:** Sebagai Penjual, saya ingin mengisi form untuk menambahkan properti baru, sehingga listing saya dapat ditemukan oleh Pembeli.

#### Acceptance Criteria

1. WHEN Penjual mengakses route `/properties/new`, THE Add_Form SHALL menampilkan form dengan semua field yang diperlukan: judul, deskripsi, harga, tipe, lokasi, alamat, kamar tidur, kamar mandi, luas tanah, luas bangunan, URL gambar, nama kontak, nomor telepon kontak.
2. WHEN Penjual mengklik tombol submit, THE Add_Form SHALL memvalidasi semua field sebelum menyimpan data.
3. IF `title` kurang dari 10 karakter atau lebih dari 100 karakter, THEN THE Add_Form SHALL menampilkan pesan error validasi pada field tersebut.
4. IF `description` kurang dari 20 karakter atau lebih dari 1000 karakter, THEN THE Add_Form SHALL menampilkan pesan error validasi pada field tersebut.
5. IF `price` kurang dari `10000000` (Rp 10.000.000) atau lebih dari `100000000000000` (Rp 100 triliun), THEN THE Add_Form SHALL menampilkan pesan error validasi pada field tersebut.
6. IF `contactPhone` tidak cocok dengan pola regex `^(\+62|08)\d{8,12}$`, THEN THE Add_Form SHALL menampilkan pesan error validasi yang menyebutkan format yang valid (contoh: `08xxx` atau `+62xxx`).
7. IF `imageUrl` bukan string URL yang valid (harus diawali `http://` atau `https://`), THEN THE Add_Form SHALL menampilkan pesan error validasi pada field tersebut.
8. IF `landArea` bernilai negatif atau `buildingArea` bernilai negatif, THEN THE Add_Form SHALL menampilkan pesan error validasi pada field yang bersangkutan.
9. WHEN semua validasi lolos, THE Add_Form SHALL memanggil Property_Store untuk menyimpan properti baru dengan `id` baru dari UUID_Generator, lalu menavigasi ke Detail_Page properti yang baru dibuat.
10. WHEN tipe properti dipilih sebagai `tanah`, THE Add_Form SHALL menyetel nilai `bedrooms`, `bathrooms`, dan `buildingArea` ke `0` secara otomatis dan menonaktifkan (disabled) field tersebut.
11. WHEN tipe properti dipilih sebagai `ruko`, THE Add_Form SHALL menyetel nilai `bedrooms` dan `bathrooms` ke `0` secara otomatis dan menonaktifkan (disabled) field tersebut.
12. IF tipe properti bukan `tanah`, THEN `landArea` harus bernilai > 0; THE Add_Form SHALL menampilkan pesan error jika `landArea` = 0 atau kosong.

---

### Requirement 6: Form Edit Properti

**User Story:** Sebagai Penjual, saya ingin mengedit informasi properti yang sudah saya listing, sehingga data properti selalu akurat dan terkini.

#### Acceptance Criteria

1. WHEN Penjual mengakses route `/properties/[id]/edit`, THE Edit_Form SHALL mengambil data properti dengan `id` yang sesuai dari Property_Store dan mengisi nilai awal semua field form dengan data tersebut.
2. IF properti dengan `id` yang diminta tidak ditemukan atau `id` tidak valid, THEN THE Edit_Form SHALL menampilkan pesan "Properti tidak ditemukan" beserta tautan yang dapat diklik kembali ke Listing_Page.
3. THE Edit_Form SHALL menerapkan aturan validasi yang identik dengan Add_Form (Requirement 5, kriteria 3–12).
4. WHEN semua validasi lolos dan Penjual mengklik submit, THE Edit_Form SHALL memanggil Property_Store untuk memperbarui properti yang ada, memperbarui field `updatedAt`, lalu menavigasi ke Detail_Page properti tersebut.
5. THE Edit_Form SHALL menampilkan tombol "Batal" yang menavigasi kembali ke Detail_Page properti tanpa menyimpan perubahan.
6. WHEN tipe properti diubah menjadi `tanah`, THE Edit_Form SHALL menyetel nilai `bedrooms`, `bathrooms`, dan `buildingArea` ke `0` secara otomatis dan menonaktifkan field tersebut.
7. WHEN tipe properti diubah menjadi `ruko`, THE Edit_Form SHALL menyetel nilai `bedrooms` dan `bathrooms` ke `0` secara otomatis dan menonaktifkan field tersebut.

---

### Requirement 7: Hapus Properti

**User Story:** Sebagai Penjual, saya ingin menghapus listing properti yang sudah tidak relevan, sehingga Pembeli tidak melihat properti yang sudah tidak tersedia.

#### Acceptance Criteria

1. WHEN Penjual mengklik tombol "Hapus Properti" di Detail_Page, THE Detail_Page SHALL menampilkan dialog konfirmasi yang menampilkan judul properti dan dua tombol aksi: "Hapus" (konfirmasi) dan "Batal" (batalkan).
2. WHEN Penjual mengklik tombol "Hapus" pada dialog konfirmasi, THE Property_Store SHALL menghapus properti dengan `id` yang sesuai dari array di `localStorage`, lalu THE Detail_Page SHALL menavigasi ke Listing_Page.
3. WHEN Penjual mengklik tombol "Batal" pada dialog konfirmasi, THE Detail_Page SHALL menutup dialog dan tidak melakukan perubahan apapun pada data.
4. IF properti yang akan dihapus tidak ditemukan di Property_Store, THEN THE Property_Store SHALL mengembalikan tanpa error (operasi idempoten).

---

### Requirement 8: Validasi Format Nomor Telepon Indonesia

**User Story:** Sebagai platform, saya ingin memastikan nomor kontak yang dimasukkan valid sesuai format Indonesia, sehingga Pembeli dapat menghubungi Penjual dengan benar.

#### Acceptance Criteria

1. THE Phone_Validator SHALL menerima nomor telepon sebagai string dan mengembalikan `true` jika valid, `false` jika tidak valid.
2. WHEN nomor telepon diawali dengan `08` dan diikuti 8 hingga 12 digit angka, THE Phone_Validator SHALL mengembalikan `true`.
3. WHEN nomor telepon diawali dengan `+62` dan diikuti 8 hingga 12 digit angka, THE Phone_Validator SHALL mengembalikan `true`.
4. IF nomor telepon tidak diawali dengan `08` atau `+62`, THEN THE Phone_Validator SHALL mengembalikan `false`.
5. IF nomor telepon mengandung karakter non-digit setelah prefix yang valid, THEN THE Phone_Validator SHALL mengembalikan `false`.
6. IF input adalah string kosong, THEN THE Phone_Validator SHALL mengembalikan `false`.
7. FOR ALL string input yang valid menurut Phone_Validator, parsing ulang string tersebut dengan Phone_Validator SHALL menghasilkan `true` (properti idempoten).

---

### Requirement 9: Format Harga Rupiah

**User Story:** Sebagai platform, saya ingin semua harga ditampilkan dalam format Rupiah yang konsisten, sehingga Pembeli dapat dengan mudah membaca dan membandingkan harga properti.

#### Acceptance Criteria

1. THE Rupiah_Formatter SHALL menerima angka dan mengembalikan string dengan format `"Rp X.XXX.XXX"` menggunakan pemisah ribuan titik (`.`) tanpa desimal.
2. WHEN angka `450000000` diformat, THE Rupiah_Formatter SHALL mengembalikan string `"Rp 450.000.000"`.
3. WHEN angka `10000000` diformat, THE Rupiah_Formatter SHALL mengembalikan string `"Rp 10.000.000"`.
4. FOR ALL angka bulat positif yang merupakan harga properti valid (>= 10.000.000), THE Rupiah_Formatter SHALL menghasilkan string yang jika di-parse kembali ke angka (dengan menghapus `"Rp "` dan semua titik) menghasilkan angka semula (properti round-trip).
5. THE Rupiah_Formatter SHALL menghasilkan output yang identik dengan `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n)` untuk semua input `n` yang valid.
6. IF input adalah angka non-positif (0 atau negatif), THE Rupiah_Formatter SHALL tetap mengembalikan string terformat tanpa melempar exception.

---

### Requirement 10: Navigasi dan Layout Aplikasi

**User Story:** Sebagai pengguna, saya ingin memiliki navigasi yang konsisten di seluruh halaman, sehingga saya dapat berpindah antar halaman dengan mudah.

#### Acceptance Criteria

1. THE Listing_Page SHALL dapat diakses melalui route `/`.
2. THE Detail_Page SHALL dapat diakses melalui route `/properties/[id]` di mana `[id]` adalah UUID properti.
3. THE Add_Form SHALL dapat diakses melalui route `/properties/new`.
4. THE Edit_Form SHALL dapat diakses melalui route `/properties/[id]/edit`.
5. THE Listing_Page SHALL menampilkan header dengan nama aplikasi dan tombol navigasi ke Add_Form.
6. THE Detail_Page SHALL menampilkan tautan "Kembali ke Daftar" yang menavigasi ke Listing_Page menggunakan komponen `<Link>` dari `next/link`.
7. WHILE pengguna berada di halaman manapun, THE aplikasi SHALL menggunakan Tailwind CSS untuk semua styling tanpa menggunakan library UI eksternal (shadcn, Material UI, Chakra UI, atau sejenisnya).
8. THE aplikasi SHALL menggunakan TypeScript strict mode dengan tipe eksplisit pada semua komponen, fungsi, dan variabel — tidak ada penggunaan tipe `any` di seluruh source file.
