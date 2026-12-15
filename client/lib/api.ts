// Server request helpers and shared data types
'use client'
import { useCallback, useEffect, useState } from 'react'

export const API = process.env.NEXT_PUBLIC_API_URL

export type ApiResult<T = any> = { ok: boolean; status: number; data: T }

/** fetch wrapper: always sends the session cookie; pass `form` for multipart uploads. */
// Sends a request to the server and returns the result without throwing
export async function api<T = any>(
  path: string,
  opts: { method?: string; body?: unknown; form?: FormData } = {}
): Promise<ApiResult<T>> {
  const { method = 'GET', body, form } = opts
  try {
    const res = await fetch(`${API}${path}`, {
      method,
      credentials: 'include',
      headers: form || body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: form ?? (body === undefined ? undefined : JSON.stringify(body)),
    })
    let data: any = null
    try {
      data = await res.json()
    } catch {}
    return { ok: res.ok, status: res.status, data: data ?? {} }
  } catch (e) {
    return { ok: false, status: 0, data: { message: 'Something went wrong, please try again later' } as any }
  }
}

/** GET helper with loading / error state. Pass null to skip fetching. */
// Hook that loads data from the server with loading and error state
export function useFetch<T = any>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<{ status: number; message: string } | null>(null)
  const [loading, setLoading] = useState(path !== null)
  const [tick, setTick] = useState(0)

  // Runs the load whenever the path changes
  useEffect(() => {
    if (path === null) return
    let alive = true
    setLoading(true)
    api<T>(path).then((r) => {
      if (!alive) return
      if (r.ok) {
        setData(r.data)
        setError(null)
      } else {
        setError({ status: r.status, message: (r.data as any)?.message || 'Something went wrong' })
      }
      setLoading(false)
    })
    return () => {
      alive = false
    }
  }, [path, tick])

  // Reloads the data
  const reload = useCallback(() => setTick((t) => t + 1), [])
  return { data, error, loading, reload, setData }
}

export type StoreT = {
  _id: string
  name: string
  slug: string
  logo: string
  coverImage: string
  description: string
  specialization: string
  isFeatured?: boolean
  status?: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'
  rejectionReason?: string
  suspensionReason?: string
  contact?: { email?: string; phone?: string; address?: string; website?: string }
  createdAt?: string
  submittedAt?: string
}

export type ProductT = {
  _id: string
  slug: string
  title: string
  price: number
  quantity: number
  details?: string
  imageUrls: string[]
  category?: { _id: string; name: string } | string
}

export const PLACEHOLDER_IMG =
  'https://www.shutterstock.com/image-vector/default-image-icon-vector-missing-600nw-2079504220.jpg'

// Formats a price in Egyptian pounds
export const money = (n: number) => `${Number(n || 0).toLocaleString()} EGP`
