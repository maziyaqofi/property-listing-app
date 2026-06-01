# Design Document: Property Listing App

## Overview

Property Listing App adalah aplikasi web listing properti sederhana yang dibangun di atas **Next.js 16** (App Router), **TypeScript strict mode**, dan **Tailwind CSS**. Seluruh data disimpan di `localStorage` browser — tidak ada backend, database, atau API server.

Aplikasi ini memiliki dua peran pengguna secara kontekstual:
- **Penjual** — mengelola listing (tambah, edit, hapus) melalui form-form yang tersedia.
- **Pembeli** — menelusuri, memfilter, dan melihat detail properti.

### Keputusan Desain Utama

**Semua data dari localStorage → Client Components.** Karena `localStorage` adalah browser-only API, setiap komponen yang membaca atau menulis data properti harus dideklarasikan sebagai Client Component (`'use client'`). Halaman-halaman Next.js (page.tsx) bisa tetap menjadi Server Component yang hanya merender shell statis, lalu mendelegasikan rendering data ke Client Component di dalamnya.

**params dan searchParams sebagai Promise.** Sesuai konvensi Next.js 15+, `params` dan `searchParams` di page.tsx bertipe `Promise<...>` dan harus di-`await` (di Server Component) atau dibaca dengan `React.use()` (di Client Component).

**Tidak ada state management library.** State dikelola dengan `useState` dan `useEffect` bawaan React. Data properti dibaca ulang dari `localStorage` setiap kali komponen yang relevan di-mount.

**Tidak ada library UI eksternal.** Semua styling menggunakan Tailwind CSS utility classes.

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Browser                              │
│                                                             │
│  ┌──────────────────────────────────────────────────────┐   │
│  │              Next.js App Router                      │   │
│  │                                                      │   │
│  │  Server Components (shell/layout)                    │   │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────────┐  │   │
│  │  │ app/       │  │ app/       │  │ app/           │  │   │
│  │  │ page.tsx   │  │ properties/│  │ properties/    │  │   │
│  │  │ (Server)   │  │ [id]/      │  │ [id]/edit/     │  │   │
│  │  │            │  │ page.tsx   │  │ page.tsx       │  │   │
│  │  └─────┬──────┘  │ (Server)   │  │ (Server)       │  │   │
│  │        │         └─────┬──────┘  └───────┬────────┘  │   │
│  │        ▼               ▼                 ▼           │   │
│  │  Client Components (interaktif, akses localStorage)  │   │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────────┐  │   │
│  │  │ PropertyGrid│  │ Detail     │  │ PropertyForm   │  │   │
│  │  │ FilterPanel │  │ (client)   │  │ (client)       │  │   │
│  │  │ PropertyCard│  │ ConfirmDlg │  │                │  │   │
│  │  └─────┬──────┘  └─────┬──────┘  └───────┬────────┘  │   │
│  │        │               │                 │           │   │
│  │        └───────────────┴─────────────────┘           │   │
│  │                        │                             │   │
│  │                        ▼                             │   │
│  │              lib/storage.ts (Property_Store)         │   │
│  │              lib/utils.ts (formatRupiah, dll)        │   │
│  │                        │                             │   │
│  │                        ▼                             │   │
│  │                   localStorage                       │   │
│  │              key: "property_listings"                │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### Alur Data

1. Client Component di-mount di browser.
2. `useEffect` memanggil `getProperties()` dari `lib/storage.ts`.
3. `getProperties()` membaca `localStorage["property_listings"]`, mem-parse JSON, dan mengembalikan `Property[]`.
4. State komponen diperbarui, UI di-render ulang.
5. Operasi tulis (add/update/delete) memanggil fungsi storage yang sesuai, lalu memperbarui state lokal.

---

## Components and Interfaces

### Struktur Folder

