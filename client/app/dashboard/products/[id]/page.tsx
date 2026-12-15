// Edit product page
'use client'
import { useParams } from 'next/navigation'
import { useFetch, type ProductT } from '@/lib/api'
import { Async } from '@/components/ui'
import ProductForm from '@/components/productForm'

// Fetches the product and shows it in the form
export default function EditProduct() {
  const { id } = useParams<{ id: string }>()
  const { data, error, loading } = useFetch<ProductT>(`/seller/products/${id}`)
  return <Async loading={loading} error={error}>{data && <ProductForm product={data} />}</Async>
}
