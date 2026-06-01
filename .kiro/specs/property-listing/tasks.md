# Implementation Plan: Property Listing App

## Overview

Implementasi aplikasi listing properti berbasis Next.js 16 (App Router) dengan TypeScript strict mode, Tailwind CSS, dan localStorage sebagai storage. Urutan task mengikuti dependency dari bawah ke atas: types → storage/utils → testing setup → komponen dasar → form → grid → halaman → property tests → integrasi.

## Tasks

- [x] 1. Setup struktur folder dan file dasar
  - [x] 1.1 Buat `types/property.ts` dengan interface dan tipe
    - Definisikan `PropertyType = 'rumah' | 'apartemen' | 'tanah' | 'ruko'`
    - Definisikan interface `Property` dengan semua field sesuai desain (id, title, description, price, type, location, address, bedrooms, bathrooms, landArea, buildingArea, imageUrl, contactName, contactPhone, createdAt, updatedAt)
    - Definisikan `PropertyFormData = Omit<Property, 'id' | 'createdAt' | 'updatedAt'>`
    - Definisikan `FilterState` dengan field: type, location, minPrice, maxPrice
    - Pastikan semua tipe eksplisit, tidak ada `any`
    - _Requirements: 1.2, 10.8_

  - [x] 1.2 Buat `lib/storage.ts` dengan semua fungsi Property_Store
    - Implementasikan `getProperties(): Property[]` dengan try/catch — kembalikan `[]` jika localStorage tidak tersedia atau JSON rusak
    - Implementasikan `getPropertyById(id: string): Property | undefined`
    - Implementasikan `addProperty(data: PropertyFormData): Property` — gunakan `crypto.randomUUID()` untuk id, set `createdAt` dan `updatedAt` ke `new Date().toISOString()`, biarkan `QuotaExceededError` merambat ke pemanggil
    - Implementasikan `updateProperty(id: string, data: PropertyFormData): Property | null` — perbarui `updatedAt`, jangan ubah `createdAt`, kembalikan `null` jika id tidak ditemukan
    - Implementasikan `deleteProperty(id: string): void` — idempoten, tidak error jika id tidak ditemukan
    - Implementasikan `seedSampleData(): void` — isi 3 properti contoh (rumah, apartemen, tanah) hanya jika storage kosong
    - Gunakan konstanta `STORAGE_KEY = 'property_listings'`
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9_

  - [x] 1.3 Buat `lib/utils.ts` dengan fungsi utilitas
    - Implementasikan `formatRupiah(amount: number): string` menggunakan `new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount)`
    - Implementasikan `validatePhone(phone: string): boolean` dengan regex `^(\+62|08)\d{8,12}$`
    - Implementasikan `validateUrl(url: string): boolean` dengan regex `^https?:\/\/.+`
    - Implementasikan `getDisplayValue(type: PropertyType, field: 'bedrooms' | 'bathrooms' | 'buildingArea', value: number): string | number` — kembalikan `"—"` sesuai aturan tampilan tipe properti
    - Implementasikan `applyFilters(properties: Property[], filters: FilterState): Property[]` — terapkan semua filter secara AND logic (type exact match, location case-insensitive contains, price range)
    - _Requirements: 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 4.7, 4.8, 8.1, 8.2, 8.3, 9.1, 9.5_

