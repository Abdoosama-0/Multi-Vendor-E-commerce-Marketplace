// Large animated image slider
'use client'
import { useCallback, useRef, useState } from 'react'
import Link from 'next/link'
import { IoIosArrowBack, IoIosArrowForward } from 'react-icons/io'

export type HeroSlide = {
  id: string
  cover: string // background image
  logo: string // contained image next to the text
  title: string
  badge?: string
  description?: string
  ctaHref: string
  ctaLabel: string
}

/**
 * Full-screen hero with cover background, dark overlay (bg-gray-900/70), a
 * logo / text split and prev / next navigation. Shared by the marketplace
 * homepage (stores) and a storefront (categories).
 * `reverse` puts the logo on the right and the text on the left (desktop).
 */
// Renders the slides and navigation buttons
export default function HeroCarousel({
  slides,
  footerHref,
  footerLabel,
  reverse = false,
  label,
}: {
  slides: HeroSlide[]
  footerHref: string
  footerLabel: string
  reverse?: boolean
  label: string
}) {
  const [current, setCurrent] = useState(0)
  const touchX = useRef<number | null>(null)
  const n = slides.length
  // Moves to the next or previous slide
  const go = useCallback((dir: number) => setCurrent((c) => (n ? (c + dir + n) % n : 0)), [n])

  // Only the current slide and its neighbours are mounted: the next / previous
  // images are preloaded without downloading every cover at once.
  const mounted = new Set([current, (current + 1) % n, (current - 1 + n) % n])

  return (
    <section
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(1)
        if (e.key === 'ArrowLeft') go(-1)
      }}
      onTouchStart={(e) => { touchX.current = e.touches[0].clientX }}
      onTouchEnd={(e) => {
        if (touchX.current === null) return
        const dx = e.changedTouches[0].clientX - touchX.current
        touchX.current = null
        if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1)
      }}
      className="relative w-full h-[calc(100vh-64px)] min-h-[640px] overflow-hidden bg-slate-900 outline-none"
    >
      <div className="absolute inset-0">
        {[...mounted].map((idx) => {
          const s = slides[idx]
          const active = idx === current
          return (
            <article
              key={s.id}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${active ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.cover} alt="" className="absolute inset-0 w-full h-full object-cover" loading={active ? 'eager' : 'lazy'} />
              <div className="absolute inset-0 bg-gray-900/70" />

              <div className={`relative z-10 h-full flex flex-col ${reverse ? 'md:flex-row-reverse' : 'md:flex-row'} items-center justify-center md:justify-around gap-6 md:gap-10 px-14 md:px-24 pt-8 pb-32 text-white`}>
                <div className="w-full md:w-1/2 flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={s.logo} alt={`${s.title} logo`} className="w-40 h-40 sm:w-52 sm:h-52 md:w-72 md:h-72 object-contain drop-shadow-2xl" />
                </div>

                <div className="w-full md:w-1/2 flex flex-col items-center md:items-start text-center md:text-left gap-4 md:gap-6">
                  {s.badge && <span className="text-xs font-semibold bg-indigo-500/80 px-3 py-1 rounded-full">{s.badge}</span>}
                  <h2 className="text-4xl md:text-6xl font-bold font-[cursive] break-words max-w-full">{s.title}</h2>
                  {s.description && <p className="text-base md:text-xl leading-relaxed max-w-xl text-gray-200 whitespace-pre-line max-h-[40vh] overflow-y-auto pr-1">{s.description}</p>}
                  <Link
                    href={s.ctaHref}
                    tabIndex={active ? 0 : -1}
                    className="bg-white text-gray-900 px-8 py-3 rounded-lg font-semibold hover:bg-gray-200 transition"
                  >
                    {s.ctaLabel}
                  </Link>
                </div>
              </div>
            </article>
          )
        })}

        {n > 1 && (
          <>
            <button onClick={() => go(-1)} aria-label="Previous" className="absolute left-2 md:left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 md:w-14 md:h-14 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur text-white text-2xl flex items-center justify-center cursor-pointer transition">
              <IoIosArrowBack />
            </button>
            <button onClick={() => go(1)} aria-label="Next" className="absolute right-2 md:right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 md:w-14 md:h-14 rounded-full bg-white/20 hover:bg-white/40 backdrop-blur text-white text-2xl flex items-center justify-center cursor-pointer transition">
              <IoIosArrowForward />
            </button>
          </>
        )}
      </div>

      {/* position dots + "view all", drawn over the same background */}
      <div className="absolute bottom-0 inset-x-0 z-20 flex flex-col items-center gap-3 pb-6">
        {n > 1 && (
          <div className="flex items-center gap-2 text-white/80 text-sm">
            {n <= 10 ? (
              slides.map((s, i) => (
                <button key={s.id} onClick={() => setCurrent(i)} aria-label={`Show ${s.title}`} className={`h-2 rounded-full transition-all cursor-pointer ${i === current ? 'w-6 bg-white' : 'w-2 bg-white/40 hover:bg-white/70'}`} />
              ))
            ) : (
              <span>{current + 1} / {n}</span>
            )}
          </div>
        )}
        <Link href={footerHref} className="border-2 border-white text-white px-8 py-2.5 rounded-lg font-semibold hover:bg-white hover:text-gray-900 transition">
          {footerLabel}
        </Link>
      </div>
    </section>
  )
}
