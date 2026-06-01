import { describe, it } from 'vitest';
import * as fc from 'fast-check';
import { applyFilters } from '@/lib/utils';
import type { Property, PropertyType, FilterState } from '@/types/property';

// --- Arbitraries ---

const arbitraryPropertyType = fc.constantFrom<PropertyType>(
  'rumah',
  'apartemen',
  'tanah',
  'ruko'
);

const arbitraryProperty: fc.Arbitrary<Property> = fc.record({
  id: fc.uuid(),
  title: fc.string({ minLength: 10, maxLength: 100 }),
  description: fc.string({ minLength: 20, maxLength: 1000 }),
  price: fc.integer({ min: 10_000_000, max: 100_000_000_000_000 }),
  type: arbitraryPropertyType,
  location: fc.string({ minLength: 1, maxLength: 100 }),
  address: fc.string({ minLength: 1, maxLength: 500 }),
  bedrooms: fc.integer({ min: 0, max: 99 }),
  bathrooms: fc.integer({ min: 0, max: 99 }),
  landArea: fc.integer({ min: 0, max: 999_999 }),
  buildingArea: fc.integer({ min: 0, max: 999_999 }),
  imageUrl: fc.webUrl(),
  contactName: fc.string({ minLength: 1, maxLength: 255 }),
  contactPhone: fc.string({ minLength: 1, maxLength: 20 }),
  createdAt: fc.integer({ min: 0, max: 4102444800000 }).map((ms) => new Date(ms).toISOString()),
  updatedAt: fc.integer({ min: 0, max: 4102444800000 }).map((ms) => new Date(ms).toISOString()),
});

// FilterState with a specific type selected (non-empty)
const arbitraryTypeFilter = (type: PropertyType): FilterState => ({
  type,
  location: '',
  minPrice: '',
  maxPrice: '',
});

// FilterState with a location query
const arbitraryLocationFilterState = (location: string): FilterState => ({
  type: '',
  location,
  minPrice: '',
  maxPrice: '',
});

// FilterState with a valid price range (minPrice <= maxPrice)
const arbitraryPriceRangeFilter: fc.Arbitrary<FilterState> = fc
  .tuple(
    fc.integer({ min: 0, max: 50_000_000_000_000 }),
    fc.integer({ min: 0, max: 50_000_000_000_000 })
  )
  .map(([a, b]) => ({
    type: '' as const,
    location: '',
    minPrice: Math.min(a, b),
    maxPrice: Math.max(a, b),
  }));

// Empty (reset) FilterState
const emptyFilter: FilterState = {
  type: '',
  location: '',
  minPrice: '',
  maxPrice: '',
};

// --- Property 4: Filter tipe adalah subset yang benar ---
// Validates: Requirements 3.5
describe('applyFilters — Property 4: Filter tipe adalah subset yang benar', () => {
  it.each(['rumah', 'apartemen', 'tanah', 'ruko'] as PropertyType[])(
    'semua hasil filter type="%s" harus memiliki type yang sama persis',
    (selectedType) => {
      fc.assert(
        fc.property(fc.array(arbitraryProperty, { minLength: 0, maxLength: 20 }), (properties) => {
          const filters = arbitraryTypeFilter(selectedType);
          const result = applyFilters(properties, filters);
          return result.every((p) => p.type === selectedType);
        }),
        { numRuns: 100 }
      );
    }
  );
});

// --- Property 5: Filter lokasi adalah subset case-insensitive ---
// Validates: Requirements 3.6
describe('applyFilters — Property 5: Filter lokasi adalah subset case-insensitive', () => {
  it('semua hasil filter lokasi harus mengandung query secara case-insensitive', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryProperty, { minLength: 0, maxLength: 20 }),
        fc.string({ minLength: 1, maxLength: 20 }),
        (properties, locationQuery) => {
          const filters = arbitraryLocationFilterState(locationQuery);
          const result = applyFilters(properties, filters);
          return result.every((p) =>
            p.location.toLowerCase().includes(locationQuery.toLowerCase())
          );
        }
      ),
      { numRuns: 100 }
    );
  });
});

// --- Property 6: Filter harga adalah subset dalam range ---
// Validates: Requirements 3.7, 3.8, 3.9
describe('applyFilters — Property 6: Filter harga adalah subset dalam range', () => {
  it('semua hasil filter harga harus memiliki price dalam [minPrice, maxPrice]', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryProperty, { minLength: 0, maxLength: 20 }),
        arbitraryPriceRangeFilter,
        (properties, filters) => {
          const result = applyFilters(properties, filters);
          return result.every((p) => {
            const aboveMin =
              filters.minPrice === '' || p.price >= filters.minPrice;
            const belowMax =
              filters.maxPrice === '' || p.price <= filters.maxPrice;
            return aboveMin && belowMax;
          });
        }
      ),
      { numRuns: 100 }
    );
  });
});

// --- Property 7: Reset filter mengembalikan semua properti ---
// Validates: Requirements 3.10
describe('applyFilters — Property 7: Reset filter mengembalikan semua properti', () => {
  it('mengosongkan semua filter menghasilkan daftar identik dengan array asli', () => {
    fc.assert(
      fc.property(
        fc.array(arbitraryProperty, { minLength: 0, maxLength: 20 }),
        (properties) => {
          const result = applyFilters(properties, emptyFilter);
          if (result.length !== properties.length) return false;
          return result.every((p, i) => p === properties[i]);
        }
      ),
      { numRuns: 100 }
    );
  });
});
