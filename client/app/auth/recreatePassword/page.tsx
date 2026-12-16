// Set a new password (opened from the link in the email)
"use client"
import React, { useRef, useState } from 'react'
import { useSearchParams, useRouter } from "next/navigation";
import { Suspense } from "react";
import Link from 'next/link';

// Renders the new password form
const RecreatePasswordContent = () => {
  const router = useRouter();
  const [message, setMessage] = useState('')
  const [expired, setExpired] = useState(false)
  const [newPassword, setNewPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  // true while the request is on its way, so the form cannot be sent twice
  const [sending, setSending] = useState(false)
  const sendingRef = useRef(false)
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  // Sends the new password
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || sendingRef.current) return;
    sendingRef.current = true;
    setSending(true);
    setMessage('');

    try {
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/auth/recreatePassword?token=${encodeURIComponent(token)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ newPassword }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setMessage(data.message || 'Something went wrong, please try again later');
        setExpired(/invalid or has expired/i.test(data.message || ''));
        sendingRef.current = false;
        setSending(false);
        return;
      }

      alert('Password recreated successfully, please log in');
      router.push('/auth/login');
    } catch (err) {
      console.log(err);
      setMessage('Something went wrong, please try again later');
      sendingRef.current = false;
      setSending(false);
    }
  }

  // The page was opened without a token (for example a broken or copied link)
  if (!token) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 p-4">
        <div className="bg-white shadow-2xl rounded-2xl p-8 w-full max-w-md border border-slate-200 text-center">
          <h1 className="text-2xl font-bold text-slate-800 mb-4">🔑 Recreate Password</h1>
          <p className="text-slate-600 mb-6">This reset link is not complete. Please request a new one.</p>
          <Link href="/auth/forgetPassword" className="inline-block w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 transition">Request a new link</Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 via-slate-200 to-slate-300 p-4">
      <form onSubmit={handleSubmit} className="bg-white shadow-2xl rounded-2xl p-8 w-full max-w-md border border-slate-200">
        <h1 className="text-2xl font-bold text-slate-800 text-center mb-6">🔑 Recreate Password</h1>

        <div className="relative mb-3">
          <input
            className="border rounded-xl w-full p-3 pr-16 text-lg border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition"
            type={showPassword ? 'text' : 'password'}
            value={newPassword}
            placeholder="Enter your new password"
            autoComplete="new-password"
            required
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-600 text-sm cursor-pointer"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-3">At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.</p>

        {message && (
          <p className="text-sm text-red-500 mb-3">{message}</p>
        )}
        {expired && (
          <Link href="/auth/forgetPassword" className="block text-sm text-indigo-600 hover:underline mb-3">Request a new reset link</Link>
        )}

        <button
          type="submit"
          disabled={sending}
          aria-busy={sending}
          className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold text-lg hover:bg-indigo-700 transition shadow-md disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:bg-indigo-600"
        >
          {sending ? 'Saving...' : 'Submit'}
        </button>
      </form>
    </main>
  )
}

// The page itself, wrapped in Suspense
export default function RecreatePassword() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <RecreatePasswordContent />
    </Suspense>
  );
}