```
app/
  page.tsx                    ← Listing_Page (Server Component shell)
  layout.tsx                  ← Root layout
  properties/
    new/
      page.tsx                ← Add_Form page (Server Component shell)
    [id]/
      page.tsx                ← Detail_Page (Server Component shell)
      edit/
        page.tsx              ← Edit_Form page (Server Component shell)
components/
  PropertyCard.tsx            ← Kartu properti untuk grid ('use client')
  PropertyForm.tsx            ← Form reusable untuk tambah/edit ('use client')
  FilterPanel.tsx             ← Panel filter dan pencarian ('use client')
  ConfirmDialog.tsx           ← Dialog konfirmasi hapus ('use client')
  PropertyGrid.tsx            ← Grid wrapper dengan filter ('use client')
types/
  property.ts                 ← Interface Property dan tipe terkait
lib/
  storage.ts                  ← CRUD localStorage (Property_Store)
  utils.ts                    ← formatRupiah, validatePhone, dll
```

### Halaman (Pages)

#### `app/page.tsx` — Listing_Page

Server Component. Merender shell halaman dan menyertakan `<PropertyGrid />` sebagai Client Component yang mengelola seluruh logika listing dan filter.

```tsx
// Server Component — tidak perlu 'use client'
import PropertyGrid from '@/components/PropertyGrid'

export default function Home() {
  return (
    <main>
      <header>...</header>
      <PropertyGrid />
    </main>
  )
}
```

#### `app/properties/[id]/page.tsx` — Detail_Page

Server Component shell. Menerima `params` sebagai `Promise<{ id: string }>` sesuai konvensi Next.js 15+. Mendelegasikan rendering ke Client Component `PropertyDetail`.

```tsx
// Server Component
export default async function DetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <PropertyDetail id={id} />
}
```

#### `app/properties/new/page.tsx` — Add_Form

Server Component shell yang merender `<PropertyForm mode="add" />`.

#### `app/properties/[id]/edit/page.tsx` — Edit_Form

Server Component shell. Menerima `params` sebagai `Promise<{ id: string }>`, meneruskan `id` ke `<PropertyForm mode="edit" id={id} />`.

### Komponen (Components)

#### `components/PropertyGrid.tsx` — `'use client'`

Komponen utama halaman listing. Mengelola state properti dan filter.

**Props:** tidak ada (membaca langsung dari localStorage)

**State:**
- `properties: Property[]` — semua properti dari storage
- `filteredProperties: Property[]` — hasil setelah filter diterapkan
- `filters: FilterState` — nilai filter aktif saat ini

**Behavior:**
- `useEffect` pada mount: panggil `getProperties()`, set state, jalankan `seedSampleData()` jika storage kosong.
- Setiap perubahan `filters` memicu re-filter.

#### `components/FilterPanel.tsx` — `'use client'`

Panel filter dengan dropdown tipe, input lokasi, dan input range harga.

**Props:**
```typescript
interface FilterPanelProps {
  filters: FilterState
  onChange: (filters: FilterState) => void
}
```

**FilterState:**
```typescript
interface FilterState {
  type: PropertyType | ''
  location: string
  minPrice: number | ''
  maxPrice: number | ''
}
```

#### `components/PropertyCard.tsx` — `'use client'`

Kartu properti untuk ditampilkan dalam grid. Menggunakan `<Link>` dari `next/link` untuk navigasi ke Detail_Page.

**Props:**
```typescript
interface PropertyCardProps {
  property: Property
}
```

**Menampilkan:** gambar (dengan fallback placeholder), judul, harga terformat, lokasi, tipe, luas tanah.

#### `components/PropertyForm.tsx` — `'use client'`

Form reusable untuk Add_Form dan Edit_Form. Mengelola state form, validasi, dan submit.

**Props:**
```typescript
interface PropertyFormProps {
  mode: 'add' | 'edit'
  id?: string  // hanya untuk mode edit
}
```

**State:**
- `formData: PropertyFormData` — nilai field form
- `errors: Partial<Record<keyof PropertyFormData, string>>` — pesan error per field
- `isSubmitting: boolean`

