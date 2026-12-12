import { useEffect, useId, useRef } from 'react'

/**
 * Accessible modal: labelled by its title, closes on Escape or a click on the
 * backdrop, and moves focus inside when it opens.
 */
export default function Modal({ title, onClose, children, width = 'max-w-md' }) {
  const titleId = useId()
  const panelRef = useRef(null)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const firstField = panelRef.current?.querySelector('input, select, textarea, button')
    firstField?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 p-0 sm:items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`max-h-[92vh] w-full ${width} overflow-y-auto rounded-t-2xl bg-white p-6 shadow-[0_24px_60px_-20px_rgb(27_31_59/0.45)] sm:rounded-2xl`}
      >
        <h2 id={titleId} className="text-2xl font-bold">
          {title}
        </h2>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  )
}
