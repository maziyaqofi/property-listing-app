'use client'

import Link from 'next/link'
import type { Property } from '@/types/property'
import { formatRupiah } from '@/lib/utils'

interface PropertyCardProps {
  property: Property
}

export default function PropertyCard({ property }: PropertyCardProps) {
  const handleImageError = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.src =
      'https://placehold.co/400x300/e4e4e7/71717a?text=No+Image'
    e.currentTarget.onerror = null // prevent infinite loop if placeholder also fails
  }

  return (
    <Link
      href={`/properties/${property.id}`}
      className="group block rounded-xl border border-zinc-200 bg-white shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-950"
    >
      {/* Image */}
      <div className="relative h-48 w-full overflow-hidden rounded-t-xl bg-zinc-100">
        <img
          src={property.imageUrl || 'https://placehold.co/400x300/e4e4e7/71717a?text=No+Image'}
          alt={property.title}
          onError={handleImageError}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Title */}
        <h2 className="mb-1 line-clamp-2 text-base font-semibold leading-snug text-zinc-900">
          {property.title}
        </h2>

        {/* Price */}
        <p className="mb-3 text-lg font-bold text-zinc-950">
          {formatRupiah(property.price)}
        </p>

        {/* Meta */}
        <div className="flex flex-col gap-1 text-sm text-zinc-500">
          {/* Location */}
          <div className="flex items-center gap-1">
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
            <span className="truncate">{property.location}</span>
          </div>

          {/* Type & Land Area */}
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium capitalize text-zinc-700">
              {property.type}
            </span>
            <span className="text-xs text-zinc-500">
              Luas tanah: {property.landArea} m²
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