**Behavior:**
- Mode `edit`: pada mount, panggil `getPropertyById(id)` dan isi `formData`.
- Ketika `type` berubah ke `'tanah'`: set `bedrooms`, `bathrooms`, `buildingArea` ke `0` dan disable field tersebut.
- Ketika `type` berubah ke `'ruko'`: set `bedrooms`, `bathrooms` ke `0` dan disable field tersebut.
- Submit: validasi semua field, jika lolos panggil `addProperty()` atau `updateProperty()`, lalu navigasi ke Detail_Page menggunakan `useRouter()`.

#### `components/ConfirmDialog.tsx` — `'use client'`

Dialog modal konfirmasi hapus.

**Props:**
```typescript
interface ConfirmDialogProps {
  isOpen: boolean
  propertyTitle: string
  onConfirm: () => void
  onCancel: () => void
}
```

---

## Data Models

### `types/property.ts`

```typescript
export type PropertyType = 'rumah' | 'apartemen' | 'tanah' | 'ruko';

export interface Property {
  id: string;                  // UUID v4
  title: string;               // 10–100 karakter
  description: string;         // 20–1000 karakter
  price: number;               // 10_000_000 – 100_000_000_000_000
  type: PropertyType;
  location: string;            // max 500 karakter
  address: string;             // max 500 karakter
  bedrooms: number;            // integer 0–99
  bathrooms: number;           // integer 0–99
  landArea: number;            // 0–999_999 m²
  buildingArea: number;        // 0–999_999 m²
  imageUrl: string;            // max 2048 karakter, http/https
  contactName: string;         // max 255 karakter
  contactPhone: string;        // max 20 karakter, format Indonesia
  createdAt: string;           // UTC ISO 8601: YYYY-MM-DDTHH:mm:ss.sssZ
  updatedAt: string;           // UTC ISO 8601: YYYY-MM-DDTHH:mm:ss.sssZ
}

export type PropertyFormData = Omit<Property, 'id' | 'createdAt' | 'updatedAt'>;
```

### `lib/storage.ts` — Property_Store

Semua fungsi di file ini beroperasi pada `localStorage` dan harus dipanggil hanya dari Client Components.

```typescript
const STORAGE_KEY = 'property_listings';

// Baca semua properti dari localStorage
export function getProperties(): Property[]

// Cari properti berdasarkan id
export function getPropertyById(id: string): Property | undefined

// Tambah properti baru dengan UUID baru
// Melempar Error jika localStorage.setItem gagal (quota exceeded)
export function addProperty(data: PropertyFormData): Property

// Update properti yang ada, memperbarui updatedAt
// Mengembalikan null jika id tidak ditemukan
export function updateProperty(id: string, data: PropertyFormData): Property | null

// Hapus properti berdasarkan id (idempoten — tidak error jika tidak ditemukan)
export function deleteProperty(id: string): void

// Isi 3 data contoh jika storage kosong
export function seedSampleData(): void
```

**Implementasi `getProperties()`:**
```typescript
export function getProperties(): Property[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as Property[]
  } catch {
    return []
  }
}
```

**Implementasi `addProperty()`:**
```typescript
export function addProperty(data: PropertyFormData): Property {
  const properties = getProperties()
  const now = new Date().toISOString()
  const newProperty: Property = {
    ...data,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  }
  const updated = [...properties, newProperty]
  // Melempar jika quota exceeded — pemanggil harus menangkap
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated))
  return newProperty
}
```

### `lib/utils.ts`

```typescript
// Format angka ke "Rp X.XXX.XXX" menggunakan Intl.NumberFormat id-ID
export function formatRupiah(amount: number): string

// Validasi format nomor telepon Indonesia: ^(\+62|08)\d{8,12}$
export function validatePhone(phone: string): boolean

// Validasi URL http/https
export function validateUrl(url: string): boolean
```

**Implementasi `formatRupiah()`:**
```typescript
export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}
```

**Implementasi `validatePhone()`:**
```typescript
export function validatePhone(phone: string): boolean {
  return /^(\+62|08)\d{8,12}$/.test(phone)
}
```

