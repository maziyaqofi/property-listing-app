// Server Component — tidak perlu 'use client'
import PropertyForm from '@/components/PropertyForm'

export default async function EditPage(props: PageProps<'/properties/[id]/edit'>) {
  const { id } = await props.params
  return <PropertyForm mode="edit" id={id} />
}
