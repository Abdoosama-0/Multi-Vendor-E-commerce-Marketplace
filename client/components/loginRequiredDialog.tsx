// Tells a guest they must log in before buying, with "Go to login" or "Stay here"
'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { FiLogIn } from 'react-icons/fi'

// Renders the dialog while `open` is true
export default function LoginRequiredDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter()

  // Closes the dialog with the Escape key
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null
  return (
    <div onClick={onClose} className="fixed inset-0 z-50 bg-slate-900/90 flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true" aria-labelledby="login-required-title" aria-describedby="login-required-text" className="w-full max-w-sm bg-white rounded-2xl shadow-xl p-6 text-center">
        <FiLogIn className="mx-auto text-4xl text-indigo-600 mb-3" aria-hidden="true" />
        <h2 id="login-required-title" className="text-lg font-bold text-slate-800 mb-2">You need to log in first</h2>
        <p id="login-required-text" className="text-slate-600 mb-6">Please log in to complete your purchase. Your cart will be kept.</p>
        <div className="flex gap-3 justify-center">
          <button type="button" onClick={() => router.push('/auth/login')} className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold cursor-pointer">Go to login</button>
          <button type="button" onClick={onClose} autoFocus className="px-5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer">Stay here</button>
        </div>
      </div>
    </div>
  )
}
