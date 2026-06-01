'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import type { Property, FilterState } from '@/types/property'
import { getProperties, seedSampleData } from '@/lib/storage'
import { applyFilters } from '@/lib/utils'
import FilterPanel from '@/components/FilterPanel'
import PropertyCard from '@/components/PropertyCard'

const INITIAL_FILTERS: FilterState = {
  type: '',
  location: '',
  minPrice: '',
  maxPrice: '',
}

function hasActiveFilter(filters: FilterState): boolean {
  return (
    filters.type !== '' ||
    filters.location !== '' ||
    filters.minPrice !== '' ||
    filters.maxPrice !== ''
  )
}

export default function PropertyGrid() {
  const [properties, setProperties] = useState<Property[]>([])
  const [filters, setFilters] = useState<FilterState>(INITIAL_FILTERS)

  useEffect(() => {
    let data = getProperties()
    if (data.length === 0) {
      seedSampleData()
      data = getProperties()
    }
    setProperties(data)
  }, [])

  const hasPriceError =
    filters.minPrice !== '' &&
    filters.maxPrice !== '' &&
    filters.minPrice > filters.maxPrice

  const filteredProperties = useMemo(() => {
    if (hasPriceError) {
      // Skip price filter when minPrice > maxPrice
      const filtersWithoutPrice: FilterState = {
        ...filters,
        minPrice: '',
        maxPrice: '',
      }
      return applyFilters(properties, filtersWithoutPrice)
    }
    return applyFilters(properties, filters)
  }, [properties, filters, hasPriceError])

  if (properties.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="mb-4 text-lg text-gray-600">Belum ada properti</p>
        <Link
          href="/properties/new"
          className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Tambah Properti Pertama
        </Link>
      </div>
    )
  }

  return (
    <div>
      <FilterPanel filters={filters} onChange={setFilters} />

      {hasPriceError && (
        <p role="alert" className="mb-4 text-sm text-red-600">
          Harga minimum tidak boleh melebihi harga maksimum. Filter harga tidak diterapkan.
        </p>
      )}

      {filteredProperties.length === 0 && hasActiveFilter(filters) ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <p className="text-lg text-gray-600">
            Tidak ada properti yang sesuai dengan filter
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((property) => (
            <PropertyCard key={property.id} property={property} />
          ))}
        </div>
      )}
    </div>
  )
}
