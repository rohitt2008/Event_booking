import { useEffect } from 'react'

/** A short confirmation message announced to screen readers; hides itself after a few seconds. */
export default function Notice({ message, onDismiss, timeout = 5000 }) {
  useEffect(() => {
    if (!message) return undefined
    const timer = setTimeout(onDismiss, timeout)
    return () => clearTimeout(timer)
  }, [message, onDismiss, timeout])

  return (
    <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex justify-center px-4">
      {message && (
        <p className="pointer-events-auto rounded-xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-[0_16px_40px_-16px_rgb(27_31_59/0.6)]">
          {message}
        </p>
      )}
    </div>
  )
}
