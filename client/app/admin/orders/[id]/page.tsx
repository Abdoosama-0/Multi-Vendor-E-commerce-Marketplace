'use client'
import { useParams } from 'next/navigation'
import { useFetch } from '@/lib/api'
import { Async } from '@/components/ui'
import OrderDetail from '@/components/orderDetail'

export default function AdminOrder() {
  const { id } = useParams<{ id: string }>()
  const { data, error, loading } = useFetch<{ order: any }>(`/admin/orders/${id}`)
  return <Async loading={loading} error={error}>{data && <OrderDetail order={data.order} back="/admin/orders" />}</Async>
}
