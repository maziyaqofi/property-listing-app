export type PropertyType = 'rumah' | 'apartemen' | 'tanah' | 'ruko';

export interface Property {
  id: string;
  title: string;
  description: string;
  price: number;
  type: PropertyType;
  location: string;
  address: string;
  bedrooms: number;
  bathrooms: number;
  landArea: number;
  buildingArea: number;
  imageUrl: string;
  contactName: string;
  contactPhone: string;
  createdAt: string;
  updatedAt: string;
}

export type PropertyFormData = Omit<Property, 'id' | 'createdAt' | 'updatedAt'>;

export interface FilterState {
  type: PropertyType | '';
  location: string;
  minPrice: number | '';
  maxPrice: number | '';
}
