import { CalendarDays, Clock, Star } from 'lucide-react'
import { CostPill, StatusBadge } from '@/components/shared'
import { formatDate, formatRelative, formatTime } from '@/lib/format'
import type { Booking } from '@/lib/types'

export function SessionCard({
  booking,
  now,
  counterpartLabel,
  counterpartName,
  actions,
  note,
}: {
  booking: Booking
  now: number
  counterpartLabel: string
  counterpartName: string
  actions?: React.ReactNode
  note?: React.ReactNode
}) {
  return (
    <article className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow-xs md:flex-row md:items-center md:justify-between md:p-5">
      <div className="flex min-w-0 flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={booking.status} />
          <span className="font-mono text-xs text-muted-foreground">{booking.id}</span>
        </div>
        <h3 className="font-semibold leading-snug text-balance">{booking.skillTitle}</h3>
        <p className="text-sm text-muted-foreground">
          {counterpartLabel} <span className="font-medium text-foreground">{counterpartName}</span>
        </p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-4" aria-hidden="true" />
            {formatDate(booking.start)} · {formatTime(booking.start)}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock className="size-4" aria-hidden="true" />
            {booking.duration} min
          </span>
          {booking.status === 'Booked' && <span>Starts {formatRelative(booking.start, now)}</span>}
          {booking.status === 'Cancelled' && booking.refundAmount !== undefined && (
            <span>
              Refunded {booking.refundAmount}/{booking.cost}
            </span>
          )}
          {booking.rating !== undefined && (
            <span className="inline-flex items-center gap-1 text-foreground">
              <Star className="size-4 fill-primary text-primary" aria-hidden="true" />
              Rated {booking.rating}/5
            </span>
          )}
        </div>
      </div>
      <div className="flex shrink-0 flex-col gap-2 md:items-end">
        <div className="flex flex-wrap items-center gap-2 md:justify-end">
          <CostPill cost={booking.cost} />
          {actions}
        </div>
        {note && <p className="text-xs text-muted-foreground md:text-right">{note}</p>}
      </div>
    </article>
  )
}
