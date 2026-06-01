'use client'

import type { FilterState, PropertyType } from '@/types/property'

interface FilterPanelProps {
  filters: FilterState
  onChange: (filters: FilterState) => void
}

const PROPERTY_TYPES: { value: PropertyType | ''; label: string }[] = [
  { value: '', label: 'Semua Tipe' },
  { value: 'rumah', label: 'Rumah' },
  { value: 'apartemen', label: 'Apartemen' },
  { value: 'tanah', label: 'Tanah' },
  { value: 'ruko', label: 'Ruko' },
]

export default function FilterPanel({ filters, onChange }: FilterPanelProps) {
  const hasPriceError =
    filters.minPrice !== '' &&
    filters.maxPrice !== '' &&
    filters.minPrice > filters.maxPrice

  function handleTypeChange(e: React.ChangeEvent<HTMLSelectElement>) {
    onChange({ ...filters, type: e.target.value as PropertyType | '' })
  }

  function handleLocationChange(e: React.ChangeEvent<HTMLInputElement>) {
    onChange({ ...filters, location: e.target.value })
  }

  function handleMinPriceChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    onChange({ ...filters, minPrice: raw === '' ? '' : Number(raw) })
  }

  function handleMaxPriceChange(e: React.ChangeEvent<HTMLInputElement>) {
    const raw = e.target.value
    onChange({ ...filters, maxPrice: raw === '' ? '' : Number(raw) })
  }

  return (
    <div className="bg-white rounded-lg shadow p-4 mb-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Filter Properti</h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Tipe Properti */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-type" className="text-sm font-medium text-gray-700">
            Tipe Properti
          </label>
          <select
            id="filter-type"
            value={filters.type}
            onChange={handleTypeChange}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            {PROPERTY_TYPES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        {/* Lokasi */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-location" className="text-sm font-medium text-gray-700">
            Lokasi
          </label>
          <input
            id="filter-location"
            type="text"
            value={filters.location}
            onChange={handleLocationChange}
            placeholder="Cari lokasi..."
            className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          />
        </div>

        {/* Harga Minimum */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-min-price" className="text-sm font-medium text-gray-700">
            Harga Minimum (Rp)
          </label>
          <input
            id="filter-min-price"
            type="number"
            min={0}
            value={filters.minPrice === '' ? '' : filters.minPrice}
            onChange={handleMinPriceChange}
            placeholder="Contoh: 500000000"
            className={`rounded-md border px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              hasPriceError ? 'border-red-500' : 'border-gray-300'
            }`}
          />
        </div>

        {/* Harga Maksimum */}
        <div className="flex flex-col gap-1">
          <label htmlFor="filter-max-price" className="text-sm font-medium text-gray-700">
            Harga Maksimum (Rp)
          </label>
          <input
            id="filter-max-price"
            type="number"
            min={0}
            value={filters.maxPrice === '' ? '' : filters.maxPrice}
            onChange={handleMaxPriceChange}
            placeholder="Contoh: 2000000000"
            className={`rounded-md border px-3 py-2 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 ${
              hasPriceError ? 'border-red-500' : 'border-gray-300'
            }`}
          />
        </div>
      </div>

      {/* Inline error for invalid price range */}
      {hasPriceError && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          Harga minimum tidak boleh melebihi harga maksimum. Filter harga tidak diterapkan.
        </p>
      )}
    </div>
  )
}
