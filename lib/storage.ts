import type { Property, PropertyFormData } from '@/types/property';

export const STORAGE_KEY = 'property_listings';

export function getProperties(): Property[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as Property[];
  } catch {
    return [];
  }
}

export function getPropertyById(id: string): Property | undefined {
  return getProperties().find((p) => p.id === id);
}

export function addProperty(data: PropertyFormData): Property {
  const properties = getProperties();
  const now = new Date().toISOString();
  const newProperty: Property = {
    ...data,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  };
  const updated = [...properties, newProperty];
  // Let QuotaExceededError propagate to the caller
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  return newProperty;
}

export function updateProperty(id: string, data: PropertyFormData): Property | null {
  const properties = getProperties();
  const index = properties.findIndex((p) => p.id === id);
  if (index === -1) return null;

  const existing = properties[index];
  const updated: Property = {
    ...data,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: new Date().toISOString(),
  };
  const updatedList = [...properties];
  updatedList[index] = updated;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedList));
  return updated;
}

export function deleteProperty(id: string): void {
  const properties = getProperties();
  const filtered = properties.filter((p) => p.id !== id);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
}

export function seedSampleData(): void {
  const existing = getProperties();
  if (existing.length > 0) return;

  const now = new Date().toISOString();

  const samples: Property[] = [
    {
      id: crypto.randomUUID(),
      title: 'Rumah Minimalis 2 Lantai di Bandung',
      description:
        'Rumah minimalis modern 2 lantai dengan desain kontemporer, lokasi strategis dekat pusat kota Bandung. Lingkungan aman dan nyaman.',
      price: 850_000_000,
      type: 'rumah',
      location: 'Bandung',
      address: 'Jl. Cihampelas No. 45, Bandung, Jawa Barat',
      bedrooms: 3,
      bathrooms: 2,
      landArea: 120,
      buildingArea: 180,
      imageUrl: 'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=800',
      contactName: 'Budi Santoso',
      contactPhone: '081234567890',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Apartemen Studio Pusat Jakarta',
      description:
        'Apartemen studio fully furnished di pusat Jakarta, cocok untuk profesional muda. Fasilitas lengkap termasuk kolam renang dan gym.',
      price: 450_000_000,
      type: 'apartemen',
      location: 'Jakarta Pusat',
      address: 'Jl. Sudirman No. 100, Jakarta Pusat, DKI Jakarta',
      bedrooms: 1,
      bathrooms: 1,
      landArea: 0,
      buildingArea: 35,
      imageUrl: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800',
      contactName: 'Siti Rahayu',
      contactPhone: '+6281298765432',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: crypto.randomUUID(),
      title: 'Tanah Kavling Strategis di Depok',
      description:
        'Tanah kavling siap bangun di lokasi strategis Depok, dekat tol dan stasiun KRL. Cocok untuk investasi atau dibangun hunian.',
      price: 320_000_000,
      type: 'tanah',
      location: 'Depok',
      address: 'Jl. Margonda Raya No. 88, Depok, Jawa Barat',
      bedrooms: 0,
      bathrooms: 0,
      landArea: 200,
      buildingArea: 0,
      imageUrl: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800',
      contactName: 'Ahmad Fauzi',
      contactPhone: '082112345678',
      createdAt: now,
      updatedAt: now,
    },
  ];

  localStorage.setItem(STORAGE_KEY, JSON.stringify(samples));
}
