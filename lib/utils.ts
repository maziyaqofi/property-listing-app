import type { Property, PropertyType, FilterState } from '@/types/property';

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function validatePhone(phone: string): boolean {
  return /^(\+62|08)\d{8,12}$/.test(phone);
}

export function validateUrl(url: string): boolean {
  return /^https?:\/\/.+/.test(url);
}

export function getDisplayValue(
  type: PropertyType,
  field: 'bedrooms' | 'bathrooms' | 'buildingArea',
  value: number
): string | number {
  if (type === 'tanah') {
    // tanah: all three fields show "—"
    return '—';
  }
  if (type === 'ruko') {
    // ruko: bedrooms and bathrooms show "—", buildingArea shows value
    if (field === 'bedrooms' || field === 'bathrooms') {
      return '—';
    }
    return value;
  }
  // rumah, apartemen: show value for all fields
  return value;
}

export function applyFilters(properties: Property[], filters: FilterState): Property[] {
  return properties.filter((property) => {
    // Filter by type (exact match, skip if empty)
    if (filters.type !== '' && property.type !== filters.type) {
      return false;
    }

    // Filter by location (case-insensitive contains, skip if empty)
    if (
      filters.location !== '' &&
      !property.location.toLowerCase().includes(filters.location.toLowerCase())
    ) {
      return false;
    }

    // Filter by minPrice (skip if empty)
    if (filters.minPrice !== '' && property.price < filters.minPrice) {
      return false;
    }

    // Filter by maxPrice (skip if empty)
    if (filters.maxPrice !== '' && property.price > filters.maxPrice) {
      return false;
    }

    return true;
  });
}
