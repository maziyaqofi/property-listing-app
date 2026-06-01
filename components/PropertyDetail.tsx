'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Property } from '@/types/property'
import { getPropertyById, deleteProperty } from '@/lib/storage'
import { formatRupiah, getDisplayValue } from '@/lib/utils'
import ConfirmDialog from '@/components/ConfirmDialog'

interface PropertyDetailProps {
  id: string
}

export default function PropertyDetail({ id }: PropertyDetailProps) {
  const router = useRouter()
  const [property, setProperty] = useState<Property | undefined>(undefined)
  const [loaded, setLoaded] = useState(false)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  useEffect(() => {
    const found = getPropertyById(id)
    setProperty(found)
    setLoaded(true)
  }, [id])

  const handleDeleteConfirm = () => {
    deleteProperty(id)
    router.push('/')
  }

  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.src =
      'https://placehold.co/800x500/e4e4e7/71717a?text=No+Image'
    e.currentTarget.onerror = null
  }

  // Belum selesai loading
  if (!loaded) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <p className="text-gray-500">Memuat...</p>
        </div>
      </main>
    )
  }

  // Properti tidak ditemukan
  if (property === undefined) {
    return (
      <main className="min-h-screen bg-gray-50">
        <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
          <p className="mb-4 text-lg text-gray-700">Properti tidak ditemukan</p>
          <Link
            href="/"
            className="text-blue-600 underline hover:text-blue-800"
          >
            Kembali ke Daftar
          </Link>
        </div>
      </main>
    )
  }

  const bedroomsDisplay = getDisplayValue(property.type, 'bedrooms', property.bedrooms)
  const bathroomsDisplay = getDisplayValue(property.type, 'bathrooms', property.bathrooms)
  const buildingAreaDisplay = getDisplayValue(property.type, 'buildingArea', property.buildingArea)

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Back link */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-sm text-blue-600 hover:text-blue-800"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 18l-6-6 6-6" />
            </svg>
            Kembali ke Daftar
          </Link>
        </div>

        <div className="overflow-hidden rounded-xl bg-white shadow-sm">
          {/* Image */}
          <div className="relative h-64 w-full overflow-hidden bg-zinc-100 sm:h-80 lg:h-96">
            <img
              src={
                property.imageUrl ||
                'https://placehold.co/800x500/e4e4e7/71717a?text=No+Image'
              }
              alt={property.title}
              onError={handleImageError}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="p-6 sm:p-8">
            {/* Title */}
            <h1 className="mb-2 text-2xl font-bold text-gray-900 sm:text-3xl">
              {property.title}
            </h1>

            {/* Price */}
            <p className="mb-4 text-2xl font-bold text-blue-600">
              {formatRupiah(property.price)}
            </p>

            {/* Type & Location */}
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center rounded-full bg-zinc-100 px-3 py-1 text-sm font-medium capitalize text-zinc-700">
                {property.type}
              </span>
              <span className="flex items-center gap-1 text-sm text-gray-600">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  className="h-4 w-4 shrink-0"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {property.location}
              </span>
            </div>

            {/* Address */}
            <p className="mb-6 text-sm text-gray-600">{property.address}</p>

            {/* Description */}
            <div className="mb-6">
              <h2 className="mb-2 text-base font-semibold text-gray-900">
                Deskripsi
              </h2>
              <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">
                {property.description}
              </p>
            </div>

            {/* Property Details */}
            <div className="mb-6">
              <h2 className="mb-3 text-base font-semibold text-gray-900">
                Detail Properti
              </h2>
              <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Kamar Tidur</dt>
                  <dd className="mt-1 text-sm font-medium text-gray-900">
                    {bedroomsDisplay}
                  </dd>
                </div>
                <div className="rounded-lg bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Kamar Mandi</dt>
                  <dd className="mt-1 text-sm font-medium text-gray-900">
                    {bathroomsDisplay}
                  </dd>
                </div>
                <div className="rounded-lg bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Luas Tanah</dt>
                  <dd className="mt-1 text-sm font-medium text-gray-900">
                    {property.landArea} m²
                  </dd>
                </div>
                <div className="rounded-lg bg-gray-50 p-3">
                  <dt className="text-xs text-gray-500">Luas Bangunan</dt>
                  <dd className="mt-1 text-sm font-medium text-gray-900">
                    {buildingAreaDisplay === '—'
                      ? '—'
                      : `${buildingAreaDisplay} m²`}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Contact Info */}
            <div className="mb-8 rounded-lg border border-gray-200 p-4">
              <h2 className="mb-3 text-base font-semibold text-gray-900">
                Informasi Kontak
              </h2>
              <div className="flex flex-col gap-1 text-sm text-gray-700">
                <p>
                  <span className="font-medium">Nama:</span>{' '}
                  {property.contactName}
                </p>
                <p>
                  <span className="font-medium">Telepon:</span>{' '}
                  {property.contactPhone}
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap gap-3">
              <Link
                href={`/properties/${id}/edit`}
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              >
                Edit Properti
              </Link>
              <button
                type="button"
                onClick={() => setIsDialogOpen(true)}
                className="rounded-md border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2"
              >
                Hapus Properti
              </button>
            </div>
          </div>
        </div>
      </div>

      <ConfirmDialog
        isOpen={isDialogOpen}
        propertyTitle={property.title}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setIsDialogOpen(false)}
      />
    </main>
  )
}
