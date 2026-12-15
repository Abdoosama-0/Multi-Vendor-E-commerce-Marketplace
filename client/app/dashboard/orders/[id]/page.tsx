// Order details for the store owner (status can be changed)
'use client'
import { useParams } from 'next/navigation'
import { useFetch } from '@/lib/api'
import { Async } from '@/components/ui'
import OrderDetail from '@/components/orderDetail'

// Fetches and shows the order
export default function SellerOrder() {
  const { id } = useParams<{ id: string }>()
  const { data, error, loading, reload } = useFetch<{ order: any }>(`/seller/orders/${id}`)
  return <Async loading={loading} error={error}>{data && <OrderDetail order={data.order} back="/dashboard/orders" editable reload={reload} />}</Async>
}
