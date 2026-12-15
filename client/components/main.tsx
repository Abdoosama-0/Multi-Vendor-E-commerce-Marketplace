// Main section at the top of the home page

import React from 'react'
import Link from 'next/link'

// Shows the slider or the welcome heading
const Main = () => {
  return (
    <div className="relative min-h-screen w-full overflow-hidden">

      {/* Background Image */}
      <img
        src="/360_F_107005010_vHGDB9kSbCKY0bYpYkGd9oAhgmSY9f8v.jpg"
        alt="fastStore background"
        className="absolute inset-0 w-full h-full object-cover"
      />

      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-gray-900/70" />

      {/* Content */}
      <div className="relative z-10 min-h-screen flex flex-col md:flex-row items-center justify-around gap-10 px-6 md:px-16 py-12 text-white">

        {/* Left Side - Image */}
        <div className="w-full 2 flex justify-center">
          <img
            src="/logo3.png"
            alt="FastStore"
            className="w-full   rounded-2xl "
          />
        </div>

        {/* Right Side - Text */}
        <div className="w-full md:w-1/2 flex flex-col items-center md:items-start text-center md:text-left gap-6">

          <h1 className="text-5xl md:text-7xl font-bold font-[cursive]">
            fastStore
          </h1>

          <p className="text-lg md:text-2xl leading-relaxed max-w-xl text-gray-200">
            You can browse, view, and purchase all the products you want from multiple stores—quickly and easily—by choosing the store and price that suit you best with FastStore.
          </p>

          <Link href="/stores" className="bg-white text-gray-900 px-8 py-3 rounded-lg font-semibold hover:bg-gray-200 transition">
            Explore Stores
          </Link>

        </div>

      </div>
    </div>
  )
}

export default Main
