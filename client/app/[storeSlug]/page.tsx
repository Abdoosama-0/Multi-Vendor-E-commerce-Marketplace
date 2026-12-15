// Store home page: store details, categories and products
'use client'

import { useParams } from "next/navigation";
import HeroCarousel from "@/components/heroCarousel";
import Loading from "@/components/loading";
import ErrorMessage from "@/components/errorMessage";
import { useFetch, type StoreT } from "@/lib/api";

type Category = { _id: string; name: string; description?: string; categoryPhoto?: string; productCount: number }

/** Storefront landing: one category at a time over the store's cover image. */
// Shows the storefront for the slug in the URL
export default function StorePage() {
  const { storeSlug } = useParams<{ storeSlug: string }>()
  const { data, error, loading } = useFetch<{ store: StoreT; categories: Category[] }>(`/stores/${encodeURIComponent(storeSlug)}`)

  if (loading) return <Loading />
  if (error || !data) return <ErrorMessage message={error?.status === 404 ? 'This store does not exist or is not available' : error?.message || ''} />
  const { store } = data
  const base = `/${store.slug}`

  // Empty categories would lead to an empty product list, so they are skipped.
  const categories = data.categories.filter((c) => c.productCount > 0)

  const slides = categories.length
    ? categories.map((c) => ({
        id: c._id,
        cover: store.coverImage,
        logo: c.categoryPhoto || store.logo,
        title: c.name,
        description: c.description,
        ctaHref: `${base}/products?category=${c._id}`,
        ctaLabel: 'Browse products',
      }))
    : [{
        // no categories with stock yet: present the store itself
        id: store._id,
        cover: store.coverImage,
        logo: store.logo,
        title: store.name,
        badge: store.specialization,
        description: store.description,
        ctaHref: `${base}/products`,
        ctaLabel: 'Browse products',
      }]

  return (
    <HeroCarousel
      label={`${store.name} categories`}
      reverse
      footerHref={`${base}/categories`}
      footerLabel="Browse all categories"
      slides={slides}
    />
  );
}