**Implementasi `validateUrl()`:**
```typescript
export function validateUrl(url: string): boolean {
  return /^https?:\/\/.+/.test(url)
}
```

### Aturan Bisnis Tipe Properti

| Tipe | bedrooms | bathrooms | buildingArea |
|------|----------|-----------|--------------|
| `rumah` | wajib > 0 | wajib > 0 | wajib > 0 |
| `apartemen` | wajib > 0 | wajib > 0 | wajib > 0 |
| `tanah` | otomatis 0, disabled | otomatis 0, disabled | otomatis 0, disabled |
| `ruko` | otomatis 0, disabled | otomatis 0, disabled | boleh > 0 |

### Aturan Tampilan Detail

| Tipe | bedrooms/bathrooms | buildingArea |
|------|--------------------|--------------|
| `tanah` | tampilkan `"—"` | tampilkan `"—"` |
| `ruko` | tampilkan `"—"` | tampilkan nilai |
| lainnya | tampilkan nilai | tampilkan nilai |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Storage round-trip

*For any* array `Property[]` yang valid yang disimpan ke `localStorage`, memanggil `getProperties()` harus mengembalikan array yang ekuivalen secara struktural dengan array yang disimpan.

**Validates: Requirements 1.3**

---

### Property 2: UUID uniqueness

*For any* N pemanggilan `addProperty()` dengan data yang berbeda-beda, semua `id` yang dihasilkan harus unik — tidak ada dua properti dengan `id` yang sama.

**Validates: Requirements 1.5**

---

### Property 3: Timestamp invariant pada update

*For any* `Property` yang ada di storage, setelah `updateProperty()` dipanggil, nilai `createdAt` harus tetap sama dengan sebelumnya, dan nilai `updatedAt` harus lebih besar atau sama dengan `createdAt`.

**Validates: Requirements 1.7**

---

### Property 4: Filter tipe adalah subset yang benar

*For any* array `Property[]` dan nilai `type` filter yang dipilih, semua properti dalam hasil filter harus memiliki `type` yang sama persis dengan nilai filter yang dipilih.

**Validates: Requirements 3.5**

---

### Property 5: Filter lokasi adalah subset case-insensitive

*For any* array `Property[]` dan string query lokasi, semua properti dalam hasil filter harus memiliki `location` yang mengandung query tersebut secara case-insensitive.

**Validates: Requirements 3.6**

---

### Property 6: Filter harga adalah subset dalam range

*For any* array `Property[]`, nilai `minPrice`, dan nilai `maxPrice` yang valid (minPrice ≤ maxPrice), semua properti dalam hasil filter harus memiliki `price` dalam rentang `[minPrice, maxPrice]`.

**Validates: Requirements 3.7, 3.8, 3.9**

---

### Property 7: Reset filter mengembalikan semua properti

*For any* array `Property[]` dan kombinasi filter apapun, mengosongkan semua filter harus menghasilkan daftar yang identik dengan array asli tanpa filter.

**Validates: Requirements 3.10**

---

### Property 8: Aturan tampilan tipe tanah

*For any* `Property` dengan `type === 'tanah'`, fungsi yang menentukan nilai tampilan untuk `buildingArea`, `bedrooms`, dan `bathrooms` harus mengembalikan `"—"`.

**Validates: Requirements 4.7, 4.8**

---

### Property 9: Aturan tampilan tipe ruko

*For any* `Property` dengan `type === 'ruko'`, fungsi yang menentukan nilai tampilan untuk `bedrooms` dan `bathrooms` harus mengembalikan `"—"`, sedangkan `buildingArea` mengembalikan nilai numeriknya.

**Validates: Requirements 4.8**

---

### Property 10: Aturan disable field form untuk tipe tanah

*For any* state form, ketika `type` diubah menjadi `'tanah'`, nilai `bedrooms`, `bathrooms`, dan `buildingArea` harus menjadi `0` dan field-field tersebut harus dalam kondisi disabled.

**Validates: Requirements 5.10, 6.6**

---

### Property 11: Aturan disable field form untuk tipe ruko

