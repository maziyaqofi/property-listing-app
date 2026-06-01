'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { PropertyFormData, PropertyType } from '@/types/property'
import { getPropertyById, addProperty, updateProperty } from '@/lib/storage'
import { validatePhone, validateUrl } from '@/lib/utils'

interface PropertyFormProps {
  mode: 'add' | 'edit'
  id?: string
}

const PROPERTY_TYPES: { value: PropertyType; label: string }[] = [
  { value: 'rumah', label: 'Rumah' },
  { value: 'apartemen', label: 'Apartemen' },
  { value: 'tanah', label: 'Tanah' },
  { value: 'ruko', label: 'Ruko' },
]

const DEFAULT_FORM_DATA: PropertyFormData = {
  title: '',
  description: '',
  price: 0,
  type: 'rumah',
  location: '',
  address: '',
  bedrooms: 0,
  bathrooms: 0,
  landArea: 0,
  buildingArea: 0,
  imageUrl: '',
  contactName: '',
  contactPhone: '',
}

export default function PropertyForm({ mode, id }: PropertyFormProps) {
  const router = useRouter()

  const [formData, setFormData] = useState<PropertyFormData>(DEFAULT_FORM_DATA)
  const [errors, setErrors] = useState<Partial<Record<keyof PropertyFormData, string>>>({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState('')
  const [notFound, setNotFound] = useState(false)

  // Edit mode: load existing property data
  useEffect(() => {
    if (mode === 'edit' && id) {
      const property = getPropertyById(id)
      if (!property) {
        setNotFound(true)
        return
      }
      setFormData({
        title: property.title,
        description: property.description,
        price: property.price,
        type: property.type,
        location: property.location,
        address: property.address,
        bedrooms: property.bedrooms,
        bathrooms: property.bathrooms,
        landArea: property.landArea,
        buildingArea: property.buildingArea,
        imageUrl: property.imageUrl,
        contactName: property.contactName,
        contactPhone: property.contactPhone,
      })
    }
  }, [mode, id])

  // Disable fields based on property type
  useEffect(() => {
    if (formData.type === 'tanah') {
      setFormData((prev) => ({
        ...prev,
        bedrooms: 0,
        bathrooms: 0,
        buildingArea: 0,
      }))
    } else if (formData.type === 'ruko') {
      setFormData((prev) => ({
        ...prev,
        bedrooms: 0,
        bathrooms: 0,
      }))
    }
  }, [formData.type])

  const isTanah = formData.type === 'tanah'
  const isRuko = formData.type === 'ruko'
  const disableBedrooms = isTanah || isRuko
  const disableBathrooms = isTanah || isRuko
  const disableBuildingArea = isTanah

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const { name, value, type } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: type === 'number' ? (value === '' ? 0 : Number(value)) : value,
    }))
    // Clear field error on change
    if (errors[name as keyof PropertyFormData]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  function validateForm(): boolean {
    const newErrors: Partial<Record<keyof PropertyFormData, string>> = {}

    // title: 10–100 characters
    if (formData.title.length < 10 || formData.title.length > 100) {
      newErrors.title = 'Judul harus antara 10 hingga 100 karakter.'
    }

    // description: 20–1000 characters
    if (formData.description.length < 20 || formData.description.length > 1000) {
      newErrors.description = 'Deskripsi harus antara 20 hingga 1000 karakter.'
    }

    // price: 10_000_000 – 100_000_000_000_000
    if (formData.price < 10_000_000 || formData.price > 100_000_000_000_000) {
      newErrors.price = 'Harga harus antara Rp 10.000.000 dan Rp 100.000.000.000.000.'
    }

    // contactPhone: Indonesian phone format
    if (!validatePhone(formData.contactPhone)) {
      newErrors.contactPhone =
        'Nomor telepon tidak valid. Gunakan format 08xxx atau +62xxx (8–12 digit setelah prefix).'
    }

    // imageUrl: valid URL
    if (!validateUrl(formData.imageUrl)) {
      newErrors.imageUrl = 'URL gambar tidak valid. Harus diawali dengan http:// atau https://.'
    }

    // landArea: must be > 0 if type is not 'tanah'
    if (formData.type !== 'tanah' && formData.landArea <= 0) {
      newErrors.landArea = 'Luas tanah harus lebih dari 0 untuk tipe properti ini.'
    }

    // landArea: must not be negative
    if (formData.landArea < 0) {
      newErrors.landArea = 'Luas tanah tidak boleh negatif.'
    }

    // buildingArea: must not be negative
    if (formData.buildingArea < 0) {
      newErrors.buildingArea = 'Luas bangunan tidak boleh negatif.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setSubmitError('')
    setIsSubmitting(true)

    const isValid = validateForm()
    if (!isValid) {
      setIsSubmitting(false)
      return
    }

    try {
      if (mode === 'add') {
        const newProperty = addProperty(formData)
        router.push(`/properties/${newProperty.id}`)
      } else if (mode === 'edit' && id) {
        updateProperty(id, formData)
        router.push(`/properties/${id}`)
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'QuotaExceededError') {
        setSubmitError('Gagal menyimpan: penyimpanan browser penuh.')
      } else {
        setSubmitError('Terjadi kesalahan saat menyimpan properti. Silakan coba lagi.')
      }
      setIsSubmitting(false)
    }
  }

  // "Properti tidak ditemukan" state
  if (notFound) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <p className="mb-4 text-lg font-medium text-zinc-700">Properti tidak ditemukan.</p>
        <Link
          href="/"
          className="text-blue-600 underline hover:text-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          Kembali ke Daftar Properti
        </Link>
      </div>
    )
  }

  const inputClass = (field: keyof PropertyFormData) =>
    `w-full rounded-md border px-3 py-2 text-sm text-zinc-900 placeholder-zinc-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 disabled:bg-zinc-100 disabled:text-zinc-400 disabled:cursor-not-allowed ${
      errors[field] ? 'border-red-500' : 'border-zinc-300'
    }`

  const labelClass = 'block text-sm font-medium text-zinc-700 mb-1'
  const errorClass = 'mt-1 text-xs text-red-600'
  const fieldWrapClass = 'flex flex-col'

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* Submit error banner */}
      {submitError && (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {submitError}
        </div>
      )}

      {/* Section: Informasi Properti */}
      <fieldset className="space-y-4">
        <legend className="text-base font-semibold text-zinc-800 border-b border-zinc-200 pb-2 w-full">
          Informasi Properti
        </legend>

        {/* Title */}
        <div className={fieldWrapClass}>
          <label htmlFor="title" className={labelClass}>
            Judul <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleChange}
            placeholder="Contoh: Rumah Minimalis 2 Lantai di Bandung"
            maxLength={100}
            className={inputClass('title')}
          />
          {errors.title && <p className={errorClass}>{errors.title}</p>}
        </div>

        {/* Description */}
        <div className={fieldWrapClass}>
          <label htmlFor="description" className={labelClass}>
            Deskripsi <span className="text-red-500">*</span>
          </label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Deskripsikan properti Anda secara lengkap..."
            maxLength={1000}
            rows={5}
            className={`${inputClass('description')} resize-y`}
          />
          {errors.description && <p className={errorClass}>{errors.description}</p>}
        </div>

        {/* Price */}
        <div className={fieldWrapClass}>
          <label htmlFor="price" className={labelClass}>
            Harga (Rp) <span className="text-red-500">*</span>
          </label>
          <input
            id="price"
            name="price"
            type="number"
            min={10_000_000}
            max={100_000_000_000_000}
            value={formData.price === 0 ? '' : formData.price}
            onChange={handleChange}
            placeholder="Contoh: 850000000"
            className={inputClass('price')}
          />
          {errors.price && <p className={errorClass}>{errors.price}</p>}
        </div>

        {/* Type */}
        <div className={fieldWrapClass}>
          <label htmlFor="type" className={labelClass}>
            Tipe Properti <span className="text-red-500">*</span>
          </label>
          <select
            id="type"
            name="type"
            value={formData.type}
            onChange={handleChange}
            className={inputClass('type')}
          >
            {PROPERTY_TYPES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          {errors.type && <p className={errorClass}>{errors.type}</p>}
        </div>

        {/* Location */}
        <div className={fieldWrapClass}>
          <label htmlFor="location" className={labelClass}>
            Lokasi <span className="text-red-500">*</span>
          </label>
          <input
            id="location"
            name="location"
            type="text"
            value={formData.location}
            onChange={handleChange}
            placeholder="Contoh: Bandung"
            maxLength={500}
            className={inputClass('location')}
          />
          {errors.location && <p className={errorClass}>{errors.location}</p>}
        </div>

        {/* Address */}
        <div className={fieldWrapClass}>
          <label htmlFor="address" className={labelClass}>
            Alamat Lengkap <span className="text-red-500">*</span>
          </label>
          <input
            id="address"
            name="address"
            type="text"
            value={formData.address}
            onChange={handleChange}
            placeholder="Contoh: Jl. Cihampelas No. 45, Bandung, Jawa Barat"
            maxLength={500}
            className={inputClass('address')}
          />
          {errors.address && <p className={errorClass}>{errors.address}</p>}
        </div>
      </fieldset>

      {/* Section: Detail Properti */}
      <fieldset className="space-y-4">
        <legend className="text-base font-semibold text-zinc-800 border-b border-zinc-200 pb-2 w-full">
          Detail Properti
        </legend>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Bedrooms */}
          <div className={fieldWrapClass}>
            <label htmlFor="bedrooms" className={labelClass}>
              Kamar Tidur
            </label>
            <input
              id="bedrooms"
              name="bedrooms"
              type="number"
              min={0}
              max={99}
              value={formData.bedrooms}
              onChange={handleChange}
              disabled={disableBedrooms}
              className={inputClass('bedrooms')}
            />
            {errors.bedrooms && <p className={errorClass}>{errors.bedrooms}</p>}
          </div>

          {/* Bathrooms */}
          <div className={fieldWrapClass}>
            <label htmlFor="bathrooms" className={labelClass}>
              Kamar Mandi
            </label>
            <input
              id="bathrooms"
              name="bathrooms"
              type="number"
              min={0}
              max={99}
              value={formData.bathrooms}
              onChange={handleChange}
              disabled={disableBathrooms}
              className={inputClass('bathrooms')}
            />
            {errors.bathrooms && <p className={errorClass}>{errors.bathrooms}</p>}
          </div>

          {/* Land Area */}
          <div className={fieldWrapClass}>
            <label htmlFor="landArea" className={labelClass}>
              Luas Tanah (m²) <span className="text-red-500">*</span>
            </label>
            <input
              id="landArea"
              name="landArea"
              type="number"
              min={0}
              max={999_999}
              value={formData.landArea}
              onChange={handleChange}
              className={inputClass('landArea')}
            />
            {errors.landArea && <p className={errorClass}>{errors.landArea}</p>}
          </div>

          {/* Building Area */}
          <div className={fieldWrapClass}>
            <label htmlFor="buildingArea" className={labelClass}>
              Luas Bangunan (m²)
            </label>
            <input
              id="buildingArea"
              name="buildingArea"
              type="number"
              min={0}
              max={999_999}
              value={formData.buildingArea}
              onChange={handleChange}
              disabled={disableBuildingArea}
              className={inputClass('buildingArea')}
            />
            {errors.buildingArea && <p className={errorClass}>{errors.buildingArea}</p>}
          </div>
        </div>
      </fieldset>

      {/* Section: Gambar */}
      <fieldset className="space-y-4">
        <legend className="text-base font-semibold text-zinc-800 border-b border-zinc-200 pb-2 w-full">
          Gambar
        </legend>

        {/* Image URL */}
        <div className={fieldWrapClass}>
          <label htmlFor="imageUrl" className={labelClass}>
            URL Gambar <span className="text-red-500">*</span>
          </label>
          <input
            id="imageUrl"
            name="imageUrl"
            type="url"
            value={formData.imageUrl}
            onChange={handleChange}
            placeholder="https://example.com/gambar.jpg"
            maxLength={2048}
            className={inputClass('imageUrl')}
          />
          {errors.imageUrl && <p className={errorClass}>{errors.imageUrl}</p>}
        </div>
      </fieldset>

      {/* Section: Kontak */}
      <fieldset className="space-y-4">
        <legend className="text-base font-semibold text-zinc-800 border-b border-zinc-200 pb-2 w-full">
          Informasi Kontak
        </legend>

        {/* Contact Name */}
        <div className={fieldWrapClass}>
          <label htmlFor="contactName" className={labelClass}>
            Nama Kontak <span className="text-red-500">*</span>
          </label>
          <input
            id="contactName"
            name="contactName"
            type="text"
            value={formData.contactName}
            onChange={handleChange}
            placeholder="Contoh: Budi Santoso"
            maxLength={255}
            className={inputClass('contactName')}
          />
          {errors.contactName && <p className={errorClass}>{errors.contactName}</p>}
        </div>

        {/* Contact Phone */}
        <div className={fieldWrapClass}>
          <label htmlFor="contactPhone" className={labelClass}>
            Nomor Telepon <span className="text-red-500">*</span>
          </label>
          <input
            id="contactPhone"
            name="contactPhone"
            type="tel"
            value={formData.contactPhone}
            onChange={handleChange}
            placeholder="Contoh: 081234567890 atau +6281234567890"
            maxLength={20}
            className={inputClass('contactPhone')}
          />
          {errors.contactPhone && <p className={errorClass}>{errors.contactPhone}</p>}
        </div>
      </fieldset>

      {/* Actions */}
      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-md bg-blue-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50 transition-colors"
        >
          {isSubmitting
            ? 'Menyimpan...'
            : mode === 'add'
            ? 'Tambah Properti'
            : 'Simpan Perubahan'}
        </button>

        {mode === 'edit' && id && (
          <button
            type="button"
            onClick={() => router.push(`/properties/${id}`)}
            className="rounded-md border border-zinc-300 bg-white px-6 py-2.5 text-sm font-semibold text-zinc-700 shadow-sm hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-500 transition-colors"
          >
            Batal
          </button>
        )}
      </div>
    </form>
  )
}
