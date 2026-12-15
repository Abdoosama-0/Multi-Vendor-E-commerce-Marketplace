// Single product page
'use client'
import Link from "next/link";
import { useParams } from "next/navigation";
import ProductDetails from "./components/productDetails";
import { useFetch, type ProductT, type StoreT } from "@/lib/api";
import { Async } from "@/components/ui";

// Fetches the product from the URL and shows it
export default function ProductPage() {
  const { storeSlug, productSlug } = useParams<{ storeSlug: string; productSlug: string }>()
  const { data, error, loading } = useFetch<{ product: ProductT; store: StoreT }>(
    `/stores/${encodeURIComponent(storeSlug)}/products/${encodeURIComponent(productSlug)}`
  )

  return (
    <Async loading={loading} error={error}>
      {data && (
        <main className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-4 md:p-8 flex flex-col gap-6 mx-auto max-w-6xl">
          <nav className="text-sm text-slate-500 flex flex-wrap gap-1">
            <Link href="/" className="hover:text-indigo-600">Stores</Link> /
            <Link href={`/${data.store.slug}`} className="hover:text-indigo-600">{data.store.name}</Link> /
            <span className="text-slate-800">{data.product.title}</span>
          </nav>

          <section className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
            <ProductDetails
              imageUrls={data.product.imageUrls ?? []}
              price={data.product.price}
              title={data.product.title}
              productID={data.product._id}
              quantity={data.product.quantity}
              category={typeof data.product.category === 'object' ? data.product.category?.name ?? '' : ''}
              slug={data.product.slug}
              store={{ _id: data.store._id, name: data.store.name, slug: data.store.slug }}
            />
          </section>

          {data.product.details && (
            <section className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100">
              <h2 className="text-2xl font-bold text-gray-800 mb-4 border-b pb-2 border-gray-100">product details</h2>
              <p className="text-gray-700 leading-relaxed text-lg whitespace-pre-line">{data.product.details}</p>
            </section>
          )}

          <Link href={`/${data.store.slug}`} className="flex items-center gap-4 bg-white rounded-2xl shadow-md border border-gray-100 p-4 hover:shadow-lg transition">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={data.store.logo} alt="" className="w-14 h-14 rounded-xl object-cover" />
            <div>
              <p className="text-xs text-slate-500">Sold by</p>
              <p className="font-bold text-lg text-slate-900">{data.store.name}</p>
            </div>
          </Link>
        </main>
      )}
    </Async>
  );
}
