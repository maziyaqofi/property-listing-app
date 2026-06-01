import { describe, it, expect } from 'vitest'
import * as fc from 'fast-check'
import { getDisplayValue } from '@/lib/utils'

// Arbitrary untuk nilai numerik area/kamar yang valid (integer 0–999_999)
const arbitraryRoomValue = fc.integer({ min: 0, max: 99 })
const arbitraryAreaValue = fc.integer({ min: 0, max: 999_999 })

describe('getDisplayValue — display logic', () => {
  /**
   * Property 8: Aturan tampilan tipe tanah
   * Validates: Requirements 4.7, 4.8
   *
   * For any Property dengan type === 'tanah', getDisplayValue untuk
   * buildingArea, bedrooms, dan bathrooms harus mengembalikan "—".
   */
  describe('Property 8: Aturan tampilan tipe tanah', () => {
    it('buildingArea untuk tanah selalu "—"', () => {
      fc.assert(
        fc.property(arbitraryAreaValue, (value) => {
          expect(getDisplayValue('tanah', 'buildingArea', value)).toBe('—')
        }),
        { numRuns: 100 }
      )
    })

    it('bedrooms untuk tanah selalu "—"', () => {
      fc.assert(
        fc.property(arbitraryRoomValue, (value) => {
          expect(getDisplayValue('tanah', 'bedrooms', value)).toBe('—')
        }),
        { numRuns: 100 }
      )
    })

    it('bathrooms untuk tanah selalu "—"', () => {
      fc.assert(
        fc.property(arbitraryRoomValue, (value) => {
          expect(getDisplayValue('tanah', 'bathrooms', value)).toBe('—')
        }),
        { numRuns: 100 }
      )
    })
  })

  /**
   * Property 9: Aturan tampilan tipe ruko
   * Validates: Requirements 4.8
   *
   * For any Property dengan type === 'ruko':
   * - bedrooms dan bathrooms mengembalikan "—"
   * - buildingArea mengembalikan nilai numeriknya
   */
  describe('Property 9: Aturan tampilan tipe ruko', () => {
    it('bedrooms untuk ruko selalu "—"', () => {
      fc.assert(
        fc.property(arbitraryRoomValue, (value) => {
          expect(getDisplayValue('ruko', 'bedrooms', value)).toBe('—')
        }),
        { numRuns: 100 }
      )
    })

    it('bathrooms untuk ruko selalu "—"', () => {
      fc.assert(
        fc.property(arbitraryRoomValue, (value) => {
          expect(getDisplayValue('ruko', 'bathrooms', value)).toBe('—')
        }),
        { numRuns: 100 }
      )
    })

    it('buildingArea untuk ruko mengembalikan nilai numerik', () => {
      fc.assert(
        fc.property(arbitraryAreaValue, (value) => {
          const result = getDisplayValue('ruko', 'buildingArea', value)
          expect(typeof result).toBe('number')
          expect(result).toBe(value)
        }),
        { numRuns: 100 }
      )
    })
  })
})