*For any* state form, ketika `type` diubah menjadi `'ruko'`, nilai `bedrooms` dan `bathrooms` harus menjadi `0` dan field-field tersebut harus dalam kondisi disabled.

**Validates: Requirements 5.11, 6.7**

---

### Property 12: Validasi form menolak input tidak valid

*For any* `PropertyFormData` yang melanggar aturan validasi (title < 10 karakter, price < 10.000.000, phone tidak cocok pola, dll.), fungsi validasi harus mengembalikan objek errors yang tidak kosong untuk field yang melanggar.

**Validates: Requirements 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.12**

---

### Property 13: Edit form pre-fill round-trip

*For any* `Property` yang ada di storage, ketika Edit_Form di-mount dengan `id` properti tersebut, nilai awal semua field form harus identik dengan data properti yang tersimpan.

**Validates: Requirements 6.1**

---

### Property 14: deleteProperty adalah idempoten

*For any* string `id` yang tidak ada di storage, memanggil `deleteProperty(id)` tidak boleh melempar exception dan tidak boleh mengubah isi storage.

**Validates: Requirements 7.4**

---

### Property 15: Phone_Validator menerima semua nomor valid dengan prefix 08

*For any* string dengan format `08` diikuti 8–12 digit angka, `validatePhone()` harus mengembalikan `true`.

**Validates: Requirements 8.2**

---

### Property 16: Phone_Validator menerima semua nomor valid dengan prefix +62

*For any* string dengan format `+62` diikuti 8–12 digit angka, `validatePhone()` harus mengembalikan `true`.

**Validates: Requirements 8.3**

---

### Property 17: Phone_Validator menolak semua input tidak valid

*For any* string yang tidak cocok dengan pola `^(\+62|08)\d{8,12}$` (termasuk string kosong, prefix salah, karakter non-digit setelah prefix), `validatePhone()` harus mengembalikan `false`.

**Validates: Requirements 8.4, 8.5, 8.6**

---

### Property 18: Phone_Validator adalah idempoten

*For any* string yang `validatePhone()` mengembalikan `true`, memanggil `validatePhone()` kembali pada string yang sama harus tetap mengembalikan `true`.

**Validates: Requirements 8.7**

---

### Property 19: Rupiah_Formatter round-trip

*For any* angka bulat positif `n` yang merupakan harga properti valid (≥ 10.000.000), mem-parse kembali output `formatRupiah(n)` dengan menghapus prefix `"Rp\u00a0"` dan semua titik harus menghasilkan angka semula `n`.

**Validates: Requirements 9.4**

---

### Property 20: Rupiah_Formatter konsisten dengan Intl.NumberFormat

*For any* angka valid `n`, `formatRupiah(n)` harus menghasilkan output yang identik dengan `new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(n)`.

**Validates: Requirements 9.5**

---

**Property Reflection — Konsolidasi:**

Setelah review, beberapa properti dapat dikonsolidasikan:
- Property 4, 5, 6 bisa diuji secara terpisah karena menguji dimensi filter yang berbeda, namun Property 6 sudah mencakup AND logic (Req 3.9) sehingga tidak perlu properti terpisah untuk 3.7 dan 3.8.
- Property 8 dan 9 menguji tipe yang berbeda (`tanah` vs `ruko`) dengan aturan yang berbeda, sehingga tetap dipisah.
- Property 15, 16, 17 menguji kasus yang berbeda dari Phone_Validator dan tetap dipisah untuk kejelasan.

---

## Error Handling

### localStorage Tidak Tersedia

`getProperties()` membungkus seluruh operasi dalam `try/catch`. Jika `localStorage` tidak tersedia (misalnya di SSR atau private browsing yang ketat) atau JSON parsing gagal, fungsi mengembalikan `[]` tanpa melempar exception.

### Quota Exceeded

`addProperty()` dan `updateProperty()` membiarkan `QuotaExceededError` dari `localStorage.setItem()` merambat ke pemanggil. Komponen form harus menangkap error ini dan menampilkan pesan kepada pengguna.

