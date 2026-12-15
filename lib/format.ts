const dateFmt = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
const timeFmt = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true })
const dateTimeFmt = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
})

export const formatDate = (iso: string) => dateFmt.format(new Date(iso))
export const formatTime = (iso: string) => timeFmt.format(new Date(iso))
export const formatDateTime = (iso: string) => dateTimeFmt.format(new Date(iso))

export function formatCredits(n: number, signed = false) {
  const sign = signed && n > 0 ? '+' : ''
  return `${sign}${n} credit${Math.abs(n) === 1 ? '' : 's'}`
}

export function formatRelative(iso: string, now: number) {
  const diff = new Date(iso).getTime() - now
  const abs = Math.abs(diff)
  const mins = Math.round(abs / 60000)
  let label: string
  if (mins < 60) label = `${mins} min`
  else if (mins < 60 * 24) label = `${Math.floor(mins / 60)} h ${mins % 60} min`
  else label = `${Math.round(mins / (60 * 24))} day${Math.round(mins / (60 * 24)) === 1 ? '' : 's'}`
  return diff >= 0 ? `in ${label}` : `${label} ago`
}

export function toLocalInputValue(date: Date) {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}