- [x] 2. Setup testing (Vitest + fast-check)
  - [x] 2.1 Install dependensi testing dan buat konfigurasi Vitest
    - Install dev dependencies: `vitest`, `@vitejs/plugin-react`, `jsdom`, `@testing-library/react`, `@testing-library/dom`, `vite-tsconfig-paths`, `fast-check`, `@testing-library/user-event`
    - Buat `vitest.config.mts` di root project dengan plugin `tsconfigPaths()` dan `react()`, set `environment: 'jsdom'`
    - Tambahkan script `"test": "vitest --run"` ke `package.json`
    - Buat folder `__tests__/` di root project
    - _Requirements: (setup infrastruktur testing)_

  - [ ]* 2.2 Tulis property tests untuk `lib/storage.ts`
    - **Property 1: Storage round-trip** — untuk sembarang `Property[]` valid yang disimpan ke localStorage, `getProperties()` harus mengembalikan array yang ekuivalen secara struktural
    - **Property 2: UUID uniqueness** — untuk N pemanggilan `addProperty()`, semua `id` yang dihasilkan harus unik
    - **Property 3: Timestamp invariant pada update** — setelah `updateProperty()`, `createdAt` tidak berubah dan `updatedAt >= createdAt`
    - **Property 14: deleteProperty adalah idempoten** — `deleteProperty(id)` dengan id tidak ada tidak melempar exception dan tidak mengubah storage
    - Buat arbitrary `arbitraryPropertyFormData` dan `arbitraryProperty` menggunakan fast-check
    - Setiap test dikonfigurasi minimum 100 iterasi
    - Buat file `__tests__/storage.test.ts`
    - _Requirements: 1.3, 1.5, 1.7, 1.9_

  - [ ]* 2.3 Tulis property tests untuk `lib/utils.ts`
    - **Property 15: Phone_Validator menerima prefix 08** — sembarang string `08` + 8–12 digit → `true`
    - **Property 16: Phone_Validator menerima prefix +62** — sembarang string `+62` + 8–12 digit → `true`
    - **Property 17: Phone_Validator menolak input tidak valid** — string yang tidak cocok pola → `false`
    - **Property 18: Phone_Validator adalah idempoten** — `validatePhone(s)` dipanggil dua kali pada input yang sama menghasilkan hasil yang sama
    - **Property 19: Rupiah_Formatter round-trip** — parse kembali output `formatRupiah(n)` menghasilkan `n` semula
    - **Property 20: Rupiah_Formatter konsisten dengan Intl.NumberFormat** — output identik dengan `Intl.NumberFormat('id-ID', ...)` langsung
    - Buat arbitrary `arbitraryValidPhone`, `arbitraryInvalidPhone`, `arbitraryValidPrice`
    - Buat file `__tests__/utils.test.ts`
    - _Requirements: 8.2, 8.3, 8.4, 8.5, 8.6, 8.7, 9.4, 9.5_

- [x] 3. Komponen dasar
  - [x] 3.1 Buat `components/PropertyCard.tsx`
    - Tambahkan `'use client'` directive
    - Terima prop `property: Property`
    - Tampilkan: gambar (`<img>` dengan `onError` handler untuk fallback placeholder), judul, harga via `formatRupiah()`, lokasi, tipe, luas tanah
    - Bungkus seluruh kartu dengan `<Link href={/properties/${property.id}}>` dari `next/link`
    - Styling dengan Tailwind CSS (card dengan shadow, hover state)
    - _Requirements: 2.2, 2.4_

  - [x] 3.2 Buat `components/FilterPanel.tsx`
    - Tambahkan `'use client'` directive
    - Terima props `filters: FilterState` dan `onChange: (filters: FilterState) => void`
    - Render dropdown tipe properti (pilihan: semua, rumah, apartemen, tanah, ruko)
    - Render input teks untuk lokasi (case-insensitive)
    - Render dua input numerik untuk harga minimum dan maksimum
    - Tampilkan pesan error inline jika `minPrice > maxPrice` dan keduanya terisi — jangan terapkan filter harga dalam kondisi ini
    - Panggil `onChange` setiap kali nilai filter berubah
    - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.11_

  - [x] 3.3 Buat `components/ConfirmDialog.tsx`
    - Tambahkan `'use client'` directive
    - Terima props: `isOpen: boolean`, `propertyTitle: string`, `onConfirm: () => void`, `onCancel: () => void`
    - Render modal overlay yang hanya tampil saat `isOpen === true`
    - Tampilkan judul properti dalam pesan konfirmasi
    - Render tombol "Hapus" (memanggil `onConfirm`) dan tombol "Batal" (memanggil `onCancel`)
    - _Requirements: 7.1, 7.3_

