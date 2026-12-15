'use client'

import { CalendarClock, Clock, Lock } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { CostPill, MemberAvatar, RatingDisplay } from '@/components/shared'
import { getAverageRating } from '@/lib/engine'
import type { Member, Offer } from '@/lib/types'
import { cn } from '@/lib/utils'

export function OfferCard({
  offer,
  mentor,
  openSlots,
  isOwn,
  onOpen,
}: {
  offer: Offer
  mentor?: Member
  openSlots: number
  isOwn: boolean
  onOpen: () => void
}) {
  const fullyBooked = openSlots === 0
  return (
    <article
      className={cn(
        'flex flex-col gap-4 rounded-xl border bg-card p-5 shadow-xs transition-shadow hover:shadow-md',
        fullyBooked && 'bg-muted/40',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="secondary">{offer.category}</Badge>
          <Badge variant="outline">{offer.level}</Badge>
        </div>
        <span className="font-mono text-[11px] text-muted-foreground">{offer.id}</span>
      </div>

      <div className="flex flex-col gap-1.5">
        <h3 className="text-lg font-semibold leading-snug text-balance">{offer.title}</h3>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{offer.description}</p>
      </div>

      <div className="flex items-center gap-2.5">
        <MemberAvatar initials={mentor?.initials ?? '?'} name={offer.mentorName} size="sm" />
        <div className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-medium">{offer.mentorName}</span>
          <span className="font-mono text-[11px] text-muted-foreground">{offer.mentorId}</span>
        </div>
        {isOwn && (
          <Badge className="ml-auto" variant="outline">
            Your offer
          </Badge>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        <RatingDisplay value={getAverageRating(offer)} count={offer.ratings.length} />
        <span className="inline-flex items-center gap-1 text-muted-foreground">
          <Clock className="size-4" aria-hidden="true" />
          {offer.duration} min
        </span>
        <span
          className={cn(
            'inline-flex items-center gap-1',
            fullyBooked ? 'font-semibold text-destructive' : 'text-muted-foreground',
          )}
        >
          <CalendarClock className="size-4" aria-hidden="true" />
          {openSlots} open slot{openSlots === 1 ? '' : 's'}
        </span>
      </div>

      <div className="mt-auto flex items-center justify-between gap-3 border-t pt-4">
        <CostPill cost={offer.cost} />
        {fullyBooked ? (
          <div className="flex items-center gap-2">
            <span className="rounded-md bg-destructive px-2 py-1 text-xs font-bold tracking-wider text-primary-foreground">
              FULLY BOOKED
            </span>
            <Button size="sm" variant="outline" disabled>
              <Lock aria-hidden="true" />
              Unavailable
            </Button>
          </div>
        ) : (
          <Button size="sm" onClick={onOpen} variant={isOwn ? 'outline' : 'default'}>
            {isOwn ? 'View details' : 'View & book'}
          </Button>
        )}
      </div>
    </article>
  )
}
