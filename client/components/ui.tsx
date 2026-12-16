// Small shared UI components for the dashboards
'use client'
import React from 'react'
import Loading from '@/components/loading'
import ErrorMessage from '@/components/errorMessage'

export const inputCls =
  'w-full border rounded-xl p-3 border-slate-300 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 outline-none transition bg-white text-slate-800'

// White bordered card
export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-white rounded-2xl shadow-md border border-slate-200 p-5 ${className}`}>{children}</div>
}

// Button with color variants
export function Btn({
  children,
  tone = 'primary',
  className = '',
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: 'primary' | 'danger' | 'ghost' | 'success' | 'warn' }) {
  const tones = {
    primary: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    danger: 'bg-red-500 hover:bg-red-600 text-white',
    success: 'bg-green-600 hover:bg-green-700 text-white',
    warn: 'bg-amber-500 hover:bg-amber-600 text-white',
    ghost: 'bg-slate-100 hover:bg-slate-200 text-slate-800',
  }
  return (
    <button
      {...rest}
      className={`px-4 py-2 rounded-xl font-semibold transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${tones[tone]} ${className}`}
    >
      {children}
    </button>
  )
}

// Input field with label and error message
export function Field({
  label,
  error,
  children,
  hint,
}: {
  label: string
  error?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold text-slate-700 mb-1">{label}</span>
      {children}
      {hint && !error && <span className="block text-xs text-slate-500 mt-1">{hint}</span>}
      {error && <span className="block text-sm text-red-600 mt-1">{error}</span>}
    </label>
  )
}

const BADGES: Record<string, string> = {
  PENDING: 'bg-amber-100 text-amber-800 border-amber-200',
  APPROVED: 'bg-green-100 text-green-800 border-green-200',
  REJECTED: 'bg-red-100 text-red-800 border-red-200',
  SUSPENDED: 'bg-slate-200 text-slate-700 border-slate-300',
  pending: 'bg-amber-100 text-amber-800 border-amber-200',
  shipped: 'bg-blue-100 text-blue-800 border-blue-200',
  delivered: 'bg-green-100 text-green-800 border-green-200',
  cancelled: 'bg-red-100 text-red-800 border-red-200',
}
// Colored status badge
export function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${BADGES[status] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
      {status}
    </span>
  )
}

// Statistic card
export function Stat({ label, value, tone = 'indigo' }: { label: string; value: React.ReactNode; tone?: string }) {
  return (
    <div className="bg-white rounded-2xl shadow-md border border-slate-200 p-5">
      <p className="text-sm text-slate-500 font-medium">{label}</p>
      <p className={`text-3xl font-bold mt-1 ${tone === 'red' ? 'text-red-600' : tone === 'amber' ? 'text-amber-600' : tone === 'green' ? 'text-green-600' : 'text-indigo-600'}`}>
        {value}
      </p>
    </div>
  )
}

// Pagination buttons
export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
  if (totalPages <= 1) return null
  return (
    <div className="flex justify-center items-center gap-4 mt-8">
      <Btn tone="ghost" disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</Btn>
      <span className="text-slate-600 text-sm">Page {page} of {totalPages}</span>
      <Btn tone="ghost" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next</Btn>
    </div>
  )
}

/** Loading / error wrapper used by every data page. */
// Shows loading, error or content
export function Async({
  loading,
  error,
  children,
}: {
  loading: boolean
  error: { message: string } | null
  children: React.ReactNode
}) {
  if (loading) return <Loading />
  if (error) return <ErrorMessage message={error.message} />
  return <>{children}</>
}

// Image picker with preview: a button to choose or change the image,
// and a red ✕ on the preview to remove a newly chosen image
export function ImagePicker({
  label,
  current,
  onFile,
  error,
  round,
}: {
  label: string
  current?: string
  onFile: (f: File | null) => void
  error?: string
  round?: boolean
}) {
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [file, setFile] = React.useState<File | null>(null)
  // preview of the chosen file, freed again when the file changes
  const filePreview = React.useMemo(() => (file ? URL.createObjectURL(file) : undefined), [file])
  React.useEffect(() => () => { if (filePreview) URL.revokeObjectURL(filePreview) }, [filePreview])
  const preview = filePreview || current
  const box = round ? 'w-20 h-20 rounded-full' : 'w-32 h-20 rounded-xl'

  // Keeps the chosen file and tells the parent form
  const choose = (f: File | null) => {
    setFile(f)
    onFile(f)
    // clear the input so the same file can be chosen again after removing it
    if (inputRef.current) inputRef.current.value = ''
  }

  return (
    <Field label={label} error={error}>
      <div className="flex items-center gap-4 min-w-0">
        <div className="relative shrink-0">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt={`${label} preview`} className={`${box} object-cover border border-slate-200`} />
          ) : (
            <div className={`${box} bg-slate-100 border border-dashed border-slate-300`} />
          )}
          {file && (
            <button
              type="button"
              onClick={() => choose(null)}
              aria-label={`Remove ${label.toLowerCase()}`}
              title="Remove image"
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-bold flex items-center justify-center shadow cursor-pointer"
            >
              ✕
            </button>
          )}
        </div>
        <div className="flex flex-col items-start gap-1 min-w-0 flex-1">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-sm font-semibold text-slate-700 cursor-pointer"
          >
            {preview ? 'Change image' : '+ Add image'}
          </button>
          {/* long file names are cut with "…" so they stay inside the box */}
          <span className="text-xs text-slate-500 truncate max-w-full" title={file?.name}>
            {file ? file.name : current ? 'Current image' : 'No image chosen'}
          </span>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/avif"
          className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) choose(f) }}
        />
      </div>
    </Field>
  )
}