- [x] 4. Buat `components/PropertyForm.tsx`
  - [x] 4.1 Implementasikan struktur form dan state management
    - Tambahkan `'use client'` directive
    - Terima props `mode: 'add' | 'edit'` dan `id?: string`
    - Definisikan state: `formData: PropertyFormData`, `errors: Partial<Record<keyof PropertyFormData, string>>`, `isSubmitting: boolean`, `submitError: string`
    - Pada mode `edit`: gunakan `useEffect` untuk memanggil `getPropertyById(id)` dan isi `formData`; tampilkan pesan "Properti tidak ditemukan" dengan link ke `/` jika `undefined`
    - Render semua field form: title, description, price, type (dropdown), location, address, bedrooms, bathrooms, landArea, buildingArea, imageUrl, contactName, contactPhone
    - _Requirements: 5.1, 6.1, 6.2_

  - [x] 4.2 Implementasikan logika disable field berdasarkan tipe properti
    - Ketika `type` berubah ke `'tanah'`: set `bedrooms`, `bathrooms`, `buildingArea` ke `0` dan disable field tersebut
    - Ketika `type` berubah ke `'ruko'`: set `bedrooms`, `bathrooms` ke `0` dan disable field tersebut
    - Gunakan `useEffect` yang watch `formData.type` untuk menerapkan logika ini
    - _Requirements: 5.10, 5.11, 6.6, 6.7_

  - [x] 4.3 Implementasikan validasi form dan submit handler
    - Buat fungsi `validateForm(): boolean` yang memvalidasi semua field:
      - `title`: 10–100 karakter
      - `description`: 20–1000 karakter
      - `price`: 10_000_000 – 100_000_000_000_000
      - `contactPhone`: cocok regex `^(\+62|08)\d{8,12}$` via `validatePhone()`
      - `imageUrl`: valid URL via `validateUrl()`
      - `landArea`: harus > 0 jika tipe bukan `tanah`
      - `landArea` dan `buildingArea`: tidak boleh negatif
    - Tampilkan pesan error per field di bawah masing-masing input
    - Submit handler: set `isSubmitting = true`, jalankan validasi, jika lolos panggil `addProperty()` atau `updateProperty()`, tangkap `QuotaExceededError` dan set `submitError`, navigasi ke `/properties/${id}` via `useRouter().push()` dari `next/navigation`
    - Render tombol "Batal" pada mode edit yang navigasi ke `/properties/${id}` tanpa menyimpan
    - Disable submit button saat `isSubmitting === true`
    - _Requirements: 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 5.12, 6.3, 6.4, 6.5_