```typescript
// Di PropertyForm.tsx
try {
  addProperty(formData)
  router.push(`/properties/${newProperty.id}`)
} catch (error) {
  setSubmitError('Gagal menyimpan: penyimpanan browser penuh.')
}
```

### Properti Tidak Ditemukan

- `getPropertyById()` mengembalikan `undefined` jika id tidak ditemukan.
- `updateProperty()` mengembalikan `null` jika id tidak ditemukan.
- `deleteProperty()` tidak melakukan apa-apa jika id tidak ditemukan (idempoten).
- Detail_Page dan Edit_Form menampilkan pesan "Properti tidak ditemukan" beserta link kembali ke Listing_Page jika `getPropertyById()` mengembalikan `undefined`.

### Validasi Form

Validasi dilakukan di sisi client sebelum submit. Setiap field yang gagal validasi menampilkan pesan error di bawah field tersebut. Submit button dinonaktifkan selama `isSubmitting === true`.

### Gambar Gagal Dimuat

`<img>` tag menggunakan `onError` handler untuk mengganti `src` dengan URL placeholder jika gambar gagal dimuat.

---

## Testing Strategy

### Pendekatan Dual Testing

Pengujian menggunakan dua pendekatan yang saling melengkapi:
1. **Unit tests** — untuk contoh spesifik, edge case, dan kondisi error.
2. **Property-based tests** — untuk properti universal yang harus berlaku di semua input.

### Library

- **Test runner:** [Vitest](https://vitest.dev/) — kompatibel dengan Next.js dan TypeScript.
- **Property-based testing:** [fast-check](https://fast-check.io/) — library PBT untuk JavaScript/TypeScript.
- **DOM testing:** [@testing-library/react](https://testing-library.com/docs/react-testing-library/intro/) untuk komponen React.

### Konfigurasi Property Tests

Setiap property test dikonfigurasi dengan minimum **100 iterasi** (default fast-check adalah 100). Setiap test diberi tag komentar yang mereferensikan properti di design document:

```typescript
// Feature: property-listing, Property 1: Storage round-trip
it.prop([fc.array(arbitraryProperty)])('round-trip', (properties) => {
  // ...
})
```

### Unit Tests

Fokus pada:
- Contoh spesifik: `formatRupiah(450000000) === "Rp 450.000.000"`
- Edge case: `getProperties()` dengan JSON rusak mengembalikan `[]`
- Integrasi komponen: render PropertyCard dengan data properti, verifikasi field ditampilkan
- State kosong: Listing_Page tanpa properti menampilkan pesan dan link Add_Form

### Property Tests

Setiap properti di bagian Correctness Properties diimplementasikan sebagai satu property-based test menggunakan fast-check. Generator (arbitrary) yang diperlukan:

```typescript
// Arbitrary untuk PropertyFormData yang valid
const arbitraryPropertyFormData: fc.Arbitrary<PropertyFormData>

// Arbitrary untuk Property yang valid (dengan id, createdAt, updatedAt)
const arbitraryProperty: fc.Arbitrary<Property>

// Arbitrary untuk nomor telepon valid Indonesia
const arbitraryValidPhone: fc.Arbitrary<string>

// Arbitrary untuk nomor telepon tidak valid
const arbitraryInvalidPhone: fc.Arbitrary<string>

// Arbitrary untuk harga properti valid
const arbitraryValidPrice: fc.Arbitrary<number>
```

### Cakupan Test per Modul

| Modul | Unit Tests | Property Tests |
|-------|-----------|----------------|
| `lib/storage.ts` | Error handling, seed data | Properties 1, 2, 3, 14 |
| `lib/utils.ts` | Contoh spesifik formatRupiah | Properties 15–20 |
| Filter logic | Edge case min > max | Properties 4, 5, 6, 7 |
| Form validation | Contoh valid/invalid | Properties 10, 11, 12 |
| Display logic | Contoh per tipe | Properties 8, 9 |
| `components/PropertyForm.tsx` | Pre-fill, submit | Property 13 |
