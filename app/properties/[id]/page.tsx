// Server Component — tidak perlu 'use client'
import PropertyDetail from '@/components/PropertyDetail'

export default async function DetailPage(props: PageProps<'/properties/[id]'>) {
  const { id } = await props.params
  return <PropertyDetail id={id} />
}