- [x] 5. Buat `components/PropertyGrid.tsx`
  - [x] 5.1 Implementasikan grid wrapper dengan state dan filter logic
    - Tambahkan `'use client'` directive
    - State: `properties: Property[]`, `filters: FilterState` (initial semua kosong)
    - `useEffect` pada mount: panggil `getProperties()`, set state; jika array kosong panggil `seedSampleData()` lalu panggil `getProperties()` lagi
    - Hitung `filteredProperties` dengan `applyFilters(properties, filters)` — recompute setiap kali `properties` atau `filters` berubah
    - Validasi `minPrice > maxPrice`: jika true, tampilkan pesan error dan skip filter harga (gunakan semua properti tanpa filter harga)
    - Render `<FilterPanel filters={filters} onChange={setFilters} />`
    - Render grid responsif: 1 kolom (default), 2 kolom (sm), 3 kolom (lg) menggunakan Tailwind `grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
    - Render `<PropertyCard>` untuk setiap item di `filteredProperties`
    - Jika `filteredProperties` kosong dan ada filter aktif: tampilkan pesan "Tidak ada properti yang sesuai dengan filter"
    - Jika `properties` kosong: tampilkan pesan "Belum ada properti" dengan link ke `/properties/new`
    - _Requirements: 2.1, 2.2, 2.3, 3.4, 3.5, 3.6, 3.7, 3.8, 3.9, 3.10, 3.11, 3.12_

- [x] 6. Buat halaman listing `app/page.tsx`
  - [x] 6.1 Implementasikan Listing_Page sebagai Server Component shell
    - Hapus konten default Next.js
    - Import `PropertyGrid` dari `@/components/PropertyGrid`
    - Render `<main>` dengan header (nama aplikasi + tombol "Tambah Properti" yang link ke `/properties/new`) dan `<PropertyGrid />`
    - Tidak perlu `'use client'` — ini Server Component
    - _Requirements: 2.1, 2.5, 10.1, 10.5_

- [x] 7. Buat halaman detail `app/properties/[id]/page.tsx`
  - [x] 7.1 Buat Server Component shell untuk Detail_Page
    - Buat folder `app/properties/[id]/`
    - Buat `page.tsx` sebagai Server Component (tanpa `'use client'`)
    - Terima `params: Promise<{ id: string }>`, await params, teruskan `id` ke Client Component `<PropertyDetail id={id} />`
    - Gunakan `PageProps<'/properties/[id]'>` untuk typing
    - _Requirements: 4.1, 10.2_

  - [x] 7.2 Buat Client Component `components/PropertyDetail.tsx`
    - Tambahkan `'use client'` directive
    - Terima prop `id: string`
    - `useEffect` pada mount: panggil `getPropertyById(id)`, set state `property`
    - Jika `property === undefined`: tampilkan "Properti tidak ditemukan" dengan `<Link href="/">` kembali ke listing
    - Tampilkan semua field: gambar (dengan `onError` fallback), judul, deskripsi, harga via `formatRupiah()`, tipe, lokasi, alamat, kamar tidur, kamar mandi, luas tanah, luas bangunan — gunakan `getDisplayValue()` untuk field yang bergantung tipe
    - Tampilkan info kontak: `contactName` dan `contactPhone`
    - Render tombol "Edit Properti" → `<Link href={/properties/${id}/edit}>`
    - Render tombol "Hapus Properti" → buka `<ConfirmDialog>`
    - Pada konfirmasi hapus: panggil `deleteProperty(id)`, navigasi ke `/` via `useRouter().push()`
    - Render `<Link href="/">` "Kembali ke Daftar"
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 7.1, 7.2, 7.3, 10.6_

- [x] 8. Buat halaman tambah `app/properties/new/page.tsx`
  - [x] 8.1 Implementasikan Add_Form page sebagai Server Component shell
    - Buat folder `app/properties/new/`
    - Buat `page.tsx` sebagai Server Component (tanpa `'use client'`)
    - Render `<PropertyForm mode="add" />` dari `@/components/PropertyForm`
    - _Requirements: 5.1, 10.3_

- [x] 9. Buat halaman edit `app/properties/[id]/edit/page.tsx`
  - [x] 9.1 Implementasikan Edit_Form page sebagai Server Component shell
    - Buat folder `app/properties/[id]/edit/`
    - Buat `page.tsx` sebagai Server Component (tanpa `'use client'`)
    - Terima `params: Promise<{ id: string }>`, await params, render `<PropertyForm mode="edit" id={id} />`
    - Gunakan `PageProps<'/properties/[id]/edit'>` untuk typing
    - _Requirements: 6.1, 10.4_

- [-] 10. Property tests untuk komponen dan filter logic
  - [-]* 10.1 Tulis property tests untuk filter logic (`applyFilters`)
    - **Property 4: Filter tipe adalah subset yang benar** — semua hasil filter tipe harus memiliki `type` yang sama persis dengan nilai filter
    - **Property 5: Filter lokasi adalah subset case-insensitive** — semua hasil filter lokasi harus mengandung query secara case-insensitive
    - **Property 6: Filter harga adalah subset dalam range** — semua hasil filter harga harus memiliki `price` dalam `[minPrice, maxPrice]`
    - **Property 7: Reset filter mengembalikan semua properti** — mengosongkan semua filter menghasilkan daftar identik dengan array asli
    - Buat file `__tests__/filter.test.ts`
    - _Requirements: 3.5, 3.6, 3.7, 3.8, 3.9, 3.10_

  - [-]* 10.2 Tulis property tests untuk display logic (`getDisplayValue`)
    - **Property 8: Aturan tampilan tipe tanah** — untuk `type === 'tanah'`, `getDisplayValue` untuk `buildingArea`, `bedrooms`, `bathrooms` harus mengembalikan `"—"`
    - **Property 9: Aturan tampilan tipe ruko** — untuk `type === 'ruko'`, `getDisplayValue` untuk `bedrooms` dan `bathrooms` mengembalikan `"—"`, `buildingArea` mengembalikan nilai numerik
    - Buat file `__tests__/display.test.ts`
    - _Requirements: 4.7, 4.8_

  - [-]* 10.3 Tulis property tests untuk validasi form
    - **Property 10: Aturan disable field form untuk tipe tanah** — ketika `type` diubah ke `'tanah'`, `bedrooms`, `bathrooms`, `buildingArea` harus `0` dan disabled
    - **Property 11: Aturan disable field form untuk tipe ruko** — ketika `type` diubah ke `'ruko'`, `bedrooms` dan `bathrooms` harus `0` dan disabled
    - **Property 12: Validasi form menolak input tidak valid** — untuk sembarang `PropertyFormData` yang melanggar aturan validasi, fungsi validasi harus mengembalikan `errors` yang tidak kosong untuk field yang melanggar
    - Buat file `__tests__/form-validation.test.ts`
    - _Requirements: 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.10, 5.11, 5.12, 6.6, 6.7_

  - [ ]* 10.4 Tulis property test untuk Edit_Form pre-fill
    - **Property 13: Edit form pre-fill round-trip** — untuk sembarang `Property` di storage, ketika `PropertyForm` di-mount dengan `mode="edit"` dan `id` properti tersebut, nilai awal semua field form harus identik dengan data properti yang tersimpan
    - Gunakan `@testing-library/react` untuk render komponen
    - Buat file `__tests__/property-form.test.tsx`
    - _Requirements: 6.1_

- [x] 11. Checkpoint — Pastikan semua tests pass
  - Jalankan `npm run test` dan pastikan semua test lulus
  - Tanyakan kepada user jika ada pertanyaan sebelum melanjutkan

- [-] 12. Integrasi dan polish
  - [-] 12.1 Update `app/layout.tsx` dengan metadata dan styling global
    - Update `metadata` dengan title "Property Listing App" dan description yang sesuai
    - Pastikan `lang="id"` pada tag `<html>`
    - Pastikan font dan styling global sudah benar
    - _Requirements: 10.7_

  - [-] 12.2 Verifikasi navigasi dan routing end-to-end
    - Pastikan semua `<Link>` menggunakan `next/link` (bukan `<a>` biasa)
    - Pastikan `useRouter` diimport dari `next/navigation` (bukan `next/router`)
    - Pastikan semua page dengan dynamic params menggunakan `params: Promise<{id: string}>` dan `await params` (Server Component) atau `useParams()` hook (Client Component)
    - Verifikasi tidak ada penggunaan tipe `any` di seluruh source file
    - _Requirements: 2.4, 4.5, 4.6, 10.6, 10.7, 10.8_

  - [ ] 12.3 Verifikasi responsivitas dan aksesibilitas dasar
    - Pastikan grid listing responsif: 1 kolom mobile, 2 kolom tablet, 3 kolom desktop
    - Pastikan semua `<img>` memiliki atribut `alt` yang deskriptif
    - Pastikan semua form input memiliki `<label>` yang terhubung via `htmlFor`/`id`
    - Pastikan tombol memiliki teks yang deskriptif
    - _Requirements: 2.1, 2.2_

- [ ] 13. Final checkpoint — Pastikan semua tests pass
  - Jalankan `npm run test` dan pastikan semua test lulus
  - Tanyakan kepada user jika ada pertanyaan

## Notes

- Task bertanda `*` bersifat opsional dan dapat dilewati untuk MVP yang lebih cepat
- Setiap task mereferensikan requirement spesifik untuk traceability
- `params` di page.tsx adalah `Promise<{id: string}>` — wajib `await` di Server Component atau `useParams()` di Client Component (konvensi Next.js 15+)
- `useRouter` harus diimport dari `next/navigation`, bukan `next/router`
- Semua komponen yang mengakses localStorage wajib `'use client'`
- Property tests menggunakan fast-check dengan minimum 100 iterasi per test

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1"] },
    { "id": 1, "tasks": ["1.2", "1.3"] },
    { "id": 2, "tasks": ["2.1"] },
    { "id": 3, "tasks": ["2.2", "2.3", "3.1", "3.2", "3.3"] },
    { "id": 4, "tasks": ["4.1", "4.2"] },
    { "id": 5, "tasks": ["4.3", "5.1"] },
    { "id": 6, "tasks": ["6.1", "8.1"] },
    { "id": 7, "tasks": ["7.1", "9.1"] },
    { "id": 8, "tasks": ["7.2"] },
    { "id": 9, "tasks": ["10.1", "10.2", "10.3"] },
    { "id": 10, "tasks": ["10.4", "12.1"] },
    { "id": 11, "tasks": ["12.2", "12.3"] }
  ]
}
```
