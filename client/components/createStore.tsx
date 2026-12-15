// "Open your store" section on the home page

'use client'
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { api } from '@/lib/api'

// Shows the open-store button or the dashboard button
const CreateStore = () => {
  // null = still checking. The call-to-action is hidden for users who already
  // own / applied for a store (any status); guests and customers still see it.
  const [hasStore, setHasStore] = useState<boolean | null>(null)

  // Checks whether the user already has a store
  useEffect(() => {
    api('/auth/me').then((r) => setHasStore(r.ok && !!r.data.store))
  }, [])

  if (hasStore !== false) return null

  return (
    <div className="relative min-h-screen w-full overflow-hidden">

      {/* Background Image */}
      <img
        src="/arrangement-black-friday-shopping-carts-with-copy-space_23-2148667047.avif"
        alt="fastStore background"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-gray-900/70" />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col md:flex-row items-center justify-around gap-10 px-6 md:px-16 py-12 text-white">


        {/* Right Side - Text */}
        <div className="w-full md:w-1/2 flex flex-col items-center md:items-start text-center md:text-left gap-6">

          <h1 className="text-5xl md:text-7xl font-bold font-[cursive]">
            fastStore
          </h1>

          <p className="text-lg md:text-2xl leading-relaxed max-w-xl text-gray-200">
            Create your own online store in seconds!
            Showcase your products, manage your orders,
            and reach more customers with FastStore.
          </p>

          <Link href="/create-store" className="bg-white text-gray-900 px-8 py-3 rounded-lg font-semibold hover:bg-gray-200 transition">
            Create Your Store
          </Link>

        </div>

      </div>
    </div>
  )
}

export default CreateStore
