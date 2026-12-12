/**
 * Tailwind needs literal class names, so each category's colour classes are
 * listed here rather than built from strings at runtime.
 */
const STYLES = {
  concert: { bg: 'bg-concert', text: 'text-concert', label: 'Concert' },
  conference: { bg: 'bg-conference', text: 'text-conference', label: 'Conference' },
  sports: { bg: 'bg-sports', text: 'text-sports', label: 'Sports' },
  theatre: { bg: 'bg-theatre', text: 'text-theatre', label: 'Theatre' },
  comedy: { bg: 'bg-comedy', text: 'text-comedy', label: 'Comedy' },
  workshop: { bg: 'bg-workshop', text: 'text-workshop', label: 'Workshop' },
}

const FALLBACK = { bg: 'bg-ink', text: 'text-ink', label: 'Event' }

export const categoryStyle = (category) => STYLES[category] || FALLBACK
