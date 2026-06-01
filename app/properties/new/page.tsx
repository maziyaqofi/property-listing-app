// Server Component — tidak perlu 'use client'
import PropertyForm from '@/components/PropertyForm'

export default function AddPropertyPage() {
  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 lg:px-8">
        <h1 className="mb-6 text-2xl font-bold text-zinc-900">Tambah Properti</h1>
        <PropertyForm mode="add" />
      </div>
    </main>
  )
}
